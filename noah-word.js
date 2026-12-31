/* 노아의 오늘 한마디 (v20261231-D)
   첫 화면에서 노아가 공책들을 보고 지금 할 것 하나만 고른다. 누르면 그 공책의 그 카드가 바로 열린다.
   고르는 순서: 하던 것 → 어제 틀린 것 → 자꾸 틀리는 것 → 날짜가 된 복습(오래된 것부터) → 떠올릴 요점 → 새로 배울 것.
   공책 순서: 시험이 2주 안에 있는 공책(가까운 것부터) → 마지막에 펼친 공책 → 나머지. AI 를 쓰지 않고 이 기기의 기록만 읽는다. */
(()=>{
const KEY='noah-note-word:1',MANY=12,CARDS=5;
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');return v?.day===todayStr()?v:null;}catch(_){return null;}};
const write=v=>{try{localStorage.setItem(KEY,JSON.stringify(v));}catch(_){}};
/* 공책을 펼치지 않고 그 공책의 오늘 계획을 읽는다. 읽는 동안만 잠깐 바꿔 끼운다 */
function peek(name,fn){
 const d=data,c=currentSubject,cats=reviewCats;
 try{const s=name===c?d:allSubjects[name];currentSubject=name;data={...emptySubjectData(),...s,questions:s.questions||[],notes:s.notes||[],settings:{wrongDays:1,correctDays:3,dailyLimit:15,masteredLimit:5,...s.settings}};reviewCats=new Set();return fn(data);}
 finally{data=d;currentSubject=c;reviewCats=cats;}
}
const noun=qs=>qs.every(q=>q.type==='memo')?(qs.every(q=>/^[A-Za-z][A-Za-z' -]*$/.test(q.question.trim()))?'단어':'암기 카드'):qs.every(q=>q.type!=='memo')?'문제':'카드';
function options(name){
 return peek(name,s=>{
  const t=todayStr(),y=addDays(t,-1),out=[],bank=new Map(courseUniqueBank(s.questions).map(q=>[q.id,q])),plan=csPlan(),get=ids=>ids.map(id=>bank.get(id)).filter(Boolean);
  const add=(kind,qs,say,pose,max=MANY)=>{if(!qs.length)return;const pick=qs.slice(0,Math.min(max,effDailyLimit()));out.push({name,kind,pose,what:noun(pick),n:pick.length,ids:pick.map(q=>q.id),say:say(noun(pick),pick.length),block:pick.every(q=>q.type!=='memo')?'quiz':'memo'});};
  const old=get(plan.old),missed=old.filter(q=>NoahReviewPriority.evidence(q,t).wrong===y),left=old.filter(q=>!missed.includes(q));
  add('miss',missed,(w,n)=>['어제 틀린 '+w+' '+n+'개','부터 봐요'],'think');
  const weak=get(plan.focus||[]).filter(q=>left.includes(q)&&/반복 오답|최근 오답|이전 오답/.test(plan.reasons.get(q.id)));
  if(weak.length>2)add('weak',weak,(w,n)=>['자꾸 틀리는 '+w+' '+n+'개','부터 봐요'],'think',8);
  add('due',left,(w,n)=>['복습할 '+w+' '+n+'개','부터 봐요'],'base');
  const cards=s.notes.filter(n=>kpParse(n.content)&&(!n.kp?.d||n.kp.d<=t)&&n.kp?.t!==t);
  if(cards.length){const pick=kpQueue(cards,t,CARDS);out.push({name,kind:'note',pose:'base',what:'요점',n:pick.length,ids:pick.map(n=>n.id),say:['요점 '+pick.length+'장','을 떠올려 봐요']});}
  add('fresh',get(plan.fresh),(w,n)=>['새 '+w+' '+n+'개','를 만나 봐요'],'base');
  return out;
 });
}
function books(){
 const names=Object.keys(allSubjects),near=n=>{const d=subjectDday(n);return d!==null&&d<=14?d:99;},due=Object.fromEntries(names.map(n=>[n,subjectSummary(n).due]));
 return names.sort((a,b)=>near(a)-near(b)||(b===lastSubject)-(a===lastSubject)||due[b]-due[a]||a.localeCompare(b,'ko'));
}
const doneIn=w=>peek(w.name,s=>{const t=todayStr();return w.kind==='note'?w.ids.filter(id=>{const n=s.notes.find(x=>x.id===id);return !n||n.kp?.t===t;}):w.ids.filter(id=>{const q=s.questions.find(x=>x.id===id);return !q||courseLast(q,t)===t;});}).length;
/* 노아가 하는 말 하나: {pose, lead(앞말), say:[무엇을, 뒷말], why(다 했을 때 덧붙이는 말), go(누를 수 있으면), task} */
function word(){
 const order=books(),kept=read();if(!order.length)return null;
 if(kept?.task&&Object.hasOwn(allSubjects,kept.task.name)&&!kept.over){
  const w=kept.task,left=w.n-doneIn(w);
  if(left>0)return {pose:'write',lead:'아까 하던 게 남아 있어요.',say:[w.what+' '+left+(w.kind==='note'?'장':'개'),(w.kind==='note'?'을':'를')+' 마저 봐요'],go:'이어서 하기',task:w};
  kept.over=true;write(kept);
 }
 let task=null,fresh=null;for(const name of order){const list=options(name);if(task=list.find(x=>x.kind!=='fresh'))break;fresh??=list[0];}
 task??=fresh;
 const past=kept?.over&&kept.task;
 if(past)return {pose:'star',lead:'',say:[past.what+' '+past.n+(past.kind==='note'?'장':'개'),', 다 봤어요!'],why:task?'더 하고 싶으면 '+(task.name===past.name?'':task.name+' ')+task.say[0]+(task.kind==='note'?'이':'가')+' 있어요.':'오늘 할 건 여기까지예요. 내일 또 봐요.',go:task?'이어서 하기':'',task,rest:true};
 if(!task){
  const t=todayStr(),studied=order.some(n=>subjectSummary(n).last===t),next=order.map(n=>subjectSummary(n).next).filter(Boolean).sort()[0],empty=order.every(n=>!allSubjects[n].questions?.length&&!allSubjects[n].notes?.length);
  if(empty)return {pose:'hi',lead:'반가워요, 노아예요.',say:['공부할 책','을 한 장 찍어 주세요'],why:'단어와 문제로 정리해 둘게요.',go:'사진으로 시작',scan:order[0]};
  return {pose:'star',lead:'',say:[studied?'오늘 할 건 다 했어요':'오늘은 복습이 없어요',''],why:next?'다음 복습은 '+whenText(next)+'이에요.':'푹 쉬고 내일 또 봐요.',go:'',rest:true};
 }
 const d=subjectDday(task.name),last=subjectSummary(task.name).last,gap=last?Math.round((Date.parse(todayStr())-Date.parse(last))/864e5):0;
 const lead=d===0?'오늘이 시험이에요.':d===1?'내일이 시험이에요.':d!==null&&d<=14?'시험이 '+d+'일 남았어요.':gap>2?gap+'일 만이에요, 반가워요.':'오늘은 이것부터.';
 return {pose:task.pose,lead,say:task.say,go:'바로 시작',task};
}
/* 누르면 바로 시작 */
function start(w){
 if(w.scan){selectSubject(w.scan);document.querySelector('[data-tab="scaninput"]')?.click();return;}
 const t=w.task;if(!t)return;
 write({day:todayStr(),task:t});selectSubject(t.name);
 const back=()=>{if(currentSubject!==t.name)return;$id('app-shell').style.display='none';$id('subject-picker').style.display='block';renderSubjectList();window.scrollTo(0,0);};
 back.back='마치기';
 if(t.kind==='note'){kpRecall(data.notes.filter(n=>t.ids.includes(n.id)&&n.kp?.t!==todayStr()),back);return;}
 if(csOpenBlock(t.ids,t.block,({miss:'어제 틀린 ',weak:'자꾸 틀리는 ',due:'복습할 ',fresh:'새 '})[t.kind]+t.what,back)){csBlock.back='마치기';}
}
/* ── 그리기: 노아의 말이 그대로 단추인 노란 테이프 ── */
let body=null,host=null,watch=0;
const rest=()=>{clearInterval(watch);watch=0;host=null;body?.stop();body=null;};   // 첫 화면을 떠나면 움직임을 멈춰 배터리를 아낀다
function stand(el,pose){
 body??=noahBody();if(!body)return;
 host=el;const b=body,hello=pose==='base',at=n=>{b.pose(n);el.style.setProperty('--at',NOAH_POSE.indexOf(n));};at(hello?'hi':pose);
 const put=()=>{if(host!==el||body!==b)return;if(!b.ready){setTimeout(put,80);return;}el.append(b.el);el.classList.add('live');};put();
 if(hello)setTimeout(()=>{if(host===el)at('base');},2600);
 watch||=setInterval(()=>{if(!host?.getClientRects().length)rest();},1000);
}
function draw(){
 document.getElementById('nh')?.remove();const pick=$id('subject-picker');delete pick.dataset.nh;
 if(pick.dataset.empty!=='false'||pickerEditing||storageBlocked||loadFailed)return;
 const w=word();if(!w)return;
 const n=document.createElement('section'),name=w.task&&!w.rest&&Object.keys(allSubjects).length>1?w.task.name:'',foot=w.rest||w.scan?w.why:name;
 n.id='nh';n.setAttribute('aria-label','노아의 오늘 한마디');pick.dataset.nh='';
 n.innerHTML='<button type="button"'+(w.go?'':' disabled')+'><span>'+(w.lead?'<small>'+escapeHtml(w.lead)+'</small>':'')+'<b>'+escapeHtml(w.say.join(''))+'</b>'+(foot?'<em>'+escapeHtml(foot)+'</em>':'')+'</span><i class="noah-face" aria-hidden="true" style="--at:'+NOAH_POSE.indexOf(w.pose)+'"></i></button>';
 pick.querySelector('.picker-title').after(n);
 n.firstChild.onclick=()=>start(w);
 stand(n.querySelector('.noah-face'),w.pose);
}
/* ── 아이폰 앱의 홈 위젯 (v20261231-H) ──
   앱스토어용 앱(ios 폴더) 안에서 열렸을 때만 앞으로 7일 치를 앱에 넘긴다. 앱을 열지 않고 날이 바뀌어도 그날의 말과 할 일이 나온다. */
const WEEK=7,PLANS=4,whole=n=>n===currentSubject&&data?data:allSubjects[n]||{},list=x=>Array.isArray(x)?x:[],cut=(x,n)=>String(x??'').slice(0,n);
function plansOn(day){
 return Object.keys(allSubjects).flatMap(book=>{
  const v=whole(book).studyDiary?.['day:'+day]||{},events=list(v.events).filter(e=>e&&!e.routineSkip&&!e.routineId),tasks=list(v.tasks).filter(t=>t?.title),time=x=>/^\d\d:\d\d$/.test(x?.time||'')?x.time:'';
  return [...tasks.map(t=>({book,title:cut(String(t.title).split(' · ').filter((x,i)=>i||x!==book).join(' ')||book,40),time:time(events.find(e=>e.title===t.title)),done:!!t.done,todo:true})),
   ...events.filter(e=>e.title&&!tasks.some(t=>t.title===e.title)).map(e=>({book,title:cut(e.title,40),time:time(e),done:false,todo:false}))];
 }).sort((a,b)=>a.done-b.done||(a.time||'99').localeCompare(b.time||'99'));
}
function dayCard(i){
 const day=addDays(todayStr(),i),names=Object.keys(allSubjects),until=n=>{const x=whole(n).goal?.examDate;return /^\d{4}-\d{2}-\d{2}$/.test(x||'')&&x>=day?Math.round((Date.parse(x)-Date.parse(day))/864e5):null;};
 const exam=names.map(n=>({name:n,n:until(n)})).filter(x=>x.n!==null).sort((a,b)=>a.n-b.n)[0]||null,plans=plansOn(day),todo=plans.filter(p=>p.todo);
 const out={day,exam,plans:plans.slice(0,PLANS),done:todo.filter(p=>p.done).length,todo:todo.length,minutes:0};
 if(!i){
  const w=word();for(const n of names)for(const r of Object.values(whole(n).arkFocus||{}))if(r?.day===day)out.minutes+=Number(r.minutes)||0;out.minutes=Math.round(out.minutes);
  return {...out,lead:w.lead,say:w.say.join(''),book:!w.rest&&w.task&&names.length>1?w.task.name:'',pose:w.pose,go:!!w.go};
 }
 /* 내일부터는 그날까지 날짜가 되는 복습만 미리 센다 */
 const near=n=>{const d=until(n);return d!==null&&d<=14?d:99;},due=n=>list(whole(n).questions).filter(q=>q?.nextReviewDate&&q.nextReviewDate<=day),book=names.sort((a,b)=>near(a)-near(b)||(b===lastSubject)-(a===lastSubject)||a.localeCompare(b,'ko')).find(n=>due(n).length),qs=book?due(book).slice(0,MANY):[],d=book?until(book):null;
 return qs.length?{...out,lead:d===0?'오늘이 시험이에요.':d===1?'내일이 시험이에요.':d!==null&&d<=14?'시험이 '+d+'일 남았어요.':'오늘은 이것부터.',say:'복습할 '+noun(qs)+' '+qs.length+'개부터 봐요',book:names.length>1?book:'',pose:'base',go:true}
  :{...out,lead:'',say:'오늘은 복습이 없어요',book:'',pose:'star',go:false};
}
const week=()=>Object.keys(allSubjects).length?Array.from({length:WEEK},(_,i)=>dayCard(i)):[];
let sent='';
function phoneToday(){
 const post=window.webkit?.messageHandlers?.noahToday;if(!post||typeof dataReady==='undefined'||!dataReady||storageBlocked||loadFailed)return;
 try{const days=week(),s=JSON.stringify(days);if(s!==sent){post.postMessage({days});sent=s;}}catch(e){console.error('noah-today',e);}
}
if(window.webkit?.messageHandlers?.noahToday){document.addEventListener('visibilitychange',phoneToday);setInterval(()=>{if(!document.hidden)phoneToday();},20000);}
const show=()=>{try{draw();}catch(e){console.error('noah-word',e);}phoneToday();},seen=()=>!!$id('subject-picker').getClientRects().length;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&seen())show();});   // 날이 바뀌어 돌아와도 말이 맞게
window.NoahWord={draw:show,word,week,start:()=>{const w=word();if(w?.go)start(w);}};
if(seen())show();
})();
