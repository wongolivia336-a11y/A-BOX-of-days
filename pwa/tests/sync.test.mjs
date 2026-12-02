import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../public/data.js',import.meta.url),'utf8');
function harness(){
  const map=new Map();
  const localStorage={fail:false,getItem:key=>map.get(key)??null,setItem(key,value){if(this.fail)throw new Error('quota');map.set(key,value)},removeItem:key=>map.delete(key)};
  const window={addEventListener(){}},document={addEventListener(){},hidden:false};
  const context={window,document,localStorage,structuredClone,EventTarget,CustomEvent,setTimeout,clearTimeout,fetch};
  vm.runInNewContext(source,context);
  return {...window.BoxData,localStorage};
}
const record=note=>({flavor:'milk',softness:55,mood:'',note,favorite:true});
test('independent offline changes merge and competing edits remain conflicts',()=>{
  const {mergeStates,blank}=harness();
  const base=blank(),local=blank(),remote=blank();
  local.opened['2026-12-01']=true;local.records['2026-12-01']=record('本机');
  remote.opened['2026-12-02']=true;remote.records['2026-12-02']=record('云端');
  const result=mergeStates(base,local,remote);
  assert.equal(result.conflicts.length,0);
  assert.deepEqual(Object.keys(result.merged.records).sort(),['2026-12-01','2026-12-02']);
  const common=blank();common.records['2026-12-01']=record('原始');
  remote.records['2026-12-01']=record('另一台设备');
  const conflict=mergeStates(common,local,remote);
  assert.equal(conflict.conflicts.length,1);
  assert.equal(conflict.conflicts[0].key,'2026-12-01');
  assert.equal(conflict.conflicts[0].local.note,'本机');
  assert.equal(conflict.conflicts[0].remote.note,'另一台设备');
});

test('an edit made while a sync request is in flight is retained',async()=>{
  const {DataStore,blank}=harness();
  const data=new DataStore();data.schedule=()=>{};
  data.activate({id:'account-a',email:'a@example.test'});
  let finishPut,putStarted,reads=0;
  const waiting=new Promise(resolve=>putStarted=resolve);
  data.request=async(path,options)=>{
    if(path.endsWith('/state') && !options) {
      if (reads++) throw new TypeError('network unavailable');
      return {revision:0,state:blank()};
    }
    const sent=JSON.parse(options.body);
    putStarted();
    return new Promise(resolve=>{finishPut=()=>resolve({revision:1,state:sent.state})});
  };
  const first=blank();first.opened['2026-12-01']=true;
  data.save(first);
  const sync=data.sync();
  await waiting;
  const second=structuredClone(first);second.opened['2026-12-02']=true;
  data.save(second);
  finishPut();await sync;
  assert.equal(data.cache.current.opened['2026-12-02'],true);
  assert.equal(data.cache.base.opened['2026-12-02'],undefined);
  assert.equal(data.cache.dirty,true);
});

test('offline drafts remain available and account caches are separate',async()=>{
  const {DataStore,blank}=harness();
  const data=new DataStore();data.schedule=()=>{};
  data.activate({id:'account-a',email:'a@example.test'});
  const draft=blank();draft.opened['2026-12-01']=true;data.save(draft);
  data.request=async()=>{throw new TypeError('network unavailable')};
  await data.sync();
  assert.equal(data.status,'offline');
  data.activate({id:'account-b',email:'b@example.test'});
  assert.equal(Object.keys(data.cache.current.opened).length,0);
  data.activate({id:'account-a',email:'a@example.test'});
  assert.equal(data.cache.current.opened['2026-12-01'],true);
  assert.equal(data.cache.dirty,true);
});

test('a storage failure does not report a successful save or replace the last durable draft',()=>{
  const {DataStore,blank,localStorage}=harness();
  const data=new DataStore();data.schedule=()=>{};
  data.activate({id:'account-a',email:'a@example.test'});
  const first=blank();first.opened['2026-12-01']=true;assert.equal(data.save(first),true);
  const next=structuredClone(first);next.opened['2026-12-02']=true;
  localStorage.fail=true;
  assert.equal(data.save(next),false);
  assert.equal(data.cache.current.opened['2026-12-02'],undefined);
  assert.equal(data.readCache({id:'account-a'}).current.opened['2026-12-01'],true);
});
