// 노아의 오늘 한마디: 무엇을 먼저 고르는지 (v20261231-D)
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const src=readFileSync(new URL('../noah-word.js',import.meta.url),'utf8'),T='2026-12-31',Y='2026-12-30';
const add=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
function say(books,{last=null,kept=null}={}){
 const store={'noah-note-word:1':kept&&JSON.stringify(kept)};
 const c=vm.createContext({console,Date,Math,JSON,allSubjects:books,lastSubject:last,data:null,currentSubject:null,reviewCats:new Set(),storageBlocked:false,loadFailed:false,pickerEditing:false,
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v;}},document:{addEventListener(){},getElementById:()=>null},$id:()=>({getClientRects:()=>[]}),
  todayStr:()=>T,addDays:add,emptySubjectData:()=>({questions:[],notes:[]}),courseUniqueBank:q=>q,effDailyLimit:()=>15,whenText:d=>d,
  NoahReviewPriority:{evidence:q=>({wrong:q.lastWrong||''})},courseLast:q=>q.studyDay||'',kpParse:x=>x,kpQueue:(n,t,m)=>n.slice(0,m),
  subjectDday:n=>books[n].exam??null,subjectSummary:n=>({due:(books[n].questions||[]).filter(q=>q.nextReviewDate<=T).length,last:books[n].last||'',next:books[n].next||''})});
 c.window=c;vm.runInContext('function csPlan(){const q=data.questions.filter(x=>x.studyDay!=="'+T+'");return {old:q.filter(x=>!x.fresh&&x.nextReviewDate<="'+T+'").map(x=>x.id),fresh:q.filter(x=>x.fresh).map(x=>x.id),focus:data.focus||[],reasons:new Map((data.focus||[]).map(i=>[i,"반복 오답"]))};}\n'+src,c);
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
