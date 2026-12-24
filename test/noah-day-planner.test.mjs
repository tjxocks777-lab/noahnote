// 일간 공부 플래너: 10분 표에는 실제 시각이 있는 기록만 칠하고, 예전 기록은 그대로 둔다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const C=createRequire(import.meta.url)('../ark-core.js');
const ark=read('ark.js');
const focusSpans=new Function('C',ark.slice(ark.indexOf('function focusSpans('),ark.indexOf('/* ── 앱에서 공부한 시간'))+';return focusSpans;')(C);
const src=read('noah-atelier.js').split('/* Study diary —')[1];
const code=src.slice(src.indexOf('const modes='),src.indexOf('function decorateHtml'));
const day='2026-12-24',at=(h,m=0)=>new Date(2026,11,24,h,m).getTime();
const api=data=>new Function('data','todayStr','jrHas','noteHasVisual',code+';selected="'+day+'";owner=data;return {studySpans,penOf,plannerView:v=>dayView(v,"A"),stats};')(data,()=>day,e=>!!e?.text,()=>false);

test('timer spans skip pauses and never run past the chosen length',()=>{
 let t={duration:25*60000,elapsed:0,running:true,startedAt:at(9)};
 t={...t,elapsed:C.elapsed(t,at(9,10)),running:false,spans:focusSpans(t,at(9,10))};
 assert.deepEqual(focusSpans(t,at(9,30)),[[at(9),at(9,10)]]);
 t={...t,running:true,startedAt:at(9,40)};
 assert.deepEqual(focusSpans(t,at(12)),[[at(9),at(9,10)],[at(9,40),at(9,55)]]);
});
test('records without a time stay in the total but are not painted',()=>{
 const a=api({arkFocus:{old:{day,minutes:15},now:{day,minutes:20,spans:[[at(9),at(9,20)]]}}});
 assert.deepEqual(a.studySpans(day),[[540,560]]);assert.equal(a.stats(day).minutes,35);
 assert.match(a.plannerView({tasks:[{id:'1',title:'단어'}]}),/시각을 모르는 15분/);
});
test('a span over midnight is cut at each day',()=>{
 const a=api({arkFocus:{x:{day,minutes:60,spans:[[at(23,30),at(24,30)]]}}});
 assert.deepEqual(a.studySpans(day),[[1410,1440]]);assert.deepEqual(a.studySpans('2026-12-25'),[[0,30]]);
});
test('each subject keeps one pen, and drawing never edits the record',()=>{
 const data={questions:[{part:'동사'},{part:'단어'}],notes:[],studyDiary:{}},a=api(data);
 assert.equal(a.penOf('동사 · 정리'),a.penOf('동사 · 풀이'));assert.notEqual(a.penOf('동사'),a.penOf('단어'));
 const v={tasks:[{id:'1',title:'동사 · <b>정리</b>',done:false}],events:[{id:'e',title:'동사 · <b>정리</b>',time:'09:00',duration:30}],goal:'g',memo:'m'},before=JSON.stringify([v,data]);
 const html=a.plannerView(v);assert.ok(!html.includes('<b>정리'));assert.match(html,/class="plan"/);assert.equal(JSON.stringify([v,data]),before);
 assert.match(a.plannerView({}),/dp-ask/);assert.doesNotMatch(a.plannerView({memo:'예전 회고'}),/dp-ask/);
 assert.match(a.plannerView({tasks:[{id:'1',title:'끝',done:true}]}),/dp-finish/);
});

test('an eight-hour session counts everywhere, and its photos are backed up and synced like other attachments',()=>{
 const H=createRequire(import.meta.url)('../ark-harbor-core.js'),book={arkFocus:{x:{day,minutes:480,title:'동사 · 정리',spans:[[at(9),at(17)]],att:[{id:'p1',ar:1,k:'start',at:at(9)},{id:'p2',ar:1,k:'end',at:at(17)}]}}};
 assert.equal(C.focusStats(book).minutes,480);assert.equal(H.calendar({T:book},day).at(-1).focus,480);
 assert.deepEqual(H.attachmentRefs({T:book}),['p1','p2']);
 const html=api({...book,studyDiary:{}}).plannerView({tasks:[{id:'1',title:'동사 · 정리'}],noShots:['p2']});
 assert.match(html,/data-shot="p1"/);assert.doesNotMatch(html,/data-shot="p2"/);
});

/* 앱에서 공부한 시간: 5초마다 부르는 것을 흉내 낸다. touch(t) 는 그때까지 마지막으로 만진 시각 */
const studied=(from,to,run,touch=t=>t,at={subject:'T',day,kind:'review'})=>{let done=null;for(let t=from;t<=to&&!done;t+=5000)({run,done}=C.studyTick(run,at,t,touch(t),'s'+t));return {run,done};};
test('time spent studying in the app adds up, and stops when the hands are off',()=>{
 let {run}=studied(at(9),at(9,10),null);assert.equal(C.studyMinutes(run),10);assert.deepEqual(run.spans,[[at(9),at(9,10)]]);
 // 9:10 에 손을 떼면 9:10:30 까지만 센다
 ({run}=studied(at(9,10)+5000,at(9,14),run,()=>at(9,10)));assert.deepEqual(run.spans,[[at(9),at(9,10)+30000]]);
 // 잠깐 뒤 돌아오면 같은 기록에 새 토막으로 잇는다
 ({run}=studied(at(9,14),at(9,20),run));assert.deepEqual(run.spans,[[at(9),at(9,10)+30000],[at(9,14),at(9,20)]]);
});
test('leaving, switching or a long break closes the record exactly once',()=>{
 const {run}=studied(at(9),at(9,5),null);
 let r=C.studyTick(run,null,at(9,5)+5000,at(9,5),'n',true);assert.equal(r.run,null);assert.equal(r.done,run);
 // 화면만 꺼졌을 때는 기다린다. 5분이 지나면 닫는다
 r=C.studyTick(run,null,at(9,6),at(9,5),'n');assert.equal(r.run,run);assert.equal(r.done,null);
 r=C.studyTick(run,null,at(9,11),at(9,5),'n');assert.equal(r.done,run);
 r=C.studyTick(run,{subject:'T',day,kind:'memo'},at(9,5)+5000,at(9,5),'n');assert.equal(r.done,run);assert.equal(r.run.kind,'memo');
 r=C.studyTick(run,{subject:'T',day:'2026-12-25',kind:'review'},at(9,5)+5000,at(9,5),'n');assert.equal(r.done,run);assert.equal(r.run.day,'2026-12-25');
 assert.equal(C.studyTick(null,null,at(9),at(9),'n',true).run,null);
});
test('app study paints over the plan of that hour in its colour, or carries its own name',()=>{
 const book={arkFocus:{a:{day,minutes:20,title:'암기',app:'memo',spans:[[at(9),at(9,20)]]}}},v={tasks:[{id:'1',title:'단어 · 외우기'}],events:[{id:'e',title:'단어 · 외우기',time:'09:00',duration:30}]};
 const pen=h=>[...h.matchAll(/<i class="(plan|real)"[^>]*--pen:([^;]+);/g)].map(x=>x[2]);
 const on=api({...book,studyDiary:{}}).plannerView(v);assert.equal(pen(on)[0],pen(on)[1]);assert.doesNotMatch(on,/>암기<\/em>/);
 const off=api({...book,studyDiary:{}}).plannerView({tasks:v.tasks});assert.match(off,/>암기<\/em>/);
});
test('목표를 채우고 이어서 한 시간은 제한 없이 쌓이고, 8시간을 넘어도 합계에 들어간다',()=>{
 const start=1e12,t={duration:24*3600000,open:50*60000,elapsed:50*60000,running:true,startedAt:start};
 assert.deepEqual({...C.focusReward(t,start+9*3600000)},{minutes:590,complete:true});
 const H=createRequire(import.meta.url)('../ark-harbor-core.js'),day='2026-12-24',book={arkFocus:{x:{day,minutes:590}}};
 assert.equal(C.focusStats(book).minutes,590);assert.equal(H.calendar({T:book},day).at(-1).focus,590);
});
