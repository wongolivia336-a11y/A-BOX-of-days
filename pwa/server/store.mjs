import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const scrypt = promisify(scryptCallback);
const hash = value => createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(32).toString('base64url');
const EMPTY = { opened: {}, records: {}, goals: {} };
export const emptyState = () => structuredClone(EMPTY);

export function createStore(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL, verified INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS mail_tokens (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL, expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS snapshots (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      revision INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL
    );`);
  const q = sql => db.prepare(sql);
  const userByEmail = email => q('SELECT * FROM users WHERE email = ?').get(email);
  const userById = id => q('SELECT id, email, verified FROM users WHERE id = ?').get(id);
  const cleanup = () => {
    const now = Date.now();
    q('DELETE FROM sessions WHERE expires_at <= ?').run(now);
    q('DELETE FROM mail_tokens WHERE expires_at <= ?').run(now);
  };
  async function derive(password, salt) {
    return Buffer.from(await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 })).toString('hex');
  }
  async function createUser(email, password, verified) {
    const id = randomBytes(16).toString('hex');
    const salt = randomBytes(16).toString('hex');
    const passwordHash = await derive(password, salt);
    db.exec('BEGIN IMMEDIATE');
    try {
      q('INSERT INTO users (id,email,password_hash,password_salt,verified,created_at) VALUES (?,?,?,?,?,?)')
        .run(id,email,passwordHash,salt,verified ? 1 : 0,Date.now());
      q('INSERT INTO snapshots (user_id,revision,data) VALUES (?,0,?)').run(id,JSON.stringify(emptyState()));
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    return userById(id);
  }
  async function checkPassword(email, password) {
    const user = userByEmail(email);
    // Make an unknown address take a comparable amount of work.
    const salt = user?.password_salt || '00000000000000000000000000000000';
    const result = Buffer.from(await derive(password, salt), 'hex');
    const expected = Buffer.from(user?.password_hash || '0'.repeat(128), 'hex');
    return user && timingSafeEqual(result, expected) ? {...userById(user.id),passwordHash:user.password_hash} : null;
  }
  function createSession(userId, expectedHash = null) {
    cleanup();
    const raw = token();
    const expiry=Date.now()+30*24*60*60*1000;
    const result=expectedHash === null
      ? q('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)').run(hash(raw),userId,expiry)
      : q('INSERT INTO sessions (token_hash,user_id,expires_at) SELECT ?,id,? FROM users WHERE id=? AND password_hash=? AND verified=1')
        .run(hash(raw),expiry,userId,expectedHash);
    return result.changes === 1 ? raw : null;
  }
  function sessionUser(raw) {
    if (!raw || raw.length > 200) return null;
    return q(`SELECT u.id,u.email,u.verified FROM sessions s JOIN users u ON u.id=s.user_id
      WHERE s.token_hash=? AND s.expires_at>? AND u.verified=1`).get(hash(raw),Date.now()) || null;
  }
  function removeSession(raw) { if (raw) q('DELETE FROM sessions WHERE token_hash=?').run(hash(raw)); }
  function createMailToken(userId, kind, ttl) {
    cleanup();
    const raw = token();
    q('DELETE FROM mail_tokens WHERE user_id=? AND kind=?').run(userId,kind);
    q('INSERT INTO mail_tokens (token_hash,user_id,kind,expires_at) VALUES (?,?,?,?)')
      .run(hash(raw),userId,kind,Date.now()+ttl);
    return raw;
  }
  function findMailToken(raw, kind) {
    if (!raw || raw.length > 200) return null;
    return q('SELECT user_id FROM mail_tokens WHERE token_hash=? AND kind=? AND expires_at>?')
      .get(hash(raw),kind,Date.now()) || null;
  }
  async function verifyEmail(raw,password) {
    const found = findMailToken(raw,'verify');
    if (!found) return false;
    const salt = randomBytes(16).toString('hex');
    const passwordHash = await derive(password,salt);
    db.exec('BEGIN IMMEDIATE');
    try {
      // Verification belongs to the email holder, who chooses the final password.
      if (!findMailToken(raw,'verify')) { db.exec('ROLLBACK'); return false; }
      q('UPDATE users SET verified=1,password_hash=?,password_salt=? WHERE id=?').run(passwordHash,salt,found.user_id);
      q('DELETE FROM sessions WHERE user_id=?').run(found.user_id);
      q('DELETE FROM mail_tokens WHERE user_id=? AND kind=?').run(found.user_id,'verify');
      db.exec('COMMIT'); return true;
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  async function resetPassword(raw, password) {
    const found = findMailToken(raw,'reset');
    if (!found) return false;
    const salt = randomBytes(16).toString('hex');
    const passwordHash = await derive(password,salt);
    db.exec('BEGIN IMMEDIATE');
    try {
      // Check again after the asynchronous password derivation.
      if (!findMailToken(raw,'reset')) { db.exec('ROLLBACK'); return false; }
      q('UPDATE users SET password_hash=?,password_salt=? WHERE id=?').run(passwordHash,salt,found.user_id);
      q('DELETE FROM sessions WHERE user_id=?').run(found.user_id);
      q('DELETE FROM mail_tokens WHERE user_id=? AND kind=?').run(found.user_id,'reset');
      db.exec('COMMIT'); return true;
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  function readState(userId) {
    const row = q('SELECT revision,data FROM snapshots WHERE user_id=?').get(userId);
    return { revision: row.revision, state: JSON.parse(row.data) };
  }
  function writeState(userId, revision, state) {
    const result = q('UPDATE snapshots SET revision=revision+1,data=? WHERE user_id=? AND revision=?')
      .run(JSON.stringify(state),userId,revision);
    return { changed: result.changes === 1, ...readState(userId) };
  }
  return { db, userByEmail, userById, createUser, checkPassword, createSession, sessionUser, removeSession,
    createMailToken, verifyEmail, resetPassword, readState, writeState };
}
