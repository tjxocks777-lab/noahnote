/* 노아의 오늘 한마디 시안 (v20261231-A)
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
 try{const s=allSubjects[name];currentSubject=name;data={...emptySubjectData(),...s,questions:s.questions||[],notes:s.notes||[],settings:{wrongDays:1,correctDays:3,dailyLimit:15,masteredLimit:5,...s.settings}};reviewCats=new Set();return fn(data);}
 finally{data=d;currentSubject=c;reviewCats=cats;}
}
const noun=qs=>qs.every(q=>q.type==='memo')?(qs.every(q=>/^[A-Za-z][A-Za-z' -]*$/.test(q.question.trim()))?'단어':'암기 카드'):qs.every(q=>q.type!=='memo')?'문제':'카드';
const num=n=>n.toLocaleString('ko-KR');
function options(name){
 return peek(name,s=>{
  const t=todayStr(),y=addDays(t,-1),out=[],bank=new Map(courseUniqueBank(s.questions).map(q=>[q.id,q])),plan=csPlan(),get=ids=>ids.map(id=>bank.get(id)).filter(Boolean);
  const add=(kind,qs,say,pose,max=MANY)=>{if(!qs.length)return;const pick=qs.slice(0,max);out.push({name,kind,pose,what:noun(pick),n:pick.length,ids:pick.map(q=>q.id),all:qs.length,say:say(noun(pick),pick.length),block:pick.every(q=>q.type!=='memo')?'quiz':'memo'});};
  const old=get(plan.old),missed=old.filter(q=>NoahReviewPriority.evidence(q,t).wrong===y),left=old.filter(q=>!missed.includes(q));
  add('miss',missed,(w,n)=>['어제 틀린 '+w+' '+n+'개','부터 봐요'],'think');
  const weak=get(plan.focus||[]).filter(q=>left.includes(q)&&/반복 오답|최근 오답|이전 오답/.test(plan.reasons.get(q.id)));
  if(weak.length>2)add('weak',weak,(w,n)=>['자꾸 틀리는 '+w+' '+n+'개','부터 봐요'],'think',8);
  add('due',left,(w,n)=>['복습할 '+w+' '+n+'개','부터 봐요'],'base');
  const cards=s.notes.filter(n=>kpParse(n.content)&&(!n.kp?.d||n.kp.d<=t)&&n.kp?.t!==t);
  if(cards.length){const pick=kpQueue(cards,t,CARDS);out.push({name,kind:'note',pose:'base',what:'요점',n:pick.length,ids:pick.map(n=>n.id),all:cards.length,say:['요점 '+pick.length+'장','을 떠올려 봐요']});}
  add('fresh',get(plan.fresh),(w,n)=>['새 '+w+' '+n+'개','를 만나 봐요'],'base');
  return out;
 });
}
const dday=name=>subjectDday(name);
function books(){
 const names=Object.keys(allSubjects),near=n=>{const d=dday(n);return d!==null&&d<=14?d:99;},due=Object.fromEntries(names.map(n=>[n,subjectSummary(n).due]));
 return names.sort((a,b)=>near(a)-near(b)||(b===lastSubject)-(a===lastSubject)||due[b]-due[a]||a.localeCompare(b,'ko'));
}
const doneIn=w=>peek(w.name,s=>{const t=todayStr();return w.kind==='note'?w.ids.filter(id=>{const n=s.notes.find(x=>x.id===id);return !n||n.kp?.t===t;}):w.ids.filter(id=>{const q=s.questions.find(x=>x.id===id);return !q||courseLast(q,t)===t;});}).length;
/* 노아가 하는 말 하나: {pose, lead(앞말), say:[형광펜, 뒷말], why(까닭), go(단추), task} */
function word(){
 const order=books(),kept=read();if(!order.length)return null;
 if(kept?.task&&Object.hasOwn(allSubjects,kept.task.name)&&!kept.over){
  const w=kept.task,left=w.n-doneIn(w);
  if(left>0)return {pose:'write',lead:'아까 하던 게 남아 있어요.',say:[w.what+' '+left+(w.kind==='note'?'장':'개'),(w.kind==='note'?'을':'를')+' 마저 봐요'],why:'',go:'이어서 하기',task:w};
  kept.over=true;write(kept);
 }
 let task=null;const all=order.map(options);
 for(const list of all)if(task=list.find(x=>x.kind!=='fresh'))break;
 if(!task)for(const list of all)if(task=list[0])break;
 const past=kept?.over&&kept.task;
 if(past)return {pose:'star',lead:'',say:[past.what+' '+past.n+(past.kind==='note'?'장':'개'),', 다 봤어요!'],why:task?'더 하고 싶으면 '+(task.name===past.name?'':task.name+' ')+task.say[0]+(task.kind==='note'?'이':'가')+' 있어요.':'오늘 할 건 여기까지예요. 내일 또 봐요.',go:task?'이어서 하기':'',task,rest:true};
 if(!task){
  const t=todayStr(),studied=order.some(n=>subjectSummary(n).last===t),next=order.map(n=>subjectSummary(n).next).filter(Boolean).sort()[0],empty=order.every(n=>!allSubjects[n].questions?.length&&!allSubjects[n].notes?.length);
  if(empty)return {pose:'hi',lead:'반가워요, 노아예요.',say:['공부할 책','을 한 장 찍어 주세요'],why:'단어와 문제로 정리해 둘게요.',go:'사진으로 시작',scan:order[0]};
  return {pose:'star',lead:'',say:[studied?'오늘 할 건 다 했어요':'오늘은 복습이 없어요',''],why:next?'다음 복습은 '+whenText(next)+'이에요.':'푹 쉬고 내일 또 봐요.',go:'',rest:true};
 }
 const d=dday(task.name),last=subjectSummary(task.name).last,gap=last?Math.round((Date.parse(todayStr())-Date.parse(last))/864e5):0;
 const lead=d===0?'오늘이 시험이에요.':d===1?'내일이 시험이에요.':d!==null&&d<=14?'시험이 '+d+'일 남았어요.':gap>2?gap+'일 만이에요, 반가워요.':'오늘은 이것부터.';
 const more=task.all>task.n;
 const why=task.kind==='due'&&more?num(task.all)+'개 중에서 가장 급한 것만 골랐어요.':task.kind==='miss'?'하루 지난 지금 다시 보면 오래 남아요.':task.kind==='weak'?'여러 번 틀린 것만 모았어요.':task.kind==='note'?'이름만 보고 떠올린 뒤 확인해요.':task.kind==='fresh'?'밀린 복습이 없어서 새것을 골랐어요.':'오늘 볼 복습은 이게 다예요.';
 return {pose:task.pose,lead,say:task.say,why,go:'바로 시작',task};
}
/* 누르면 바로 시작 */
function start(w){
 if(w.scan){selectSubject(w.scan);document.querySelector('[data-tab="scaninput"]')?.click();return;}
 const t=w.task;if(!t)return;
 met=true;door.close();write({day:todayStr(),task:t});selectSubject(t.name);
 const back=()=>{if(currentSubject!==t.name)return;met=doneIn(t)<t.n;$id('app-shell').style.display='none';$id('subject-picker').style.display='block';renderSubjectList();window.scrollTo(0,0);};
 back.back='마치기';
 if(t.kind==='note'){kpRecall(data.notes.filter(n=>t.ids.includes(n.id)&&n.kp?.t!==todayStr()),back);return;}
 if(csOpenBlock(t.ids,t.block,({miss:'어제 틀린 ',weak:'자꾸 틀리는 ',due:'복습할 ',fresh:'새 '})[t.kind]+t.what,back)){csBlock.back='마치기';}
}
/* ── 그리기 ── */
let body,host=null;
const live=()=>{if(body===undefined)body=typeof noahBody==='function'?noahBody():null;return body;};
function stand(el,pose){
 host=el;el.style.setProperty('--at',NOAH_POSE.indexOf(pose));const b=live();if(!b)return;
 const wave=pose==='base';b.pose(wave?'hi':pose);if(wave)el.style.setProperty('--at',1);
 const put=()=>{if(host!==el||!el.isConnected)return;if(!b.ready){if(body===b)setTimeout(put,80);return;}el.append(b.el);el.classList.add('live');};put();
 if(wave)setTimeout(()=>{if(host!==el)return;b.pose('base');el.style.setProperty('--at',0);},2600);
}
const face=pose=>'<i class="noah-face" aria-hidden="true" style="--at:'+NOAH_POSE.indexOf(pose)+'"></i>';
const line=w=>(w.lead?'<small>'+escapeHtml(w.lead)+'</small>':'')+'<b><mark>'+escapeHtml(w.say[0])+'</mark>'+escapeHtml(w.say[1])+'</b>';
const book=w=>w.task&&Object.keys(allSubjects).length>1?w.task.name:'';
const door={el:null,close(){this.el?.remove();this.el=null;$id('subject-picker').removeAttribute('inert');}};
const shape=()=>+(localStorage.getItem('nh-shape')||1);
let met=false;
function draw(){
 document.getElementById('nh')?.remove();door.close();const pick=$id('subject-picker');delete pick.dataset.nh;
 if(pick.dataset.empty==='true'||pickerEditing||storageBlocked||loadFailed)return;
 const w=word();if(!w)return;const k=shape(),n=document.createElement('section');n.id='nh';n.setAttribute('aria-label','노아의 오늘 한마디');
 pick.dataset.nh=k;const title=pick.querySelector('.picker-title');
 if(k===1){
  n.className='nh-shelf';
  n.innerHTML='<div class="nh-top">'+face(w.pose)+'<div class="nh-say">'+line(w)+'<p>'+escapeHtml([w.rest?'':book(w),w.why].filter(Boolean).join(' · '))+'</p></div></div>'+(w.go?'<button type="button" class="s-go nh-go">'+w.go+'</button>':'');
  title.before(n);
 }else if(k===2){
  if(met)return;   // 닫을 때까지는 책장을 다시 그려도 그대로 있다
  n.className='nh-door';n.setAttribute('role','dialog');n.setAttribute('aria-modal','true');
  n.innerHTML='<div class="nh-sky">'+face(w.pose)+'</div><div class="nh-sheet"><div class="nh-say" tabindex="-1">'+line(w)+(w.why?'<p>'+escapeHtml(w.why)+'</p>':'')+(book(w)&&!w.rest?'<p>'+escapeHtml(book(w))+' 공책</p>':'')+'</div><div class="nh-foot"><button type="button" class="s-more nh-skip">공책 고르기</button>'+(w.go?'<button type="button" class="s-go nh-go">'+w.go+'</button>':'')+'</div></div>';
  document.body.append(n);door.el=n;pick.setAttribute('inert','');n.querySelector('.nh-say').focus({preventScroll:true});
  n.querySelector('.nh-skip').onclick=()=>{met=true;door.close();pick.querySelector('.subject-row')?.focus({preventScroll:true});};
 }else{
  n.className='nh-tape';
  n.innerHTML='<button type="button" class="nh-go"'+(w.go?'':' disabled')+'><span class="nh-say">'+line(w)+(book(w)&&!w.rest?'<em>'+escapeHtml(book(w))+'</em>':w.rest?'<em>'+escapeHtml(w.why)+'</em>':'')+'</span>'+face(w.pose)+'</button>';
  title.after(n);
 }
 const go=n.querySelector('.nh-go');if(go)go.onclick=()=>start(w);
 stand(n.querySelector('.noah-face'),w.pose);
}
const css=document.createElement('style');css.textContent=`
#nh mark{padding:0 2px;margin:0 -2px;background:linear-gradient(transparent 58%,var(--s-yel) 58%,var(--s-yel) 94%,transparent 94%);color:inherit}
html:is([data-theme=dark],[data-tone=black]) #nh mark{background:linear-gradient(transparent 58%,#d8bc6c66 58%,#d8bc6c66 94%,transparent 94%)}
.nh-say small{display:block;color:var(--ink-soft);font-size:16px;font-weight:500;line-height:1.5;word-break:keep-all}
.nh-say b{display:block;font-size:22px;font-weight:700;line-height:1.4;word-break:keep-all;text-wrap:balance}
.nh-say p{margin:6px 0 0;color:var(--ink-soft);font-size:14px;line-height:1.5;word-break:keep-all;text-wrap:balance}
#nh .nh-go{cursor:pointer;-webkit-tap-highlight-color:transparent}
/* 1 선반 위의 노아 */
.nh-shelf{margin:0 0 36px}
.nh-top{display:flex;align-items:flex-end;gap:12px;padding-bottom:11px;background:var(--sh-wood) bottom/100% 11px no-repeat;box-shadow:0 14px 8px -8px #0002}
.nh-top .noah-face{width:132px;height:132px;margin:0 0 -4px -8px}
.nh-top .nh-say{flex:1;min-width:0;align-self:center;padding:0 0 12px}
.nh-shelf .nh-go{display:flex;width:100%;min-height:58px;margin-top:22px;font-size:18px;font-weight:700}
#subject-picker[data-nh="1"] .picker-title{font-size:18px}
#subject-picker[data-nh="1"] #subject-list{padding-top:14px!important}
#subject-picker[data-nh="1"] #subject-list .sh-go{color:var(--s-ink)}#subject-picker:is([data-nh='1'],[data-nh='3']) #subject-list .sh-go:before{background:var(--s-dab)}
/* 2 문 앞의 노아 */
.nh-door{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:#f6cfc0;color:#23211e}
.nh-sky{flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:center;padding:calc(28px + env(safe-area-inset-top,0px)) 0 0}
.nh-sky .noah-face{width:clamp(120px,100dvh - 420px,min(82vw,44vh));height:auto;aspect-ratio:1;margin-bottom:6px}
.nh-sheet{padding:30px 24px calc(24px + env(safe-area-inset-bottom,0px));border-radius:26px 26px 0 0;background:var(--s-paper);color:var(--s-ink)}
.nh-door .nh-skip{--c:var(--s-dab)!important}
.nh-door .nh-say{outline:0}.nh-door .nh-say :is(small,p){color:var(--s-soft)}.nh-door .nh-say small{font-size:18px}.nh-door .nh-say b{font-size:28px}.nh-door .nh-say p{font-size:16px}.nh-door .nh-say p+p{margin-top:2px}
.nh-foot{display:flex;gap:12px;margin-top:34px}.nh-foot button{flex:1;align-self:stretch;height:auto!important;margin:0!important;min-height:58px!important;font-size:18px!important;font-weight:700}
@media(min-width:620px){.nh-sheet>*{max-width:480px;margin-inline:auto}}
/* 3 테이프 위의 노아: 말이 곧 단추 */
.nh-tape{margin:20px 0 6px}
.nh-tape .nh-go{position:relative;isolation:isolate;display:flex;align-items:center;width:100%;min-height:112px;padding:14px 124px 14px 20px;border:0;background:none;color:#23211e;font:inherit;text-align:left}
.nh-tape .nh-go:before{content:'';position:absolute;z-index:-1;inset:0;background:var(--s-yel);clip-path:var(--s-shape);transition:transform .12s}
.nh-tape .nh-go:active:before{transform:scale(.98,.94)}
.nh-tape .nh-go:disabled:before{background:var(--s-dab)}.nh-tape .nh-go:disabled{cursor:default;color:var(--s-ink);opacity:1}
.nh-tape .nh-say small{color:#5c5230;font-size:14px}.nh-tape .nh-say b{font-size:22px}#nh.nh-tape mark{background:none!important}
.nh-tape em{display:block;margin-top:2px;color:#5c5230;font-size:14px;font-style:normal;line-height:1.5;word-break:keep-all}
.nh-tape .noah-face{position:absolute;right:4px;bottom:3px;width:128px;height:128px}
#subject-picker[data-nh="3"] #subject-list .sh-go{color:var(--s-ink)}#subject-picker:is([data-nh='1'],[data-nh='3']) #subject-list .sh-go:before{background:var(--s-dab)}
#nh .nh-go:focus-visible{outline:2.5px solid var(--ink);outline-offset:3px}
@media(max-width:350px){.nh-top .noah-face{width:104px;height:104px}.nh-say b,.nh-tape .nh-say b{font-size:18px}}
`;document.head.append(css);
const base=renderSubjectList;
renderSubjectList=function(){base();try{draw();}catch(e){console.error('noah-word',e);}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$id('subject-picker').style.display!=='none'&&!$id('subject-picker').hidden)try{draw();}catch(_){}});
window.NoahWord={word,options,shape(n){localStorage.setItem('nh-shape',n);met=false;draw();},again(){met=false;localStorage.removeItem(KEY);}};
})();
