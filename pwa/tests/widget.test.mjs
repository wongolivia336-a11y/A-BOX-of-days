import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code=readFileSync(new URL('../public/assets/widget.js',import.meta.url),'utf8');
const window={};
runInNewContext(code,{window});
const {daysBetween,choice,snapshot}=window.BoxWidget;
const letter=(date,extra={})=>({date,active:true,title:'开花了',paper:'sky',reward:'不要显示在主屏幕',revealed:false,...extra});

test('widget export only contains title, date, paper and identifier of pending events',()=>{
  const raw=snapshot({
    letter01:letter('2026-12-25'),
    opened01:letter('2026-12-18',{revealed:true}),
    ordinary:{title:'休息日',date:'2026-12-24',active:true,reward:'私密'},
    inactive:{active:false,date:'',reward:'秘密'},
    expired1:{title:'昨天',date:'2026-12-13',active:true}
  },'2026-12-14','opened01');
  assert.deepEqual(JSON.parse(JSON.stringify(raw)),{items:[
    {id:'ordinary',title:'休息日',date:'2026-12-24',paper:''},
    {id:'letter01',title:'开花了',date:'2026-12-25',paper:'sky'}
  ],preferred:''});
});

test('calendar days include leap day, new year and daylight saving changes',()=>{
  for(const [a,b,n] of [['2026-12-31','2027-01-01',1],['2028-02-28','2028-03-01',2],
      ['2026-03-08','2026-03-09',1],['2026-11-01','2026-11-02',1]])assert.equal(daysBetween(b,a),n);
});

test('automatic, pinned, missed, empty and completed countdowns',()=>{
  const goals={oldfirst:letter('2026-12-10'),thenext1:letter('2026-12-15'),nextnext:letter('2026-12-17')};
  const today='2026-12-14';
  assert.equal(choice(snapshot(goals,today),today)?.id,'oldfirst');
  assert.equal(choice(snapshot(goals,today,'nextnext'),today)?.id,'nextnext');
  goals.oldfirst.revealed=true;
  assert.equal(choice(snapshot(goals,today,'oldfirst'),today)?.id,'thenext1');
  assert.equal(choice(snapshot({},today),today),undefined);
  const regular=snapshot({birthday:{date:today,title:'生日',active:true},...goals},today,'birthday');
  assert.equal(choice(regular,today)?.id,'birthday');
  assert.equal(choice(regular,'2026-12-15')?.id,'thenext1');
});

test('preference is per account, native payload is deduplicated, sign out clears it',()=>{
  const sent=[],goals={letter01:letter('2026-12-21')};
  let user='one';
  window.webkit={messageHandlers:{boxDays:{postMessage:s=>sent.push(JSON.parse(s))}}};
  const saved=new Map();
  const scope={window,document:{documentElement:{dataset:{}}},localStorage:{getItem:key=>saved.get(key),setItem:(key,v)=>saved.set(key,v)}};
  runInNewContext(code,scope);
  const model=window.BoxWidget.create({today:()=> '2026-12-14',account:()=>user,goals:()=>goals});
  model.pin('letter01');model.publish();
  assert.equal(sent.length,1);
  assert.equal(sent[0].preferred,'letter01');
  user='two';model.publish();
  assert.equal(sent[1].preferred,'');
  model.publish(true);
  assert.deepEqual(sent[2],{items:[],preferred:''});
});
