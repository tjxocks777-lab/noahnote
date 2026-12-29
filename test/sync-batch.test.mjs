// 동기화 올리기를 모아 보내는 일정 (v20261229-E). KV 쓰기는 하루 1,000번뿐이라 문제 하나마다 올리면 다섯 명이 못 쓴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>0&&j>i,a);return src.slice(i,j);};
function rig(){
  const x={now:0,timers:new Map(),runs:[],ls:new Map([['p','pw']]),hidden:'visible',on:{}};let id=0;
  const setTimeout_=(f,ms)=>{x.timers.set(++id,{f,at:x.now+ms});return id;},clearTimeout_=i=>x.timers.delete(i);
  const body='let syncApplying=false,syncTimer=null,syncRetryTimer=null,persistenceConflict=false;const SYNC_PASS_KEY="p",SYNC_DIRTY_KEY="d";'
    +cut('let syncRetryEpoch=0','function syncRetryAllowed')+cut('function syncMarkDirty()','/* 내용 지문')+cut("document.addEventListener('visibilitychange', ()=>{\n  if(document.visibilityState==='visible') syncQueueWake","window.addEventListener('offline'")
    +'return {syncMarkDirty,syncResetRetryScheduler};';
  const lsGet=k=>x.ls.get(k)??null,lsSet=(k,v)=>v===null?x.ls.delete(k):x.ls.set(k,v);
  Object.assign(x,new Function('setTimeout','clearTimeout','lsGet','lsSet','syncEnabled','Rescue','syncRun','document','globalThis',body)(setTimeout_,clearTimeout_,lsGet,lsSet,()=>!!lsGet('p'),{pause:()=>false},()=>{x.runs.push(x.now);x.ls.delete('d');},
    {addEventListener:(k,f)=>{x.on[k]=f;},get visibilityState(){return x.hidden;}},{performance:{now:()=>x.now}}));
  x.go=ms=>{const end=x.now+ms;for(;;){const n=[...x.timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!n)break;x.timers.delete(n[0]);x.now=n[1].at;n[1].f();}x.now=end;};
  return x;
}
test('첫 변경은 5초 뒤에 올리고, 이어지는 변경은 2분에 한 번으로 모은다',()=>{
  const x=rig();
  for(let i=0;i<75;i++){x.syncMarkDirty();x.go(8000);}   // 8초마다 한 문제씩 10분
  x.go(130000);
  assert.equal(x.runs[0],5000);
  assert.ok(x.runs.length<=7,'10분에 '+x.runs.length+'번');
  assert.ok(x.runs.slice(1).every((t,i)=>t-x.runs[i]>=120000));
  assert.equal(x.ls.has('d'),false,'마지막 변경까지 올라간다');
});
test('쉬지 않고 고쳐도 올리기가 계속 밀리지 않는다',()=>{
  const x=rig();for(let i=0;i<300;i++){x.syncMarkDirty();x.go(1000);}
  assert.ok(x.runs.length>=2);
});
test('앱을 떠나면 모으던 것을 바로 올리고, 돌아온 뒤의 변경도 다시 올린다',()=>{
  const x=rig();x.syncMarkDirty();x.go(6000);x.syncMarkDirty();x.go(1000);
  x.hidden='hidden';x.on.visibilitychange();assert.equal(x.runs.at(-1),7000);
  x.hidden='visible';const n=x.runs.length;x.syncMarkDirty();x.go(130000);assert.ok(x.runs.length>n&&!x.ls.has('d'));
});
test('계정이 바뀌면 옛 일정은 돌지 않고 새 계정은 바로 시작한다',()=>{
  const x=rig();x.syncMarkDirty();x.ls.set('p','other');x.syncResetRetryScheduler();x.go(10000);assert.equal(x.runs.length,0);
  x.syncMarkDirty();x.go(5000);assert.equal(x.runs.length,1);
});
