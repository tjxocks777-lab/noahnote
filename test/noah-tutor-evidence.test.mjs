import {test} from 'node:test';
import assert from 'node:assert/strict';
import E from '../noah-tutor-evidence.js';
import {readFileSync} from 'node:fs';
const t='2026-12-18';
test('only valid distinct first-attempt days count',()=>{
 const q={recall:[['2026-12-17',0,'','', 'B'],['2026-12-17',1],['2026-12-19',1],['2026-11-31',0],['2026-12-16','0'],['2026-12-15',true]]};
 assert.deepEqual(E.recall(q,t).map(r=>r.slice(0,2)),[['2026-12-15',1],['2026-12-17',0]]);
});
test('verified wrong choice uses dated first attempt instead of stale lastPick',()=>{
 const q={answer:'A',choices:{A:'정답',B:'오답',C:'다른 보기'},lastPick:'C',lastWrong:'2026-12-17',recall:[['2026-12-17',0,3,0,'B']]};
 assert.deepEqual(E.wrong(q,t),{day:'2026-12-17',choice:'오답',basis:'날짜가 확인된 첫 시도 오답'});
});
test('undated legacy choice, missing newer choice, and current answer are not invented',()=>{
 const base={answer:'A',choices:{A:'right',B:'wrong'},lastPick:'B'};
 assert.equal(E.wrong(base,t).choice,'');
 assert.equal(E.wrong({...base,lastWrong:t,recall:[['2026-12-17',0,3,0,'B']]},t).choice,'');
 assert.equal(E.wrong({...base,recall:[[t,0,3,0,'A']]},t).choice,'');
});
test('future wrong marker excluded',()=>assert.deepEqual(E.wrong({lastWrong:'2026-12-19',lastPick:'B'},t),{day:'',choice:'',basis:'기록 없음'}));
test('history aggregates only valid bounded date and count cells',()=>{
 const h={'2026-11-21':{p:{done:2,correct:1}},'2026-11-20':{p:{done:99,correct:99}},'2026-12-18':{p:{done:3,correct:2},other:{done:4,correct:4},bad:{done:1,correct:2}},'2026-12-19':{p:{done:99,correct:99}},'2026-11-31':{p:{done:99,correct:99}}};
 assert.deepEqual(E.aggregate(h,t),{attempts:9,correct:7,days:2});
 assert.deepEqual(E.aggregate(h,t,'p'),{attempts:5,correct:3,days:2});
});
test('context data minimization and no mutation',()=>{
 const book={history:{[t]:{p:{done:1,correct:1}}},questions:[{question:'private-other-question'}]};
 const q={part:'p',question:'private-source',answer:'private-answer',recall:[[t,1]]};
 const before=JSON.stringify([book,q]),c=E.context(book,q,t);
 assert.equal(c.question.recordedFirstAttempts,1);assert.equal(c.question.correct,1);
 assert.doesNotMatch(JSON.stringify(c),/private-|question\":\"/);
 assert.equal(JSON.stringify([book,q]),before);
});
test('no records is unknown not zero ability',()=>{
 assert.deepEqual(E.context({}, {}, t).question,{recordedFirstAttempts:0,correct:0,wrong:0,lastResult:'unknown',lastDay:null});
});
test('reject malformed AI response and bound lengths',()=>{
 for(const r of [null,[],{}, {explanation:' '}])assert.throws(()=>E.response(r),/format/);
 const a=E.response({explanation:'x'.repeat(7000),reason:{bad:true},question:'q'.repeat(700)});
 assert.equal(a.explanation.length,6000);assert.equal(a.question.length,400);assert.match(a.reason,/근거/);
});
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const teacher=src.slice(src.indexOf(' function teacher(q,back){'),src.indexOf(' function teacherList(){'));
test('teacher keeps consent, current-question guard and no automatic cause changes',()=>{
 assert.match(teacher,/requestedContext&&contextBox\.checked&&contextRevision===requestedContextRevision\?evidence\.context/);
 assert.match(teacher,/if\(!current\(\)\)return/);
 assert.match(teacher,/priorMemory:consent\(\)\?priorMemory:undefined/);
 assert.match(teacher,/AI 원인 분석\(가설\)/);
 assert.doesNotMatch(teacher,/q\.mistake\s*=/);
 assert.match(src,/<script src="noah-tutor-evidence.js"><\/script>/);
 assert.match(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),/noah-tutor-evidence\.js/);
});
test('teacher source parses as JavaScript',()=>assert.doesNotThrow(()=>new Function(teacher)));
test('conflicting cross-device records are order-independent and agree with review',async()=>{
 await import('../noah-review-priority.js');
 const rows=[[t,1,2,0,'A'],[t,0,2,0,'B']];
 for(const recall of [rows,rows.slice().reverse(),[rows[1],rows[0],rows[1]]]){
  const q={answer:'A',choices:{A:'correct',B:'wrong'},recall};
  assert.deepEqual(E.recall(q,t),[[t,0,'']]);
  assert.deepEqual(E.recall(q,t).map(r=>r.slice(0,2)),globalThis.NoahReviewPriority.log(q,t).map(r=>r.slice(0,2)));
  assert.equal(E.wrong(q,t).choice,'');assert.equal(E.context({},q,t).question.wrong,1);
 }
});
test('only unanimous duplicated wrong choices reach the tutor',()=>{
 const row=[t,0,2,0,'B'],q={answer:'A',choices:{A:'correct',B:'wrong',C:'different'}};
 for(const other of [[t,0,2,0,'C'],[t,0,2,0],row]){
  for(const recall of [[row,other],[other,row]]){
   assert.equal(E.wrong({...q,recall},t).choice,other===row?'wrong':'');
  }
 }
});
test('source guard includes explanation and category without changing record fingerprint',()=>{
 const q={question:'What?',answer:'A',choices:{B:'b',A:'a'},part:'RC5',type:'choice'};
 const sig=E.sourceSignature(q,'old');
 assert.equal(sig,E.sourceSignature({...q,choices:{A:'a',B:'b'}},'old'));
 assert.notEqual(sig,E.sourceSignature(q,'new'));
 for(const change of [{part:'RC6'},{type:'essay'},{answer:'B'},{question:'Changed'}])assert.notEqual(sig,E.sourceSignature({...q,...change},'old'));
 assert.match(teacher,/matches\.length===1&&todayStr\(\)===evidenceDay&&evidence\.evidenceSignature/);
 assert.match(teacher,/questionFP,consent\)/);
 assert.match(teacher,/if\(running\|\|savingNote\)return/);
});
test('actual teacher guard rejects duplicate numeric/string ids and changed wrong evidence or category',()=>{
 const q={id:7,question:'q',answer:'A',choices:{A:'right',B:'wrong',C:'other'},recall:[[t,0,2,0,'B']]};
 const bank={questions:[q]},area={isConnected:true},sourceSig=E.sourceSignature(q,'old'),wrongEvidence=E.wrong(q,t),why='미분류';
 const code=teacher.slice(teacher.indexOf('const current=()=>'),teacher.indexOf("   body.querySelectorAll('[data-level]')",teacher.indexOf('const current=()=>')));
 const current=new Function('area','data','teacherOwner','currentSubject','teacherBook','teacherId','evidence','expText','sourceSig','wrongEvidence','evidenceDay','evidenceSig','todayStr','causes','wyLabel','why','questionFP','window',code+';return current;')(area,bank,bank,'A','A','7',E,()=> 'old',sourceSig,wrongEvidence,t,E.evidenceSignature(q,t),()=>t,()=>[],x=>x,why,null,{});
 assert.equal(current(),true);bank.questions.push({...q,id:'7'});assert.equal(current(),false);bank.questions.pop();
 q.recall=[[t,0,2,0,'C']];assert.equal(current(),false);q.recall=[[t,0,2,0,'B']];assert.equal(current(),true);
 q.id=9;assert.equal(current(),false);
});
test('teacher note commits through the durable candidate path, never mutates live notes before storage',()=>{
 assert.match(teacher,/await sharedCommitNote\(teacherOwner,teacherBook,note,current\)/);assert.doesNotMatch(teacher,/teacherOwner\.notes\.push/);
});

test('90 day evidence separates periods, excludes invalid/future data and never predicts ability',()=>{
 const book={history:{[t]:{RC5:{done:10,correct:8}},'2026-10-01':{RC5:{done:10,correct:3}},'2026-09-01':{RC5:{done:999,correct:999}},'2026-12-19':{RC5:{done:999,correct:999}},'2026-11-31':{RC5:{done:1,correct:1}},'2026-11-11':{RC5:{done:1,correct:2}}}};
 const q={part:'RC5',recall:[[t,0],[t,1],['2026-10-01',0],['2026-10-03',1],['2026-09-01',0],['2026-12-19',0]]};
 const before=JSON.stringify([book,q]),l=E.context(book,q,t).longTerm;
 assert.deepEqual(l.unit,{attempts:20,correct:11,activeDays:2,accuracy:55});
 assert.deepEqual(l.comparison,{deltaPercentagePoints:50,status:'observed'});
 assert.deepEqual(l.question,{recordedDays:3,wrongDays:2,recentWrongDays:1,olderWrongDays:1});
 assert.equal(JSON.stringify([book,q]),before);
 assert.doesNotMatch(JSON.stringify(l),/RC5|2026-/);
});
test('long term comparison does not infer improvement from a small or absent sample',()=>{
 const l=E.context({history:{[t]:{p:{done:4,correct:4}}}},{part:'p'},t).longTerm;
 assert.deepEqual(l.comparison,{deltaPercentagePoints:null,status:'limited'});
 assert.equal(l.older62.accuracy,null);
});

test('outbound tutor history is bounded but preserves latest question and original record',()=>{
 const turns=Array.from({length:8},(_,i)=>({text:'student'+i,answer:'a'.repeat(6000),next:'question'+i,reason:'r'.repeat(600),keyPoint:'k'.repeat(900),mode:'check'}));
 const before=JSON.stringify(turns), compact=E.compactTurns(turns);
 assert.equal(compact.length,3);assert.equal(compact[2].next,'question7');assert.equal(compact[2].answer.length,1500);assert.equal(compact[0].answer.length,500);
 assert.equal(JSON.stringify(turns),before);assert.ok(JSON.stringify(compact).length<6000);
});
