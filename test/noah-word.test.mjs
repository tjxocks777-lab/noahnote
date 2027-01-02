// 노아의 오늘 한마디: 무엇을 먼저 고르는지 (v20261231-D)
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const src=readFileSync(new URL('../noah-word.js',import.meta.url),'utf8'),T='2026-12-31',Y='2026-12-30';
const add=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
function say(books,{last=null,kept=null,week=false}={}){
 const store={'noah-note-word:1':kept&&JSON.stringify(kept)};
 const c=vm.createContext({console,Date,Math,JSON,allSubjects:books,lastSubject:last,data:null,currentSubject:null,reviewCats:new Set(),storageBlocked:false,loadFailed:false,pickerEditing:false,
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v;}},document:{addEventListener(){},getElementById:()=>null},$id:()=>({getClientRects:()=>[]}),
  todayStr:()=>T,addDays:add,emptySubjectData:()=>({questions:[],notes:[]}),courseUniqueBank:q=>q,effDailyLimit:()=>15,whenText:d=>d,
  NoahReviewPriority:{evidence:q=>({wrong:q.lastWrong||''})},courseLast:q=>q.studyDay||'',kpParse:x=>x,kpQueue:(n,t,m)=>n.slice(0,m),
  subjectDday:n=>books[n].exam??null,subjectSummary:n=>({due:(books[n].questions||[]).filter(q=>q.nextReviewDate<=T).length,last:books[n].last||'',next:books[n].next||''})});
 c.window=c;vm.runInContext('function csPlan(){const q=data.questions.filter(x=>x.studyDay!=="'+T+'");return {old:q.filter(x=>!x.fresh&&x.nextReviewDate<="'+T+'").map(x=>x.id),fresh:q.filter(x=>x.fresh).map(x=>x.id),focus:data.focus||[],reasons:new Map((data.focus||[]).map(i=>[i,"반복 오답"]))};}\n'+src,c);
 if(week){c.NoahPaper={items:d=>c.data.rows?.[d]||[]};return JSON.parse(JSON.stringify(c.NoahWord.week()));}
 const w=c.NoahWord.word();assert.equal(c.data,null);assert.equal(c.currentSubject,null);return w&&{text:(w.lead?w.lead+' ':'')+w.say.join(''),book:w.task?.name,ids:w.task?.ids.length,go:w.go,why:w.why};
}
const cards=(n,o={})=>Array.from({length:n},(_,i)=>({id:(o.key||'w')+i,type:'memo',question:'word',answer:'뜻',nextReviewDate:T,...o}));
test('어제 틀린 것이 밀린 복습보다 먼저다',()=>{
 const w=say({토익:{questions:[...cards(30),...cards(4,{key:'m',lastWrong:Y})],last:Y}},{last:'토익'});
 assert.equal(w.text,'오늘은 이것부터. 어제 틀린 단어 4개부터 봐요');assert.equal(w.ids,4);
});
test('밀린 복습은 12개까지만 고르고 며칠 만인지 말한다',()=>{
 const w=say({토익:{questions:cards(300),last:'2026-12-25'}},{last:'토익'});assert.equal(w.text,'6일 만이에요, 반가워요. 복습할 단어 12개부터 봐요');
});
test('시험이 2주 안이면 마지막에 펼친 공책보다 먼저 본다',()=>{
 const w=say({토익:{questions:cards(9)},한국사:{questions:[],notes:[{id:'n',content:'x'}],exam:1}},{last:'토익'});
 assert.equal(w.book,'한국사');assert.equal(w.text,'내일이 시험이에요. 요점 1장을 떠올려 봐요');
 assert.equal(say({토익:{questions:cards(9)},한국사:{questions:cards(9),exam:15}},{last:'토익'}).book,'토익');
});
test('밀린 복습이 다른 공책에 있으면 새것보다 그것을 먼저 고른다',()=>{
 assert.equal(say({토익:{questions:cards(5,{fresh:true})},영문법:{questions:cards(3)}},{last:'토익'}).book,'영문법');
 assert.equal(say({토익:{questions:cards(5,{fresh:true})}},{last:'토익'}).text,'오늘은 이것부터. 새 단어 5개를 만나 봐요');
});
test('하다 만 것은 남은 만큼 이어 하고, 다 하면 다 봤다고 한다',()=>{
 const task={name:'토익',kind:'due',what:'단어',n:3,ids:['w0','w1','w2'],block:'memo'},q=cards(3);q[0].studyDay=T;
 assert.equal(say({토익:{questions:q}},{kept:{day:T,task}}).text,'아까 하던 게 남아 있어요. 단어 2개를 마저 봐요');
 assert.match(say({토익:{questions:q}},{kept:{day:Y,task}}).text,/복습할 단어 2개/);
 q.forEach(x=>x.studyDay=T);const w=say({토익:{questions:q}},{kept:{day:T,task}});assert.equal(w.text,'단어 3개, 다 봤어요!');assert.equal(w.go,'');
});
test('할 게 없거나 빈 공책일 때',()=>{
 assert.equal(say({토익:{questions:cards(3,{studyDay:T,nextReviewDate:add(T,1)}),last:T,next:add(T,1)}}).text,'오늘 할 건 다 했어요');
 assert.equal(say({토익:{questions:[],notes:[]}}).go,'사진으로 시작');assert.equal(say({}),null);
});
test('아이폰 홈 위젯에 넘기는 7일: 오늘은 노아의 말 그대로, 내일부터는 그날까지의 복습, 일정은 일지의 줄을 아침부터',()=>{
 const d3=add(T,3),rt={title:'아침 운동',a:420,b:480,pen:'#dccff5',rt:true};
 const book={questions:[...cards(2),...cards(3,{key:'n',nextReviewDate:d3})],notes:[],goal:{examDate:add(T,2)},exam:2,arkFocus:{a:{day:T,minutes:50},b:{day:T,minutes:30.4},c:{day:Y,minutes:99}},
  rows:{[T]:[{title:'단어',a:NaN,b:NaN,pen:'#f8dd90',id:'2'},{title:'LC 파트 2',a:1140,b:1200,pen:'#b2ccf1',id:'3',ok:true},rt],[add(T,1)]:[{title:'토익 모의고사',a:600,b:700,pen:'#b2ccf1',id:'4'}]}};
 const other={questions:[],notes:[],rows:{[T]:[rt,{title:'개념 정리',a:540,b:600,pen:'#f4c0d3',id:'9'}]}};
 const w=say({토익:book,한국사:other},{last:'토익',week:true});
 assert.equal(w.length,7);assert.equal(w[0].say,'복습할 단어 2개부터 봐요');assert.equal(w[0].minutes,80);assert.deepEqual([w[0].done,w[0].todo],[1,3]);assert.equal(w[0].book,'토익');
 assert.deepEqual(w[0].plans.map(p=>[p.a,p.title,p.routine,p.done]),[[420,'아침 운동',true,false],[540,'개념 정리',false,false],[1140,'LC 파트 2',false,true],[null,'단어',false,false]]);
 assert.deepEqual(w[0].exam,{name:'토익',n:2});assert.equal(w[1].lead,'내일이 시험이에요.');assert.equal(w[1].plans[0].title,'모의고사');assert.equal(w[2].lead,'오늘이 시험이에요.');
 assert.equal(w[3].exam,null);assert.equal(w[3].say,'복습할 단어 5개부터 봐요');assert.equal(w[1].minutes,0);
 assert.deepEqual(say({},{week:true}),[]);
 assert.equal(say({토익:{questions:cards(3,{studyDay:T,nextReviewDate:add(T,2)}),notes:[]}},{week:true})[1].say,'오늘은 복습이 없어요');
});
