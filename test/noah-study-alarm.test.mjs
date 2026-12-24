// 공부 시작 알람: 정한 시각에 한 번만, 지난 것·끝낸 것은 울리지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {onRequest,StudyAlarm} from '../functions/api/alarm.js';
import {b64u} from '../functions/_lib/webpush.js';
import {makeKV} from './fake-kv.mjs';
const src=readFileSync(new URL('../noah-atelier.js',import.meta.url),'utf8').split('/* Study diary —')[1];
const code=src.slice(src.indexOf('const modes='),src.indexOf('function decorateHtml'));
const client=data=>new Function('data','todayStr','jrHas','noteHasVisual','localStorage',code+';return {alarmItems,setTaskTime:(id,t)=>{owner=data;selected="2026-12-24";setTaskTime(id,t);return page().value;}};')(data,()=>'2026-12-24',()=>false,()=>false,{getItem:()=>null,setItem(){}});
const kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
const sub={endpoint:'https://fcm.googleapis.com/fcm/send/a',keys:{p256dh:b64u(await crypto.subtle.exportKey('raw',kp.publicKey)),auth:b64u(crypto.getRandomValues(new Uint8Array(16)))}};
function rig(){
 const objects=new Map(),env={NOAH_KV:makeKV()};
 env.STUDY_ALARM={idFromName:x=>x,get:id=>{if(!objects.has(id)){const m=new Map(),storage={at:null,m,get:async k=>structuredClone(m.get(k)),put:async(k,v)=>{m.set(k,structuredClone(v));},deleteAll:async()=>m.clear(),setAlarm:async t=>{storage.at=t;},deleteAlarm:async()=>{storage.at=null;}};objects.set(id,{o:new StudyAlarm({storage},env),storage});}const x=objects.get(id);return {fetch:(u,i)=>x.o.fetch(new Request(u,i))};}};
 const call=body=>onRequest({request:new Request('https://noah.test/api/alarm',{method:'POST',body:JSON.stringify({id:'device-0001',...body})}),env});
 return {call,env,get:()=>objects.get('device-0001')};
}
async function at(t,now,pushes,run){const n=Date.now,f=globalThis.fetch;Date.now=()=>now;globalThis.fetch=async(u,o)=>pushes(u,o);try{return await run();}finally{Date.now=n;globalThis.fetch=f;}}

test('each alarm is pushed once at its time, urgently, then the next one is armed',async()=>{
 const r=rig(),T=Date.now(),sent=[];
 assert.deepEqual(await (await r.call({action:'set',sub,items:[{at:T+7200000,text:'둘'},{at:T+3600000,text:'하나'},{at:T-1,text:'지난 것'}]})).json(),{ok:true,count:2});
 assert.equal(r.get().storage.at,T+3600000);
 const push=(u,o)=>{sent.push(o.headers);return new Response(null,{status:201});};
 await at(null,T+3600000,push,()=>r.get().o.alarm());
 assert.equal(sent.length,1);assert.equal(sent[0].Urgency,'high');assert.equal(r.get().storage.at,T+7200000);
 await at(null,T+7200000,push,()=>r.get().o.alarm());
 assert.equal(sent.length,2);assert.equal(r.get().storage.m.size,0);assert.equal(r.get().storage.at,null);
});
test('a failed push is retried, a very late one is dropped, and a gone device is forgotten',async()=>{
 const r=rig(),T=Date.now();await r.call({action:'set',sub,items:[{at:T+60000,text:'하나'}]});
 await at(null,T+60000,()=>new Response(null,{status:503}),()=>r.get().o.alarm());assert.equal(r.get().storage.at,T+90000);
 let n=0;await at(null,T+60000+11*60000,()=>{n++;return new Response(null,{status:201});},()=>r.get().o.alarm());assert.equal(n,0);assert.equal(r.get().storage.m.size,0);
 await r.call({action:'set',sub,items:[{at:T+60000,text:'하나'},{at:T+120000,text:'둘'}]});
 await at(null,T+60000,()=>new Response(null,{status:410}),()=>r.get().o.alarm());assert.equal(r.get().storage.m.size,0);
});
test('turning it off clears the device, and bad requests never reach storage',async()=>{
 const r=rig(),T=Date.now();
 for(const b of [{action:'set',sub:{...sub,endpoint:'https://evil.test/'},items:[]},{action:'set',sub,items:Array(61).fill({at:T+1,text:''})},{action:'x'},{action:'off',id:'../x'}])assert.equal((await r.call(b)).status,400);
 assert.equal((await r.call({action:'set',sub,items:[],pad:'x'.repeat(21000)})).status,413);assert.equal(r.get(),undefined);
 await r.call({action:'set',sub,items:[{at:T+60000,text:'하나'}]});await r.call({action:'off'});assert.equal(r.get().storage.m.size,0);assert.equal(r.get().storage.at,null);
});
test('the diary offers only study that is still ahead and not finished',()=>{
 const t=(h,m=0,d=24)=>new Date(2026,11,d,h,m).getTime();
 const c=client({studyDiary:{'day:2026-12-24':{tasks:[{id:'1',title:'가',done:true},{id:'2',title:'나'}],events:[{id:'a',title:'가',time:'11:00'},{id:'b',title:'나',time:'12:00'},{id:'c',title:'다',time:'12:00'},{id:'d',title:'라',time:'09:00'}]},'pref:routines':{events:[{id:'r',title:'점심',time:'13:00',kind:'life',repeat:'daily'},{id:'s',title:'토익',time:'20:00',kind:'study',repeat:'daily'}]}}});
 const got=c.alarmItems(t(10));
 assert.deepEqual(got.slice(0,2),[{start:t(12),titles:['나','다']},{start:t(20),titles:['토익']}]);
 assert.equal(got.length,8);assert.ok(!got.some(x=>x.titles.includes('점심')));
});
test('a time on a task is written as one event, moved in place, and can be removed',()=>{
 const c=client({studyDiary:{'day:2026-12-24':{tasks:[{id:'1',title:'단어 40분'}],events:[]}}});
 let v=c.setTaskTime('1','10:00');assert.equal(v.events.length,1);assert.equal(v.events[0].duration,40);const id=v.events[0].id;
 v=c.setTaskTime('1','11:30');assert.deepEqual(v.events.map(e=>[e.id,e.time]),[[id,'11:30']]);
 v=c.setTaskTime('1','');assert.equal(v.events.length,0);
});
