// 단어시험 답이 복습에 이어지는지 (v20261229-G)
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>0&&j>i,a);return src.slice(i,j);};
new Function(readFileSync(new URL('../noah-review-priority.js',import.meta.url),'utf8'))();
const D='2026-12-29',NEXT='2026-12-30';
const make=()=>new Function('ArkHarborCore','flOk','todayStr',
 'const addDays=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);'+
 cut('const COURSE_INTERVALS=','/* 누적 학습 UI */')+cut('function coachLog(','function coachRisk(')+cut('function logHistory(','function renderHistory(')+
 cut('const wordKey=','function meaningType(')+cut('function wtApply(','// 답마다 저장하면')+
 ';return {wtApply,coursePlan};')({freezeDaily(){}},q=>q.type==='memo',()=>D);
const word=(id,extra={})=>({id,type:'memo',part:'Day 1',question:'word'+id,answer:'뜻'+id,wrongCount:0,correctCount:0,nextReviewDate:D,...extra});
const row=(q,good,extra={})=>({q,good,day:D,sec:2,pick:good?q.answer:'뜻2',retry:false,...extra});
const prefs={mode:'smart',includePast:true,fresh:10};
test('틀린 단어는 다음 날 복습의 맨 앞에 나온다',()=>{
 const {wtApply,coursePlan}=make(),q=word(1,{correctCount:4,mastered:true,box:2,studyStart:'2026-12-01',studyDay:'2026-12-20',nextReviewDate:'2027-01-20'}),due=word(2,{correctCount:1,studyStart:'2026-12-01',studyDay:'2026-12-20',nextReviewDate:NEXT});
 const book={questions:[due,q]};wtApply(book,[row(q,false)],true);
 assert.equal(q.nextReviewDate,NEXT);assert.equal(q.wrongCount,1);assert.equal(q.lastWrong,D);assert.equal(q.mastered,false);
 assert.deepEqual(q.recall,[[D,0,2,0,'2']]);
 assert.deepEqual(coursePlan(book.questions,NEXT,prefs).old,[1,2]);
});
test('같은 날 여러 번 틀려도 틀린 횟수는 한 번이다',()=>{
 const {wtApply}=make(),q=word(1);wtApply({questions:[q]},[row(q,false),row(q,false,{retry:true})],true);
 assert.equal(q.wrongCount,1);assert.equal(q.recall.length,1);
});
test('맞힌 답은 기록만 남기고 복습 날짜는 그대로 둔다',()=>{
 const {wtApply}=make(),q=word(1,{correctCount:1}),before={...q},book={questions:[q]};wtApply(book,[row(q,true)],true);
 assert.deepEqual(q,before);assert.deepEqual(book.history[D],{'Day 1':{done:1,correct:1}});
});
test('틀린 것만 다시에서 맞혀도 내일 복습은 남고 기록은 두 번 세지 않는다',()=>{
 const {wtApply}=make(),q=word(1),book={questions:[q]};wtApply(book,[row(q,false),row(q,true,{retry:true})],true);
 assert.equal(q.nextReviewDate,NEXT);assert.equal(q.retryOkOn,D);assert.deepEqual(book.history[D],{'Day 1':{done:1,correct:0}});
});
test('시험에서 틀린 새 단어가 오늘 새로 배울 자리를 줄이지 않는다',()=>{
 const {wtApply,coursePlan}=make(),qs=[1,2,3,4].map(i=>word(i));wtApply({questions:qs},[row(qs[0],false),row(qs[1],false)],true);
 const p=coursePlan(qs,D,{...prefs,fresh:2});assert.equal(p.started,0);assert.deepEqual(p.fresh,[3,4]);
});
test('혼자 하는 게임에서 헷갈린 단어는 다음 날 다시 나오고 맞힌 횟수는 그대로다',()=>{
 const {coursePlan}=make(),q=word(1,{correctCount:4,mastered:true,studyStart:'2026-12-01',studyDay:'2026-12-20',nextReviewDate:'2027-01-20'});
 const gameMiss=new Function('data','todayStr','addDays',cut('let gameDirty=null;','function gameSave(')+';return gameMiss;')({},()=>D,(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10));
 gameMiss(q);assert.equal(q.nextReviewDate,NEXT);assert.equal(q.correctCount,4);assert.equal(q.wrongCount,0);assert.deepEqual(coursePlan([q],NEXT,prefs).old,[1]);
});
