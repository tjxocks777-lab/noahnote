import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import C from '../noah-pro-core.js';
import '../noah-review-priority.js';
const root=new URL('../',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),'utf8');
const html=read('index.html'),sw=read('sw.js');
test('all inline and linked app scripts parse, no merge markers remain',()=>{
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  const src=m[1].match(/\bsrc="([^"]+)"/);
  if(src&&!/^https?:/.test(src[1]))assert.doesNotThrow(()=>new vm.Script(read(src[1]),{filename:src[1]}));
  else if(!src&&!/type="(?:application\/json|application\/ld\+json)"/i.test(m[1]))assert.doesNotThrow(()=>new vm.Script(m[2]));
 }
});
test('every local linked script, stylesheet, icon and manifest exists in immutable shell',()=>{
 const entries=[...sw.match(/const SHELL = \[(.*?)\];/s)[1].matchAll(/'([^']+)'/g)].map(x=>x[1]);
 for(const m of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/gi)){
  const name=m[1];if(/^https?:/.test(name))continue;
  assert.ok(entries.includes(name),name+' missing from offline shell');
 }
 for(const name of entries.filter(x=>x!=='./'))assert.ok(fs.existsSync(new URL(name,root)),name+' absent');
 const build=/const BUILD = '([^']+)'/.exec(sw)[1];
 assert.match(build,/^\d{8}-INT\d+-[A-Z0-9-]+$/);
 assert.ok(html.includes('id="app-ver">'+build+'<'));
});
test('conflicting same-date recall never loses mistake evidence regardless of merge order',()=>{
 const d='2026-12-17',t='2026-12-18';
 for(const rows of [[[d,1,2,1],[d,0]],[[d,0],[d,1,2,1]]]){
  const q={recall:rows};
  assert.deepEqual(globalThis.NoahReviewPriority.log(q,t).map(a=>a.slice(0,2)),[[d,0]]);
  assert.equal(C.risk(q,t).misses,1);
  assert.equal(C.risk(q,t).attempts,1);
 }
});
test('merged error reporting retains AA taxonomy and V whitespace normalization',()=>{
 assert.deepEqual(C.errorTags({mistake:{tags:[' slip ','slip','bad',null,'time']}}),['slip','time']);
 assert.deepEqual(C.errors({questions:[{id:'q',wrongCount:1,mistake:{tags:[' slip ']}},{id:'q',wrongCount:2},{id:'b',scanWrong:true}]},'2026-12-18'),{total:2,rows:[['slip',1],['미분류',1]]});
});

test('guided diary fills day, week, month and preserves existing records, repeated plans and time conflicts',()=>{
 const src=read('noah-atelier.js').split('/* Study diary —')[1];
 const code=src.slice(src.indexOf('const modes='),src.indexOf('function decorateHtml'));
 const data={questions:[{part:'동사'}],notes:[],studyDiary:{'day:2026-12-23':{tasks:[{id:'old',title:'기존 할 일',done:true}],events:[{id:'e',title:'기존 일정',time:'08:00'}],goal:'기존 목표',memo:'기존 일기'}}};
 const ctx=vm.createContext({data,todayStr:()=> '2026-12-23',crypto:globalThis.crypto});
 vm.runInContext(code+"\nbook='TOEIC';owner=data;globalThis.run=w=>makePlan(w);globalThis.apply=p=>applyPlan(p);globalThis.out=()=>Object.fromEntries([...drafts].map(([k,v])=>[k,v.value]));",ctx);
 const w={scope:'day',day:'2026-12-23',answers:{focus:'vocab',topic:'동사',mins:'60',start:'08:00',pace:'balanced',exam:{day:'2027-01-05',title:'토익'}}};
 const p=ctx.run(w);assert.equal(p.days[0].tasks[0].time,'09:00');ctx.apply(p);
 const d=ctx.out()['day:2026-12-23'];assert.equal(d.tasks.length,3);assert.equal(d.memo,'기존 일기');assert.equal(d.minutes,60);assert.equal(d.events.length,3);assert.equal(d.tasks[0].done,true);assert.ok(d.goal.includes('기존 목표'));
 assert.equal(ctx.out()['month:2027-01-01'].events[0].title,'토익');assert.equal(data.studyDiary['day:2026-12-23'].tasks.length,1);
 ctx.apply(ctx.run(w));assert.equal(ctx.out()['day:2026-12-23'].tasks.length,3);assert.equal(ctx.out()['day:2026-12-23'].minutes,60);
 const week=ctx.run({scope:'week',day:'2026-12-28',answers:{focus:'review',topic:'all',mins:'30',start:'18:00',days:'weekdays',pace:'light'}});assert.equal(week.days.length,5);ctx.apply(week);
 assert.ok(ctx.out()['week:2026-12-28'].tasks.length===1);
 const month=ctx.run({scope:'month',day:'2027-01-01',answers:{focus:'mixed',topic:'all',mins:'90',start:'flex',days:'daily',pace:'focus',exam:{day:'2027-01-10',title:'시험'}}});assert.equal(month.days.length,9);assert.equal(month.total,810);assert.ok(month.days.every(d=>d.tasks.every(t=>t.time==='')));
});
