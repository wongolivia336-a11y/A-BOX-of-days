import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server/index.mjs';

test('accounts, persistence, isolation and revision conflicts', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'box-days-test-'));
  const path = join(dir,'app.sqlite');
  let app = createApp({dbPath:path,rateLimit:false});
  await new Promise(resolve => app.server.listen(0,'127.0.0.1',resolve));
  let origin = 'http://127.0.0.1:' + app.server.address().port;
  const request = async (route, {method='GET',body,cookie,requestOrigin=origin}={}) => {
    const headers = {};
    if (method !== 'GET') { headers.Origin=requestOrigin; headers['Content-Type']='application/json'; }
    if (cookie) headers.Cookie=cookie;
    return fetch(origin+route,{method,headers,body:body === undefined ? undefined : JSON.stringify(body)});
  };
  const register = async email => {
    const res = await request('/api/auth/register',{method:'POST',body:{email,password:'a-strong-test-password'}});
    assert.equal(res.status,201);
    return res.headers.get('set-cookie').split(';')[0];
  };
  try {
    const a = await register('a@example.test'), b = await register('b@example.test');
    assert.equal((await request('/api/state')).status,401);
    const stateA = {opened:{'2026-12-02':true},records:{'2026-12-02':{flavor:'milk',softness:55,mood:'轻快',note:'第一条',favorite:true}},goals:{}};
    const letter={active:true,title:'明天的礼物',date:'2027-01-01',reward:'去看山吧',createdAt:'2026-12-31T12:00:00Z',paper:'sky',revealed:false};
    for (const invalid of [{paper:'unknown'},{active:false,date:''},{revealed:'false'},{revealed:undefined},{paper:undefined}]) {
      const state={...stateA,goals:{letter01:{...letter,...invalid}}};
      const res=await request('/api/state',{method:'PUT',cookie:a,body:{revision:0,state}});
      assert.equal(res.status,400,'invalid paper or reveal status');
    }
    stateA.goals.letter01=letter;
    stateA.goals.ordinary={active:false,title:'',date:'',reward:'吃点甜的',createdAt:letter.createdAt};
    const updated = await request('/api/state',{method:'PUT',cookie:a,body:{revision:0,state:stateA}});
    assert.equal(updated.status,200);
    assert.equal((await updated.json()).revision,1);
    assert.deepEqual((await (await request('/api/state',{cookie:b})).json()).state,{opened:{},records:{},goals:{}});
    const stale = await request('/api/state',{method:'PUT',cookie:a,body:{revision:0,state:{opened:{},records:{},goals:{}}}});
    assert.equal(stale.status,409);
    assert.deepEqual((await stale.json()).state,stateA);
    const invalid = await request('/api/state',{method:'PUT',cookie:a,body:{revision:1,state:{...stateA,records:{'bad':{}}}}});
    assert.equal(invalid.status,400);
    const csrf = await request('/api/state',{method:'PUT',cookie:a,requestOrigin:'https://attacker.example',body:{revision:1,state:stateA}});
    assert.equal(csrf.status,403);
    const wrong = await request('/api/auth/login',{method:'POST',body:{email:'a@example.test',password:'wrong-password'}});
    assert.equal(wrong.status,401);
    const logout = await request('/api/auth/logout',{method:'POST',cookie:a,body:{}});
    assert.equal(logout.status,200);
    assert.equal((await request('/api/state',{cookie:a})).status,401);
    await new Promise(resolve => app.server.close(resolve)); app.store.db.close();
    app = createApp({dbPath:path,rateLimit:false});
    await new Promise(resolve => app.server.listen(0,'127.0.0.1',resolve));
    origin = 'http://127.0.0.1:' + app.server.address().port;
    const login = await request('/api/auth/login',{method:'POST',body:{email:'a@example.test',password:'a-strong-test-password'}});
    assert.equal(login.status,200);
    const newCookie=login.headers.get('set-cookie').split(';')[0];
    assert.deepEqual((await (await request('/api/state',{cookie:newCookie})).json()).state,stateA);
  } finally {
    await new Promise(resolve => app.server.close(resolve));
    app.store.db.close();
    await rm(dir,{recursive:true,force:true});
  }
});

test('production refuses to start without HTTPS and mail settings', () => {
  assert.throws(() => createApp({dbPath:':memory:',production:true,origin:'http://localhost'}),/requires HTTPS/);
});

test('production email verification and password recovery invalidate old sessions',async()=>{
  const sent=[];
  const app=createApp({dbPath:':memory:',production:true,origin:'https://box.example',mailKey:'test',mailFrom:'hello@box.example',rateLimit:false,mailTransport:async message=>sent.push(message)});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const endpoint='http://127.0.0.1:'+app.server.address().port;
  const request=(path,body,cookie)=>fetch(endpoint+path,{method:'POST',headers:{Origin:'https://box.example','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
  try{
    const email='verify@example.test',attackerPassword='attacker-password',password='a-strong-test-password';
    const signup=await request('/api/auth/register',{email,password:attackerPassword});
    assert.equal(signup.status,200);assert.equal((await signup.json()).verificationRequired,true);
    assert.equal(sent[0].kind,'verify');
    assert.equal((await request('/api/auth/login',{email,password:attackerPassword})).status,403);
    const oldVerifyToken=new URL(sent[0].link).searchParams.get('verify');
    await request('/api/auth/register',{email,password});
    const verifyToken=new URL(sent[1].link).searchParams.get('verify');
    assert.equal((await request('/api/auth/verify',{token:oldVerifyToken,password})).status,400);
    assert.equal((await request('/api/auth/verify',{token:verifyToken,password})).status,200);
    assert.equal((await request('/api/auth/verify',{token:verifyToken,password})).status,400);
    assert.equal((await request('/api/auth/login',{email,password:attackerPassword})).status,401);
    const login=await request('/api/auth/login',{email,password});
    assert.equal(login.status,200);assert.match(login.headers.get('set-cookie'),/HttpOnly; SameSite=Lax; Max-Age=2592000; Secure/);
    const oldCookie=login.headers.get('set-cookie').split(';')[0];
    const oldHash=app.store.userByEmail(email).password_hash;
    assert.equal((await request('/api/auth/forgot',{email})).status,200);
    assert.equal(sent[2].kind,'reset');
    const resetToken=new URL(sent[2].link).searchParams.get('reset');
    assert.equal((await request('/api/auth/reset',{token:resetToken,password:'a-different-test-password'})).status,200);
    assert.equal(app.store.createSession(app.store.userByEmail(email).id,oldHash),null,'an old password cannot create a session after reset');
    assert.equal((await request('/api/auth/reset',{token:resetToken,password:'another-password'})).status,400);
    const oldSession=await fetch(endpoint+'/api/state',{headers:{Cookie:oldCookie}});
    assert.equal(oldSession.status,401);
    assert.equal((await request('/api/auth/login',{email,password})).status,401);
    assert.equal((await request('/api/auth/login',{email,password:'a-different-test-password'})).status,200);
  } finally {await new Promise(resolve=>app.server.close(resolve));app.store.db.close()}
});
