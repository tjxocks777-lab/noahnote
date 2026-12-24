// 일간 공부 플래너: 10분 표에는 실제 시각이 있는 기록만 칠하고, 예전 기록은 그대로 둔다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const C=createRequire(import.meta.url)('../ark-core.js');
const ark=read('ark.js');
const focusSpans=new Function('C',ark.slice(ark.indexOf('function focusSpans('),ark.indexOf('function focus('))+';return focusSpans;')(C);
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
