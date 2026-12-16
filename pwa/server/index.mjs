import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import { createStore, emptyState } from './store.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const DAY = 24 * 60 * 60 * 1000;
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.png':'image/png', '.svg':'image/svg+xml', '.webp':'image/webp',
  '.webmanifest':'application/manifest+json; charset=utf-8', '.ico':'image/x-icon' };
const isObject = value => value && typeof value === 'object' && !Array.isArray(value);
const normalizedEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const validEmail = value => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const validPassword = value => typeof value === 'string' && value.length >= 8 && value.length <= 128;
const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value;
};
function validateState(state) {
  if (!isObject(state) || !isObject(state.opened) || !isObject(state.records) || !isObject(state.goals)) return false;
  const opened = Object.entries(state.opened), records = Object.entries(state.records), goals = Object.entries(state.goals);
  if (opened.length > 5000 || records.length > 5000 || goals.length > 1000) return false;
  if (!opened.every(([date,v]) => validDate(date) && v === true)) return false;
  if (!records.every(([date,r]) => validDate(date) && isObject(r) &&
      ['cocoa','milk','white'].includes(r.flavor) && Number.isFinite(r.softness) && r.softness >= 0 && r.softness <= 100 &&
      typeof r.mood === 'string' && r.mood.length <= 40 && typeof r.note === 'string' && r.note.length <= 600 &&
      typeof r.favorite === 'boolean')) return false;
  return goals.every(([id,g]) => /^[a-zA-Z0-9_-]{8,80}$/.test(id) && isObject(g) &&
    (g.paper===undefined ? g.revealed===undefined :
      (g.active && ['rose','clover','sky'].includes(g.paper) && typeof g.revealed==='boolean')) &&
    typeof g.active === 'boolean' && typeof g.title === 'string' && g.title.length <= 45 &&
    typeof g.reward === 'string' && g.reward.length > 0 && g.reward.length <= 55 &&
    typeof g.createdAt === 'string' && g.createdAt.length <= 35 &&
    (g.active ? g.title.length > 0 && validDate(g.date) : g.date === ''));
}
function cookieValue(req, key) {
  return (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(key + '='))?.slice(key.length + 1) || '';
}
function cookie(value, secure, maxAge = 30 * DAY / 1000) {
  return 'box_session=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + maxAge + (secure ? '; Secure' : '');
}
function json(res, status, payload, extra = {}) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', ...extra });
  res.end(JSON.stringify(payload));
}
async function bodyJSON(req) {
  if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) throw new Error('CONTENT_TYPE');
  let total = 0; const chunks = [];
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 1024 * 1024) throw new Error('TOO_LARGE');
    chunks.push(chunk);
  }
  try {
    const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!isObject(value)) throw new Error('BAD_JSON');
    return value;
  } catch { throw new Error('BAD_JSON'); }
}
function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
}

export function createApp({ dbPath, production = false, origin = '', mailKey = '', mailFrom = '', rateLimit = true, mailTransport = null, trustProxy = false } = {}) {
  let validOrigin=false;
  try { const parsed=new URL(origin);validOrigin=parsed.protocol==='https:' && parsed.origin===origin && !parsed.username && !parsed.password; } catch {}
  if (production && (!validOrigin || !mailKey || !mailFrom || !dbPath)) {
    throw new Error('Production requires HTTPS APP_ORIGIN, RESEND_API_KEY, MAIL_FROM and a persistent database path.');
  }
  const store = createStore(dbPath || join(ROOT,'data','app.sqlite'));
  const attempts = new Map(), accountAttempts = new Map();
  const increment = (map,key,limit) => {
    if (!rateLimit) return true;
    const now=Date.now();
    if(map.size>5000){for(const [k,v] of map)if(v.until<=now)map.delete(k)}
    if(map.size>5000 && !map.has(key))return false;
    const entry=map.get(key);
    if(!entry || entry.until<=now){map.set(key,{count:1,until:now+15*60*1000});return true}
    entry.count+=1;return entry.count<=limit;
  };
  const checkLimit = req => {
    const forwarded=trustProxy ? String(req.headers['x-forwarded-for']||'').split(',').pop()?.trim() : '';
    return increment(attempts,forwarded||req.socket.remoteAddress||'unknown',100);
  };
  async function sendLink(email, kind, raw) {
    if (!production) return;
    const link = new URL('/', origin); link.searchParams.set(kind, raw);
    const verify = kind === 'verify';
    if (mailTransport) return mailTransport({email,kind,link:link.href});
    const resp = await fetch('https://api.resend.com/emails', {
      method:'POST', headers:{ Authorization:'Bearer '+mailKey, 'Content-Type':'application/json' },
      body:JSON.stringify({ from:mailFrom, to:[email], subject:verify?'验证一盒日子邮箱':'重设一盒日子密码',
        text:(verify?'请打开此链接验证邮箱（24 小时内有效）：':'请打开此链接重设密码（1 小时内有效）：')+'\n'+link.href })
    });
    if (!resp.ok) throw new Error('MAIL_SEND_FAILED');
  }
  async function serveStatic(req,res,pathname) {
    let decoded;
    try { decoded = decodeURIComponent(pathname); } catch { return json(res,400,{error:'地址无效'}); }
    if (decoded === '/') decoded = '/index.html';
    const allowed = ['/index.html','/styles.css','/app.js','/ritual.js','/paper.js','/mood.js','/data.js','/manifest.webmanifest','/sw.js'];
    if (!allowed.includes(decoded) && !/^\/(assets|icons)\/[a-zA-Z0-9_.-]+$/.test(decoded)) return json(res,404,{error:'没有找到页面'});
    const path = join(PUBLIC,decoded.slice(1));
    try {
      const info = await stat(path);
      if (!info.isFile()) throw new Error('not a file');
      const data = await readFile(path);
      res.writeHead(200,{'Content-Type':MIME[extname(path)] || 'application/octet-stream',
        'Cache-Control':decoded === '/sw.js' ? 'no-cache' : 'public, max-age=0, must-revalidate'});
      if (req.method === 'HEAD') res.end(); else res.end(data);
    } catch { json(res,404,{error:'没有找到页面'}); }
  }
  const server = createServer(async (req,res) => {
    securityHeaders(res);
    try {
      const host = req.headers.host || '';
      if (!production && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return json(res,403,{error:'本地开发服务仅接受 localhost'});
      const requestOrigin = production ? origin : 'http://' + host;
      const url = new URL(req.url,requestOrigin), path = url.pathname;
      if (!path.startsWith('/api/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return json(res,405,{error:'请求方式不支持'});
        return await serveStatic(req,res,path);
      }
      if (req.method !== 'GET' && req.headers.origin !== requestOrigin) return json(res,403,{error:'请求来源无效'});
      if (path.startsWith('/api/auth/') && req.method === 'POST' && !checkLimit(req)) return json(res,429,{error:'操作太频繁，请稍后再试'});
      const sid = cookieValue(req,'box_session'), user = store.sessionUser(sid);
      if (path === '/api/auth/me' && req.method === 'GET') return json(res,200,{user:user ? {id:user.id,email:user.email} : null});
      if (path === '/api/auth/logout' && req.method === 'POST') {
        await bodyJSON(req); store.removeSession(sid);
        return json(res,200,{ok:true},{'Set-Cookie':cookie('',production,0)});
      }
      if (path === '/api/auth/register' && req.method === 'POST') {
        const body = await bodyJSON(req), email = normalizedEmail(body.email), password = body.password;
        if (!validEmail(email) || !validPassword(password)) return json(res,400,{error:'请输入有效邮箱和至少 8 位的密码'});
        const existing = store.userByEmail(email);
        if (existing) {
          if (!production) return json(res,409,{error:'这个邮箱已经注册，请登录'});
          if (!existing.verified) await sendLink(email,'verify',store.createMailToken(existing.id,'verify',DAY));
          return json(res,200,{verificationRequired:true});
        }
        let created;
        try { created = await store.createUser(email,password,!production); }
        catch (error) { if (String(error.message).includes('UNIQUE')) return json(res,409,{error:'这个邮箱已经注册，请登录'}); throw error; }
        if (production) {
          await sendLink(email,'verify',store.createMailToken(created.id,'verify',DAY));
          return json(res,200,{verificationRequired:true});
        }
        const session = store.createSession(created.id);
        return json(res,201,{user:{id:created.id,email:created.email}},{'Set-Cookie':cookie(session,false)});
      }
      if (path === '/api/auth/login' && req.method === 'POST') {
        const body = await bodyJSON(req), email = normalizedEmail(body.email);
        if (!validEmail(email) || typeof body.password !== 'string' || body.password.length > 128) return json(res,400,{error:'邮箱或密码不正确'});
        if (!increment(accountAttempts,email,10)) return json(res,429,{error:'操作太频繁，请稍后再试'});
        const found = await store.checkPassword(email,body.password);
        if (!found) return json(res,401,{error:'邮箱或密码不正确'});
        if (!found.verified) return json(res,403,{error:'请先通过邮箱中的链接完成验证'});
        store.removeSession(sid);
        const session = store.createSession(found.id,found.passwordHash);
        if (!session) return json(res,401,{error:'邮箱或密码不正确'});
        return json(res,200,{user:{id:found.id,email:found.email}},{'Set-Cookie':cookie(session,production)});
      }
      if (path === '/api/auth/verify' && req.method === 'POST') {
        const body = await bodyJSON(req);
        if (!validPassword(body.password)) return json(res,400,{error:'密码需要至少 8 位'});
        if (typeof body.token !== 'string' || !await store.verifyEmail(body.token,body.password)) return json(res,400,{error:'验证链接已失效，请重新注册以获取新链接'});
        return json(res,200,{ok:true});
      }
      if (path === '/api/auth/forgot' && req.method === 'POST') {
        const body = await bodyJSON(req), email = normalizedEmail(body.email);
        if (!validEmail(email)) return json(res,400,{error:'请输入有效邮箱'});
        if (!production) return json(res,503,{error:'本地开发模式未配置邮件服务'});
        const found = store.userByEmail(email);
        if (found?.verified) await sendLink(email,'reset',store.createMailToken(found.id,'reset',60*60*1000));
        return json(res,200,{ok:true});
      }
      if (path === '/api/auth/reset' && req.method === 'POST') {
        const body = await bodyJSON(req);
        if (!validPassword(body.password) || typeof body.token !== 'string') return json(res,400,{error:'密码需要至少 8 位'});
        if (!await store.resetPassword(body.token,body.password)) return json(res,400,{error:'链接已失效，请重新申请'});
        return json(res,200,{ok:true});
      }
      if (path === '/api/state') {
        if (!user) return json(res,401,{error:'请先登录'});
        if (req.method === 'GET') return json(res,200,store.readState(user.id));
        if (req.method === 'PUT') {
          const body = await bodyJSON(req);
          if (!Number.isSafeInteger(body.revision) || body.revision < 0 || !validateState(body.state)) return json(res,400,{error:'记录格式无效'});
          const result = store.writeState(user.id,body.revision,body.state);
          return json(res,result.changed ? 200 : 409,{revision:result.revision,state:result.state});
        }
      }
      json(res,404,{error:'没有找到接口'});
    } catch (error) {
      if (error.message === 'CONTENT_TYPE' || error.message === 'BAD_JSON') return json(res,400,{error:'请求格式无效'});
      if (error.message === 'TOO_LARGE') return json(res,413,{error:'内容太大'});
      console.error('Request failed:',error.message);
      if (!res.headersSent) json(res,500,{error:'暂时无法完成，请稍后再试'}); else res.end();
    }
  });
  return { server, store };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const production = process.env.NODE_ENV === 'production';
  const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1');
  if (!production && !['127.0.0.1','localhost'].includes(host)) throw new Error('Development server must bind to localhost.');
  const app = createApp({ production, origin:process.env.APP_ORIGIN || '', mailKey:process.env.RESEND_API_KEY || '',
    mailFrom:process.env.MAIL_FROM || '', trustProxy:process.env.TRUST_PROXY === '1',
    dbPath:join(process.env.DATA_DIR || join(ROOT,'data'),'app.sqlite') });
  app.server.listen(Number(process.env.PORT || 4183),host,() => console.log('A Box of Days listening on ' + host + ':' + (process.env.PORT || 4183)));
}
