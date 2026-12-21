import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../noah-review-priority.js';
import O from '../noah-ocr-review.js';
import V from '../noah-variant-core.js';
import P from '../noah-planner-core.js';
const R=globalThis.NoahReviewPriority, t='2026-12-21',prev='2026-12-20';
const q=(id,extra={})=>({id,question:'Question '+id,answer:'A',part:'RC5',...extra});
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const slice=src.slice(src.indexOf('function courseDate('),src.indexOf('function courseSeen('));
const addDays=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
const {coursePlan,courseLast}=new Function('addDays','todayStr',slice+';return {coursePlan,courseLast};')(addDays,()=>t);
const prefs={fresh:10,includePast:true,mode:'smart'};
test('yesterday recall without lastWrong or studyDay is first review, not new',()=>{
 const wrong=q('wrong',{recall:[[prev,0]],nextReviewDate:'2026-12-31'}),old=q('old',{studyDay:prev,nextReviewDate:t}),fresh=q('fresh');
 const before=JSON.stringify([wrong,old,fresh]),plan=coursePlan([old,wrong,fresh],t,prefs,null);
 assert.deepEqual(plan.old,['wrong','old']);assert.deepEqual(plan.fresh,['fresh']);assert.equal(JSON.stringify([wrong,old,fresh]),before);
 const risk=R.risk(wrong,t,prev);assert.equal(R.rank(wrong,t,risk).urgent,1);
});
test('future wrong markers do not create an urgent review',()=>{
 const future=q('future',{studyDay:prev,lastWrong:'2026-12-22',gameMissDay:'2026-12-23',nextReviewDate:'2026-12-31'});
 assert.deepEqual(coursePlan([future],t,prefs,null).old,[]);assert.equal(R.evidence(future,t).wrong,'');
});
test('today recall excludes repeat scheduling and conflicts conservatively',()=>{
 const today=q('today',{recall:[[t,1],[t,0]],nextReviewDate:t});assert.equal(courseLast(today,t),t);assert.deepEqual(coursePlan([today],t,prefs,null).old,[]);
 assert.equal(R.evidence(today,t).wrong,t);
});
test('later success supersedes previous day wrong',()=>{
 const done=q('done',{recall:[['2026-12-19',0],[prev,1]],lastWrong:'2026-12-19',nextReviewDate:'2026-12-31'});
 assert.deepEqual(coursePlan([done],t,prefs,null).old,[]);
});
test('projective map maps every corner, rejects nonconvex',()=>{
 const quad=[{x:5,y:1},{x:30,y:6},{x:25,y:28},{x:1,y:25}];
 const map=O.project(quad);for(const [i,[u,v]] of [[0,0],[1,0],[1,1],[0,1]].entries()){const actual=map(u,v);assert.ok(Math.abs(actual.x-quad[i].x)<1e-8);assert.ok(Math.abs(actual.y-quad[i].y)<1e-8);}
 assert.equal(O.project([quad[0],quad[2],quad[1],quad[3]]),null);
});
test('rectification is bounded, independent and preserves input',()=>{
 const w=32,h=32,pixels=new Uint8ClampedArray(w*h*4).fill(80),before=pixels.slice();
 const r=O.rectify(pixels,w,h,[{x:1,y:1},{x:30,y:3},{x:28,y:30},{x:2,y:28}]);
 assert.ok(r.width>=26&&r.height>=26);assert.equal(r.pixels.length,r.width*r.height*4);assert.ok(r.pixels.every(x=>x===80));assert.deepEqual(pixels,before);
});
test('technical OCR warns on unreadable text, ratios and exponent; confirmation clears only on user choice',()=>{
 const r={question:'1e-3 Gy, 1:10 [판독불가]'};assert.ok(O.warnings(r).length>=3);assert.ok(O.pending(r,'',false));assert.equal(O.pending(r,'',true),'');
});
test('independent variant rejects mismatches, uncertain and duplicate verdicts',()=>{
 const a={from:1,answer:'A',A:'a',B:'b'},b={from:2,answer:'word'};
 assert.deepEqual(V.verifyIndependent([a,b],[{from:1,answer:'B',verdict:'pass'},{from:2,answer:'word',verdict:'pass'}]).map(x=>x.from),[2]);
 assert.deepEqual(V.verifyIndependent([a],[{from:1,answer:'A',verdict:'pass'},{from:1,answer:'A',verdict:'pass'}]),[]);
 assert.deepEqual(V.verifyIndependent([a],[{from:1,answer:'A',verdict:'uncertain'}]),[]);
});
test('planner surfaces actual reviews on rest days and capacity overage',()=>{
 const items=[q('a',{nextReviewDate:'2026-12-22'}),q('b',{nextReviewDate:'2026-12-23'}),q('c',{nextReviewDate:'2026-12-24',part:'RC6'})],before=JSON.stringify(items);
 const r=P.workload(items,t,[{day:t,n:10},{day:'2026-12-23',n:10}],new Set(['RC5']),false,10,2,'2026-12-25');
 assert.deepEqual(r.rows,[{day:t,n:10,review:2,over:true},{day:'2026-12-22',n:0,review:1,over:false},{day:'2026-12-23',n:10,review:1,over:true}]);assert.equal(r.overDays,2);assert.equal(JSON.stringify(items),before);
});

test('OCR flags table alignment, standalone confusables and superscript without mutating data',()=>{
 const r={question:'| 물질 | 농도 |\n| A | 1O |',explanation:'2 × 10⁻³ Gy'};
 const before=JSON.stringify(r),w=O.warnings(r);
 assert.ok(w.includes('표의 행·열 및 대응 값 확인'));
 assert.ok(w.includes('혼동 문자·소수점 확인'));
 assert.ok(w.includes('수식의 위첨자·아래첨자·지수 확인'));
 assert.ok(O.pending(r,'',false));assert.equal(O.pending(r,'',true),'');
 assert.equal(JSON.stringify(r),before);
});

test('variant punctuation rewrite is not a distinct exercise',()=>{
 assert.equal(V.questionKey('What, is this?'),V.questionKey('What is this!'));
 assert.notEqual(V.questionKey('2+3'),V.questionKey('2-3'));
});
