// 단어마다 다른 복습 간격 (v20261230-E). 기준값은 ts-fsrs 5.4.2 (FSRS-6 기본값)로 계산했다.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>0&&j>i,a);return src.slice(i,j);};
new Function(readFileSync(new URL('../noah-review-priority.js',import.meta.url),'utf8'))();
const P=globalThis.NoahReviewPriority,add=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10),D='2026-12-30';
const {courseGrade,coachSchedule}=new Function('addDays',cut('const COURSE_INTERVALS=','/* 누적 학습 UI */')+cut('function coachLog(','function coachRecord(')+cut('function coachRisk(','\n}\n')+'\n}\n'+cut('// 맞춤 복습이 켜져','}\n')+'}\nreturn {courseGrade,coachSchedule};')(add);
const right=(q,t,slow)=>{courseGrade(q,true,t,Date.parse(t+'T03:00:00Z'));q.recall=[...(q.recall||[]),[t,1,slow?20:2,slow?1:0,'']].slice(-6);coachSchedule(q,t,null);return Math.round((Date.parse(q.nextReviewDate)-Date.parse(t))/864e5);};
const wrong=(q,t)=>{courseGrade(q,false,t,Date.parse(t+'T03:00:00Z'));q.recall=[...(q.recall||[]),[t,0,2,0,'']].slice(-6);return 1;};
const run=(seq,q={id:'a'})=>{let t='2026-01-05';const gaps=[];for(const c of seq){const n=c==='x'?wrong(q,t):right(q,t,c==='s');gaps.push(n);t=add(t,n);}return {q,t,gaps};};
test('기억 계산이 FSRS-6 기준값과 같다',()=>{
 let m=null;const got=[];for(const [g,t] of [[3,0],[3,2],[2,11],[1,30],[3,1]]){m=P.memStep(m,g,t);got.push(m.map(x=>Math.round(x*1000)/1000));}
 assert.deepEqual(got,[[2.307,2.118],[10.964,2.111],[32.203,4.748],[2.384,8.259],[3.929,8.246]]);
});
test('쉬운 단어는 드물게, 자주 틀린 단어와 느린 단어는 자주 나온다',()=>{
 const easy=run('ooooo').gaps,hard=run('xxooooo').gaps.slice(2),slow=run('sssss').gaps;
 for(let i=1;i<5;i++){assert.ok(easy[i]>slow[i]);assert.ok(slow[i]>=hard[i]);}
 assert.ok(easy.every((n,i)=>n<=Math.max(2,Math.ceil((easy[i-1]||1)*2.5))));
});
test('오래 알던 단어는 한 번 틀려도 처음부터 시작하지 않는다',()=>{
 const known=run('oooooxoo').gaps,fresh=run('xoo').gaps;
 assert.equal(known[5],1);assert.ok(known[6]>fresh[1]&&known[7]>fresh[2]);assert.ok(known[6]<known[4]);
});
test('시험이나 게임처럼 다른 곳에서 틀린 것도 다음 간격에 반영된다',()=>{
 const a=run('oooo'),b=run('oooo'),day=add(a.t,-3);
 Object.assign(b.q,{wrongCount:1,lastWrong:day,correctCount:0,nextReviewDate:add(day,1)});
 assert.ok(right(b.q,a.t)<right(a.q,a.t));
});
test('기록이 없던 공책은 지금까지의 맞힌 횟수에서 이어 간다',()=>{
 const old=()=>({id:'b',studyStart:'2026-11-01',studyDay:add(D,-14),lastReviewed:Date.parse(add(D,-14)),correctCount:5,wrongCount:0,mastered:true,nextReviewDate:D});
 const n=right(old(),D),m=right({...old(),wrongCount:3},D);assert.ok(n>14&&n<=35);assert.ok(m<n&&m>=14);
});
test('같은 날 다시 맞히거나 틀리거나 찍은 답은 날짜를 미루지 않는다',()=>{
 const q=run('ooo').q,t=q.nextReviewDate;right(q,t);const kept=JSON.stringify(q);coachSchedule(q,t,null);assert.equal(JSON.stringify(q),kept);
 for(const k of ['lastWrong','gameMissDay','guessDay']){const w={...run('ooo').q,[k]:D,nextReviewDate:add(D,1)};coachSchedule(w,D,null);assert.equal(w.nextReviewDate,add(D,1),k);}
});
test('찍어서 맞힌 뒤에는 간격이 짧아진다',()=>{
 const a=run('oooo'),g=run('oooo');g.q.guessDay=add(a.t,-1);assert.ok(right(g.q,a.t)<right(a.q,a.t)/3);
});
test('망가진 기록이 있어도 하루에서 120일 사이로 잡는다',()=>{
 for(const mem of [null,[],[0,5,D,0],['x',5,'2026-01-01',0],[5,99,'2026-01-01',0],[5,5,'2027-05-01',0],[1e9,5,'2026-01-01',0],[NaN,NaN,'',NaN]]){
  const r=P.memory({correctCount:3,wrongCount:-2,mem},D,false);assert.ok(Number.isInteger(r.days)&&r.days>=1&&r.days<=120,JSON.stringify(mem));assert.ok(r.mem.slice(0,2).every(Number.isFinite));
 }
 assert.equal(P.memory({},'엉뚱한 날',false),null);
});
test('시험 뒤로 넘어갈 복습은 시험 전 마지막 한 주에 나누어 나온다',()=>{
 const base=run('oooo'),seen=new Set();
 for(let i=0;i<40;i++){const q={...structuredClone(base.q),id:'w'+i};courseGrade(q,true,base.t,1);coachSchedule(q,base.t,20);const n=Math.round((Date.parse(q.nextReviewDate)-Date.parse(base.t))/864e5);assert.ok(n>=13&&n<=19,String(n));seen.add(n);}
 assert.ok(seen.size>=5);
 const near=structuredClone(base.q);courseGrade(near,true,base.t,1);coachSchedule(near,base.t,5);assert.ok(Date.parse(near.nextReviewDate)>Date.parse(add(base.t,5)));
});
