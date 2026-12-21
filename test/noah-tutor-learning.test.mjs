import {test} from 'node:test';
import assert from 'node:assert/strict';
import E from '../noah-tutor-evidence.js';
import R from '../noah-learning-records.js';
const t='2026-12-21';
const q=(id,recall,extra={})=>({id,question:'문제 '+id,part:'RC5',answer:'A',choices:{A:'yes',B:'no'},recall,...extra});
test('actual period comparison and unit priorities use only valid records',()=>{
 const book={history:{[t]:{RC5:{done:5,correct:2},RC6:{done:2,correct:1},invalid:{done:1,correct:2}},'2026-12-14':{RC5:{done:4,correct:3}},'2026-12-22':{RC5:{done:100,correct:100}}}};
 const src=JSON.stringify(book),r=E.profile(book,t,7);
 assert.equal(r.total.done,7);assert.equal(r.prior.done,4);assert.equal(r.excluded,1);
 assert.equal(r.units[0].status,'review');assert.equal(r.units[1].status,'small');
 assert.equal(r.days.length,7);assert.equal(E.profile(book,t,90).total.done,11);assert.equal(JSON.stringify(book),src);
});
test('recommended items sort repeated confirmed misses, skip duplicate IDs and future rows',()=>{
 const book={questions:[q('repeat',[['2026-12-19',0],['2026-12-20',0]]),q('single',[[t,0]]),q('future',[['2026-12-22',0]]),q('dup',[[t,0]]),q('dup',[[t,0]]),q('good',[[t,1]])]};
 const before=JSON.stringify(book),r=E.profile(book,t,7);
 assert.deepEqual(r.queue.map(x=>x.q.id),['repeat','single']);assert.equal(r.queue[0].misses,2);
 assert.equal(JSON.stringify(book),before);
});
test('90-day recommendation includes more than six first attempt dates',()=>{
 const recall=Array.from({length:12},(_,i)=>['2026-12-'+String(i+1).padStart(2,'0'),0]);
 const book={questions:[q('old',recall)]};assert.equal(E.profile(book,t,90).queue[0].misses,12);assert.equal(E.recall(book.questions[0],t).length,6);
});
test('four learning modes and bounded next step',()=>{
 for(const mode of ['explain','hint','wrong','check'])assert.ok(E.modeInstruction(mode,false,false));
 assert.match(E.modeInstruction('hint',false,false),/공개하지 마세요/);assert.match(E.modeInstruction('check',false,false),/확인 문제/);
 assert.equal(E.response({explanation:'설명',action:'a'.repeat(500),keyPoint:'k'.repeat(800)}).action.length,300);
 assert.equal(E.response({explanation:'설명',keyPoint:'k'.repeat(800)}).keyPoint.length,500);
});
test('empty records are unobserved, not failed performance',()=>{
 const r=E.profile({},t,28);assert.equal(r.total.done,0);assert.equal(r.total.accuracy,null);assert.equal(r.queue.length,0);assert.equal(r.units.length,0);
});
test('memory history distinguishes current, edited, archived and duplicate questions',()=>{
 const a=q('a',[]),b=q('b',[]),row=(id,book,qid,fingerprint)=>({id,book,qid,fingerprint,at:'2026-12-21T00:00:00Z'});
 const s={memory:[row('1','A','a',R.fingerprint(a)),row('2','A','a',null),row('3','A','b',R.fingerprint(b)),row('4','B','a',R.fingerprint(a))]};
 const before=JSON.stringify(s);assert.deepEqual(R.memorySummary(s,'A',[a,b,{...b}]),{total:3,current:1,archived:2,questions:[{qid:'a',turns:1,lastAt:'2026-12-21T00:00:00Z'}]});
 assert.equal(JSON.stringify(s),before);
});
