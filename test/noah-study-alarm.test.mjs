// 공부 시작 알람: 정한 시각에 한 번만, 지난 것·끝낸 것은 울리지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bannerFor,onRequest,StudyAlarm} from '../functions/api/alarm.js';
import {messageFor} from '../functions/_lib/push-lib.js';
import {b64u} from '../functions/_lib/webpush.js';
import {makeKV} from './fake-kv.mjs';
const src=readFileSync(new URL('../noah-atelier.js',import.meta.url),'utf8').split('/* Study diary —')[1];
const code=src.slice(src.indexOf('const modes='),src.indexOf('function decorateHtml'))+src.slice(src.indexOf('/* 미룬 계획 묻기'),src.indexOf('/* ── 탁상시계 타이머')).replace(/setInterval/g,'void ');
const client=data=>new Function('data','todayStr','jrHas','noteHasVisual','localStorage','const currentSubject="T";'+code+';return {alarmItems,alarmTimes,lateItems,moveTask:(id,to)=>{owner=data;selected="2026-12-24";drafts=new Map();const t=plannerTasks(record("day",selected)).find(x=>x.id===id);return [moveTask(t,to),d=>record("day",d)];},setTaskTime:(id,t)=>{owner=data;selected="2026-12-24";setTaskTime(id,t);return page().value;}};')(data,()=>'2026-12-24',()=>false,()=>false,{getItem:()=>null,setItem(){}});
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
 assert.equal((await r.call({action:'set',sub,items:[],pad:'x'.repeat(31000)})).status,413);assert.equal(r.get(),undefined);
 await r.call({action:'set',sub,items:[{at:T+60000,text:'하나'}]});await r.call({action:'off'});assert.equal(r.get().storage.m.size,0);assert.equal(r.get().storage.at,null);
});
test('the diary offers only study that is still ahead and not finished',()=>{
 const t=(h,m=0,d=24)=>new Date(2026,11,d,h,m).getTime();
 const c=client({studyDiary:{'day:2026-12-24':{tasks:[{id:'1',title:'가',done:true},{id:'2',title:'나'}],events:[{id:'a',title:'가',time:'11:00'},{id:'b',title:'나',time:'12:00'},{id:'c',title:'다',time:'12:00'},{id:'d',title:'라',time:'09:00'}]},'pref:routines':{events:[{id:'r',title:'점심',time:'13:00',kind:'life',repeat:'daily'},{id:'s',title:'토익',time:'20:00',kind:'study',repeat:'daily'}]}}});
 const got=c.alarmItems(t(10));
 assert.deepEqual(got.slice(0,2),[{start:t(12),titles:['나','다']},{start:t(20),titles:['토익']}]);
 assert.equal(got.length,8);assert.ok(!got.some(x=>x.titles.includes('점심')));
});
test('an early reminder that no longer fits rings at the start, and one that already rang stays quiet',()=>{
 const c=client({studyDiary:{}}),min=60000,S=100*min,x=[{start:S,titles:['가']}],by=(was,lead,now)=>c.alarmTimes(x,was,lead,now)[0].by;
 assert.equal(by([],10,50*min),90*min);assert.equal(by([],10,95*min),S);
 const set=c.alarmTimes(x,[],10,50*min);assert.equal(by(set,10,95*min),90*min);
 assert.equal(by(set,30,75*min),S);assert.equal(by(set,0,80*min),S);
 assert.equal(by([{start:S,titles:['가']}],10,95*min),90*min);
});
test('a time on a task is written as one event, moved in place, and can be removed',()=>{
 const c=client({studyDiary:{'day:2026-12-24':{tasks:[{id:'1',title:'단어 40분'}],events:[]}}});
 let v=c.setTaskTime('1','10:00');assert.equal(v.events.length,1);assert.equal(v.events[0].duration,40);const id=v.events[0].id;
 v=c.setTaskTime('1','11:30');assert.deepEqual(v.events.map(e=>[e.id,e.time]),[[id,'11:30']]);
 v=c.setTaskTime('1','');assert.equal(v.events.length,0);
});

test('a reminder says why it came: start, still not started, or time is up',async()=>{
 const r=rig(),T=Date.now();
 await r.call({action:'set',sub,items:[{at:T+60000,text:'가',kind:'late'},{at:T+120000,text:'나',kind:'end'},{at:T+180000,text:'다',kind:'<b>'}]});
 assert.deepEqual(r.get().storage.m.get('rec').items.map(x=>x.kind),['late','end',undefined]);
});
test('a plan is called late 15 minutes after its start, unless it was begun or finished',()=>{
 const t=(h,m=0)=>new Date(2026,11,24,h,m).getTime(),tasks=[{id:'1',title:'가 · 하나',done:false},{id:'2',title:'나',done:true},{id:'3',title:'다'}],events=[{id:'a',title:'가 · 하나',time:'11:00'},{id:'b',title:'나',time:'12:00'},{id:'c',title:'다',time:'13:00'},{id:'d',title:'할 일 없는 일정',time:'14:00'}];
 const c=client({studyDiary:{'day:2026-12-24':{tasks,events}},arkFocus:{x:{day:'2026-12-24',minutes:5,title:'다'}}});
 assert.deepEqual(c.lateItems(t(11,5)),[{at:t(11,15),text:'11:00 가 하나'}]);assert.deepEqual(c.lateItems(t(11,16)),[]);
});
test('putting a plan off pushes only what it now overlaps, and tomorrow moves the task whole',({mock})=>{
 mock.timers.enable({apis:['Date'],now:new Date(2026,11,24,10,30)});   // new Date() 도 함께 멈춘다. 전에는 밤 11시쯤 돌리면 떨어졌다 (v20261231-A)
 try{
  const mk=()=>client({studyDiary:{'day:2026-12-24':{memo:'그대로',tasks:[{id:'1',title:'가'},{id:'2',title:'나'},{id:'3',title:'다'}],events:[{id:'a',title:'가',time:'23:00',duration:30},{id:'b',title:'나',time:'23:20',duration:20},{id:'c',title:'다',time:'08:00',duration:60},{id:'z',title:'약속',time:'23:10',duration:30}]}}});
  let [moved,at]=mk().moveTask('3',22*60+30);assert.deepEqual(moved,[]);
  assert.deepEqual(at('2026-12-24').events.map(e=>[e.title,e.time]).sort(),[['가','23:00'],['나','23:20'],['다','22:30'],['약속','23:10']].sort());
  [moved,at]=mk().moveTask('3',22*60);assert.deepEqual(moved,[]);
  [moved,at]=mk().moveTask('3',22*60+10);assert.deepEqual(moved,[{title:'가',at:1395}]);
  [moved,at]=mk().moveTask('1',null);const a=at('2026-12-24'),b=at('2026-12-25');
  assert.deepEqual(a.tasks.map(x=>x.id),['2','3']);assert.ok(!a.events.some(e=>e.title==='가'));assert.equal(a.memo,'그대로');
  assert.deepEqual(b.tasks.map(x=>[x.title,x.done]),[['가',false]]);assert.deepEqual(b.events.map(e=>[e.title,e.time,e.duration]),[['가','23:00',30]]);
 }finally{mock.timers.reset();}
});

test('the lock screen banner names the task first and opens the right book',()=>{
 assert.deepEqual(bannerFor({text:'19:00 단어 60개 외우기',n:10,book:'토익 & RC'}),{title:'10분 뒤, 단어 60개 외우기',body:'19:00에 시작해요. 누르면 타이머가 열려요.',url:'./?quick=timer&book='+encodeURIComponent('토익 & RC')});
 assert.equal(bannerFor({text:'00:05 단어'}).title,'단어 시작할 시간이에요');assert.equal(bannerFor({text:'00:05 단어'}).body,'00:05에 시작해요. 누르면 타이머가 열려요.');
 assert.deepEqual(bannerFor({text:'16:00 가정법',kind:'late'}),{title:'가정법, 지금 할까요?',body:'16:00 계획이 지났어요. 시간을 미뤄도 돼요.',url:'./?quick=late'});
 assert.equal(bannerFor({text:'이제 끝내고 기록해요',kind:'end',n:90}).title,'목표 1시간 30분을 채웠어요');
});
test('the review banner counts down to the exam only when there is one ahead',()=>{
 assert.equal(messageFor({due:20,day:'2026-12-25',exam:'2027-01-06'}).title,'시험까지 12일, 오늘 복습 20개 남았어요');
 assert.equal(messageFor({due:20,day:'2026-12-25',exam:'2026-12-01'}).title,'오늘 복습 20개 남았어요');
 assert.equal(messageFor({due:null}).title,'오늘 복습, 잊지 않으셨죠?');assert.equal(messageFor({due:1}).url,'./?quick=review');
});

test('공부 소리 세 가지는 파일이 있고 앱에 공개된다', () => {
  const at = f => new URL('../' + f, import.meta.url), src = readFileSync(at('noah-atelier.js'), 'utf8'), open = readFileSync(at('.assetsignore'), 'utf8').split('\n');
  const kinds = [...src.slice(src.indexOf('rainKinds={'), src.indexOf("rainOff='")).matchAll(/^ (\w+):\['/gm)].map(m => m[1]);
  assert.deepEqual(kinds, ['rain', 'library', 'white']);
  for (const k of kinds) {
    const f = 'noah-sound-' + k + '.mp3', b = readFileSync(at(f));
    assert.ok(open.includes('!/' + f), f);
    assert.ok(b.length > 1e6 && b.length < 4e6 && (b.subarray(0, 3).toString() === 'ID3' || b[0] === 0xff), f);
  }
});

test('노트 효과음은 쓰는 소리가 모두 있고 앱과 함께 저장된다', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), src = read('noah-sfx.js'), sw = read('sw.js'), open = read('.assetsignore').split('\n');
  const names = [.../FILES=\[([^\]]+)\]/.exec(src)[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
  assert.equal(names.length, 9);
  for (const f of ['noah-sfx.js', ...names.map(n => 'noah-sfx-' + n + '.mp3')]) {
    assert.ok(open.includes('!/' + f), f);
    assert.ok(sw.includes("'" + f + "'"), f);
  }
  const used = new Set(['index.html', 'noah-atelier.js', 'noah-paper.js', 'noah-simple.js'].flatMap(f => [...read(f).matchAll(/NoahSfx\??\.play\(([^)]*)\)/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]))));
  for (const n of used) assert.ok(names.includes(n) || (n === 'page' && names.includes('page1')), n);
});

test('일정 하나에 따로 맞춘 알람은 몇 주 뒤 것도 맡기고, 끈 것은 빼고, 공부 알람을 꺼도 남는다 (v20261230-H)',()=>{
 const t=(mo,d,h,m=0)=>new Date(mo<12?2027:2026,mo-1,d,h,m).getTime(),ev=(title,time,x={})=>({id:title,title,time,...x});
 const c=client({studyDiary:{'day:2026-12-24':{tasks:[{id:'1',title:'할 일'}],events:[ev('할 일','20:00'),ev('줌모임','20:00',{ring:60}),ev('조용히','21:00',{ring:false})]},'day:2027-01-15':{events:[ev('먼 약속','20:00',{ring:1440}),ev('그냥 약속','21:00')]},'day:2026-12-01':{events:[ev('지난 것','20:00',{ring:0})]}}});
 assert.deepEqual(c.alarmItems(t(12,24,10),{only:false}),[{start:t(12,24,20),titles:['줌모임'],lead:60,meet:true},{start:t(12,24,20),titles:['할 일']},{start:t(1,15,20),titles:['먼 약속'],lead:1440,meet:true},{start:t(1,15,21),titles:['그냥 약속'],meet:true}]);
 assert.deepEqual(c.alarmItems(t(12,24,10),{only:true}).map(x=>x.titles[0]),['줌모임','먼 약속']);
 const x=c.alarmItems(t(12,24,10),{only:true});assert.deepEqual(c.alarmTimes(x,[],10,t(12,24,10)).map(y=>y.by),[t(12,24,19),t(1,14,20)]);
});
test('몇 주 뒤 알람도 서버가 받아 두고, 약속 배너는 타이머를 권하지 않는다',async()=>{
 const r=rig(),T=Date.now();assert.equal((await (await r.call({action:'set',sub,items:[{at:T+30*86400000,text:'20:00 줌모임',kind:'event',n:10}]})).json()).count,1);
 assert.equal(r.get().storage.at,T+30*86400000);assert.equal(r.get().storage.m.get('rec').items[0].kind,'event');
 assert.deepEqual(bannerFor({text:'20:00 줌모임',kind:'event',n:60}),{title:'1시간 뒤, 줌모임',body:'20:00에 시작해요.',url:'./?quick=late'});
 assert.deepEqual(bannerFor({text:'20:00 줌모임',kind:'event',n:1440}),{title:'내일, 줌모임',body:'내일 20:00에 시작해요.',url:'./?quick=late'});
});
