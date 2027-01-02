/* 노아가 말을 걸어 주기 (v20270102-A)
   네 순간에만 나온다: 처음 만날 때 · 하루에 한 번 앱을 처음 열 때 · 한 묶음에서 세 번 이어서 틀렸을 때(묶음마다 한 번) · 한 묶음을 다 끝냈을 때.
   말은 짧게, 큰 단추는 하나. AI 를 쓰지 않고 이 기기의 기록만 읽는다. 무엇을 공부할지는 노아의 오늘 한마디(NoahWord)가 고른 것을 그대로 쓴다. */
(()=>{
/* 캐릭터 한 벌. 그림을 바꿀 때는 여기만 고친다.
   art 가 null 이면 지금 앱의 노아(noah-face.webp, 눈과 팔이 움직임)를 쓴다. 새 그림은 바탕이 투명한 정사각 그림을 자세마다 한 장씩 두고
   art:{hi:'who-hi.webp',write:'who-write.webp',think:'who-think.webp',star:'who-star.webp'} 처럼 적는다. 없는 자세는 hi 로 대신한다.
   sink 는 그림 아래쪽이 말풍선 뒤로 들어가는 비율, zoom 은 크기. */
const WHO={name:'노아',art:null,zoom:1.14,sink:{hi:.12,write:.05,think:.1,star:.03}};
const DAY='noah-note-visit-day',MET='noah-note-visit-met',OFF='noah-note-visit',still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const get=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},set=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
let box=null,first=false,body=null,typing=0,wait=0,back=null;
/* ── 그림 ── */
function pose(name){
 const at=box.querySelector('.nv-who');at.style.setProperty('--sink',WHO.sink[name]??.08);at.style.setProperty('--zoom',WHO.zoom||1);
 if(WHO.art){const src=WHO.art[name]||WHO.art.hi;let i=at.querySelector('img');if(!i){i=new Image();i.alt='';at.append(i);}if(i.getAttribute('src')!==src)i.src=src;at.classList.remove('hop');void at.offsetWidth;at.classList.add('hop');return;}
 let f=at.querySelector('.noah-face');if(!f){f=document.createElement('i');f.className='noah-face';at.append(f);}
 f.style.setProperty('--at',NOAH_POSE.indexOf(name));body??=noahBody();if(!body)return;
 const b=body;b.pose(name);clearTimeout(wait);
 const put=()=>{if(body!==b||!f.isConnected)return;if(!b.ready){wait=setTimeout(put,80);return;}if(!f.contains(b.el))f.append(b.el);f.classList.add('live');};put();
}
/* ── 말: 자리는 미리 잡아 두고 글자만 차례로 보인다 ── */
function say(parts){
 const p=box.querySelector('.nv-line'),text=parts.map(x=>typeof x==='string'?x:x[0]).join('');
 box.querySelector('.nv-read').textContent=text;p.replaceChildren();
 for(const x of parts){const mark=typeof x!=='string',home=mark?document.createElement('mark'):p;if(mark)p.append(home);
  for(const word of (mark?x[0]:x).split(/(\s+)/)){if(!word.trim()){home.append(word.includes('\n')?document.createElement('br'):' ');continue;}const w=document.createElement('span');w.className='w';for(const c of word){const s=document.createElement('i');s.textContent=c;w.append(s);}home.append(w);}}
 const all=[...p.querySelectorAll('i')];let n=0;clearInterval(typing);
 const end=()=>{clearInterval(typing);all.forEach(s=>s.classList.add('on'));p.querySelectorAll('mark').forEach(m=>m.classList.add('on'));if(body)body.talk=false;};
 box.querySelector('.nv-say').onclick=end;if(still)return end();
 if(body)body.talk=true;
 typing=setInterval(()=>{const s=all[n++];if(!s)return end();s.classList.add('on');s.closest('mark')?.classList.add('on');},34);
}
function close(){
 if(!box)return;clearInterval(typing);clearTimeout(wait);body?.stop();body=null;const old=box;box=null;
 for(const e of old.held)e.removeAttribute('inert');old.classList.add('bye');setTimeout(()=>old.remove(),still?0:200);back?.isConnected&&back.focus({preventScroll:true});back=null;
}
/* lines: [{pose, say:[글 또는 [형광펜 글]], go}] · done: 마지막 단추 · skip: {text, run} · half: 공부하던 화면 위에 반만 올라온다 */
function visit({lines,done,skip,half}){
 if(get(OFF)==='off')return;close();first=false;let at=0;back=document.activeElement;
 box=document.createElement('section');box.id='nv';if(half)box.className='half';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',WHO.name+'의 말');
 box.innerHTML='<div class="nv-who" aria-hidden="true"></div><div class="nv-desk"><div class="nv-say"><b class="nv-name"></b><p class="nv-read" role="status"></p><p class="nv-line" aria-hidden="true"></p></div><button type="button" class="s-go nv-go"></button><button type="button" class="nv-skip"></button></div>';
 box.querySelector('.nv-name').textContent=WHO.name;
 box.held=['subject-picker','app-shell','course','cover-screen'].map($id).filter(e=>e&&!e.hasAttribute('inert'));box.held.forEach(e=>e.setAttribute('inert',''));
 document.body.append(box);
 const go=box.querySelector('.nv-go'),no=box.querySelector('.nv-skip');
 if(skip){no.textContent=skip.text;no.onclick=()=>{close();skip.run?.();};}else no.hidden=true;
 const turn=()=>{const l=lines[at];go.textContent=l.go;pose(l.pose);say(l.say);};
 go.onclick=()=>{if(++at<lines.length)return turn();close();done?.();};
 box.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();(skip?no:go).click();}if(e.key==='Tab'){const b=[go,no].filter(x=>!x.hidden),i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();}};
 turn();const words=box.querySelector('.nv-say');words.tabIndex=-1;words.focus({preventScroll:true});
}
/* ── 1 처음 만날 때 ── */
const hello=()=>{visit({lines:[
 {pose:'hi',say:['반가워요! 저는 '+WHO.name+'예요.\n오늘부터 같이 공부해요.'],go:'안녕, '+WHO.name+'!'},
 {pose:'write',say:['책을 한 장 찍어 주면\n제가 ',['단어와 문제'],'로 정리해 둘게요.'],go:'좋아요'},
 {pose:'think',say:['그리고 잊어버릴 때쯤\n',['다시 물어볼게요.'],' 그래야 오래 남아요.'],go:'알겠어요'},
 {pose:'star',say:['그럼 첫 공책부터\n만들어 볼까요?'],go:'공책 만들기'}],
 done(){set(MET,'1');$id('na-create')?.click();},skip:{text:'건너뛰기',run(){set(MET,'1');}}});first=true;};
/* ── 2 하루에 한 번, 앱을 처음 열 때 ── */
function morning(){
 const w=window.NoahWord?.word();if(!w?.task||w.rest)return false;
 const h=new Date().getHours(),hi=h<5?'아직 안 잤어요?':h<11?'좋은 아침이에요!':h<18?'왔어요? 기다렸어요.':'오늘도 수고했어요.',d=subjectDday(w.task.name);
 const lead=/만이에요/.test(w.lead)?w.lead.replace(/, .*/,'')+'! 보고 싶었어요.':d!==null&&d<=14?(d?'시험이 '+d+'일 남았어요.':'드디어 오늘이 시험이에요.'):hi;
 visit({lines:[{pose:w.pose==='base'?'hi':w.pose,say:[lead+'\n',[w.say[0]],w.say[1].replace('봐요','같이 봐요')+'.'],go:'좋아요, 시작'}],done(){document.querySelector('#nh button')?.click();},skip:{text:'공책 고를래요'}});
 return true;
}
/* ── 3 세 번 이어서 틀렸을 때 ── */
const when=qs=>qs.every(q=>q.nextReviewDate===addDays(CS.date,1))?'내일':'곧';   // 틀린 것을 다시 보는 날은 설정에서 바꿀 수 있다
function tough(ids){
 const qs=ids.map(id=>csIndex.get(id)).filter(Boolean),short=qs.every(q=>q.type==='memo'&&q.question.length<16);
 visit({half:true,lines:[{pose:'think',say:['괜찮아요, 어려운 게 몰렸네요.\n',...(short?[[qs.map(q=>q.question).join(', ')],'\n']:[]),'이 '+['','하나','둘','셋'][qs.length]+(qs.length===1?'는':'은')+' '+when(qs)+' 제가 다시 물어볼게요.'],go:'계속할게요'}],skip:{text:'오늘은 여기까지',run:csExit}});
}
/* ── 4 다 끝냈을 때 ── */
function finish(c){
 const qs=c.batch.map(id=>csIndex.get(id)).filter(Boolean),n=qs.length,what=qs.every(q=>q.type==='memo')?'단어':qs.every(q=>q.type!=='memo')?'문제':'카드',miss=qs.filter(q=>q.lastWrong===c.date);
 visit({lines:[{pose:'star',say:[[what+' '+n+'개'],', 끝까지 다 했어요!\n',miss.length?'헷갈린 '+miss.length+'개는 '+when(miss)+' 제가 다시 물어볼게요.':'하나도 안 틀렸어요. 정말 대단해요.'],go:'결과 보기'}]});
}
/* ── 앱에 잇기 ── */
let run=null;   // 지금 묶음에서 이어서 틀린 것
const render=csRender;
csRender=function(){
 const c=CS;if(c&&run?.c!==c)run={c,graded:c.graded,miss:c.miss.length,row:[],told:false,over:c.phase==='done'};
 const r=run,step=c&&c.graded!==r.graded,bad=step&&c.miss.length>r.miss;
 if(step){if(bad)r.row.push(c.miss.at(-1));else r.row=[];}
 render();if(!c||CS!==c)return;r.graded=c.graded;r.miss=c.miss.length;
 if(c.phase==='done'){if(!r.over){r.over=true;finish(c);}return;}
 if(r.row.length>=3&&!r.told&&c.phase==='exam'&&c.todo.length){r.told=true;tough([...new Set(r.row.slice(-3))]);}
};
const list=renderSubjectList,door=$id('nn-door');
function greet(){
 try{
  const p=$id('subject-picker');if(first&&p.dataset.empty!=='true')close();   // 인사하는 사이에 공책을 불러왔다
  if(box||!p.getClientRects().length||p.hasAttribute('inert')||storageBlocked||loadFailed||pickerEditing||document.querySelector('dialog[open]')||door?.hidden===false)return;
  if(p.dataset.empty==='true'){if(!get(MET)){set(DAY,todayStr());hello();}return;}
  if(get(DAY)!==todayStr()){set(DAY,todayStr());morning();}
 }catch(e){console.error('noah-visit',e);}
}
renderSubjectList=function(){list();greet();};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)greet();});   // 켜 둔 채 다음 날 돌아왔을 때
if(door)new MutationObserver(greet).observe(door,{attributes:true,attributeFilter:['hidden']});   // 홈 화면에 넣는 안내를 닫은 뒤에 인사한다
window.NoahVisit={close};
if($id('subject-picker').dataset.empty)greet();
})();
