/* 노아가 말을 걸어 주기 시안 (v20270102-A)
   네 순간에만 나온다: 처음 만날 때 · 하루에 한 번 앱을 처음 열 때 · 한 묶음에서 세 번 이어서 틀렸을 때(묶음마다 한 번) · 한 묶음을 다 끝냈을 때.
   말은 짧게, 큰 단추는 하나. AI 를 쓰지 않고 이 기기의 기록만 읽는다. 무엇을 공부할지는 노아의 오늘 한마디(NoahWord)가 고른 것을 그대로 쓴다. */
(()=>{
const WHO=window.NoahWho,DAY='noah-note-visit-day',MET='noah-note-visit-met',still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const get=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},set=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
let box=null,body=null,typing=0,wait=0,back=null;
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
 close();let at=0;back=document.activeElement;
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
 turn();const first=box.querySelector('.nv-say');first.tabIndex=-1;first.focus({preventScroll:true});
}
/* ── 1 처음 만날 때 ── */
const hello=()=>visit({lines:[
 {pose:'hi',say:['반가워요! 저는 '+WHO.name+'예요.\n오늘부터 같이 공부해요.'],go:'안녕, '+WHO.name+'!'},
 {pose:'write',say:['책을 한 장 찍어 주면\n제가 ',['단어와 문제'],'로 정리해 둘게요.'],go:'좋아요'},
 {pose:'think',say:['그리고 잊어버릴 때쯤\n',['다시 물어볼게요.'],' 그래야 오래 남아요.'],go:'알겠어요'},
 {pose:'star',say:['그럼 첫 공책부터\n만들어 볼까요?'],go:'공책 만들기'}],
 done(){set(MET,'1');$id('na-create')?.click();},skip:{text:'건너뛰기',run(){set(MET,'1');}}});
/* ── 2 하루에 한 번, 앱을 처음 열 때 ── */
function morning(){
 const w=window.NoahWord?.word();if(!w?.task||w.rest)return false;
 const h=new Date().getHours(),hi=h<5?'아직 안 잤어요?':h<11?'좋은 아침이에요!':h<18?'왔어요? 기다렸어요.':'오늘도 수고했어요.',d=subjectDday(w.task.name);
 const lead=/만이에요/.test(w.lead)?w.lead.replace(/, .*/,'')+'! 보고 싶었어요.':d!==null&&d<=14?(d?'시험이 '+d+'일 남았어요.':'드디어 오늘이 시험이에요.'):hi;
 visit({lines:[{pose:w.pose==='base'?'hi':w.pose,say:[lead+'\n',[w.say[0]],w.say[1].replace('봐요','같이 봐요')+'.'],go:'좋아요, 시작'}],done(){document.querySelector('#nh button')?.click();},skip:{text:'공책 고를래요'}});
 return true;
}
/* ── 3 세 번 이어서 틀렸을 때 ── */
function tough(ids){
 const qs=ids.map(id=>csIndex.get(id)).filter(Boolean),short=qs.every(q=>q.type==='memo'&&q.question.length<16);
 visit({half:true,lines:[{pose:'think',say:['괜찮아요, 어려운 게 몰렸네요.\n',...(short?[[qs.map(q=>q.question).join(', ')],'\n']:[]),'이 '+['','하나','둘','셋'][qs.length]+(qs.length===1?'는':'은')+' 내일 제가 다시 물어볼게요.'],go:'계속할게요'}],skip:{text:'오늘은 여기까지',run:csExit}});
}
/* ── 4 다 끝냈을 때 ── */
function finish(c,slips){
 const qs=c.batch.map(id=>csIndex.get(id)).filter(Boolean),n=qs.length,what=qs.every(q=>q.type==='memo')?'단어':qs.every(q=>q.type!=='memo')?'문제':'카드',miss=slips.size;
 visit({lines:[{pose:'star',say:[[what+' '+n+'개'],', 끝까지 다 했어요!\n',miss?'헷갈린 '+miss+'개는 내일 제가 다시 물어볼게요.':'하나도 안 틀렸어요. 정말 대단해요.'],go:'결과 보기'}]});
}
/* ── 앱에 잇기 ── */
let run=null;   // 지금 묶음: 이어서 틀린 것, 지금까지 틀린 것
const render=csRender;
csRender=function(){
 const c=CS;if(c&&run?.c!==c)run={c,graded:c.graded,miss:c.miss.length,row:[],slips:new Set(c.miss),told:false,over:c.phase==='done'};
 const r=run,step=c&&c.graded!==r.graded,bad=step&&c.miss.length>r.miss;
 if(step){if(bad){const id=c.miss.at(-1);r.row.push(id);r.slips.add(id);}else r.row=[];}
 render();if(!c||CS!==c)return;r.graded=c.graded;r.miss=c.miss.length;
 if(c.phase==='done'){if(!r.over){r.over=true;finish(c,r.slips);}return;}
 if(r.row.length>=3&&!r.told&&c.phase==='exam'&&c.todo.length){r.told=true;tough([...new Set(r.row.slice(-3))]);}
};
const list=renderSubjectList;
renderSubjectList=function(){
 list();
 try{
  const p=$id('subject-picker');if(box||p.style.display==='none'||storageBlocked||loadFailed||pickerEditing||document.querySelector('dialog[open]')||$id('nn-door')?.hidden===false)return;
  if(p.dataset.empty==='true'){if(!get(MET)&&!window.NoahInvited)hello();return;}
  if(get(DAY)!==todayStr()){set(DAY,todayStr());morning();}
 }catch(e){console.error('noah-visit',e);}
};
const css=document.createElement('style');css.textContent=`
#nv{--sky:#cfdcbd;--say:#fffefb;position:fixed;inset:0 0 var(--nv-bar,0px);z-index:250;display:flex;flex-direction:column;overflow:hidden;background:var(--sky);color:#23211e;font-family:var(--font-body);animation:nv-in .22s ease-out}
.nv-who{flex:1;min-height:0;position:relative;container-type:size;margin-top:calc(20px + env(safe-area-inset-top,0px))}
.nv-who>*{--w:calc(min(96cqw,100cqh/(1 - var(--sink)),460px)*var(--zoom));position:absolute;left:50%;bottom:calc(var(--w)*var(--sink)*-1);width:var(--w)!important;height:var(--w)!important;margin:0 0 0 calc(var(--w)/-2)!important;object-fit:contain;animation:nv-up .5s cubic-bezier(.2,1.25,.4,1) backwards}
.nv-who.hop img{animation:nv-hop .42s cubic-bezier(.3,1.4,.5,1)}
.nv-desk{position:relative;z-index:1;width:100%;max-width:520px;margin:0 auto;padding:0 20px calc(10px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
.nv-say{position:relative;min-height:112px;padding:20px 20px 18px;border-radius:6px;background:var(--say);box-sizing:border-box;box-shadow:0 2px 10px #3a342429;animation:nv-pop .3s .12s cubic-bezier(.2,1.1,.4,1) backwards}
.nv-name{position:absolute;left:14px;bottom:100%;padding:7px 16px 5px;border-radius:9px 9px 0 0;background:#3f5a3c;color:#fffefb;font-size:16px;font-weight:700;line-height:1.3}
.nv-line{margin:0;font-size:18px;font-weight:600;line-height:1.6;word-break:keep-all;overflow-wrap:anywhere}
.nv-line i{font-style:normal;opacity:0}.nv-line i.on{opacity:1}.nv-line .w{white-space:nowrap}
.nv-line mark{padding:0 2px;margin:0 -2px;color:inherit;background:linear-gradient(transparent 56%,#ffdf85 56% 94%,transparent 94%) 0/0 100% no-repeat;transition:background-size .45s .1s;-webkit-box-decoration-break:clone;box-decoration-break:clone}.nv-line mark.on{background-size:100% 100%}
.nv-read{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}
#nv .nv-go{--c:#ffdf85!important;display:flex;width:100%;margin-top:14px;color:#23211e!important;cursor:pointer}
.nv-skip{display:block;min-height:44px;margin:4px auto 0;padding:0 16px;border:0;background:none;color:#44503c;font:500 16px/1.2 var(--font-body);cursor:pointer}.nv-skip[hidden]{display:block;visibility:hidden}
#nv .nv-say{outline:0}#nv button:focus-visible{outline:2.5px solid #23211e;outline-offset:3px}
/* 공부하던 화면 위에 반만 */
#nv.half{background:#23211e80;justify-content:flex-end}#nv.half .nv-who{z-index:0;flex:0 1 min(66vw,36vh);margin-bottom:-52px}#nv.half .nv-who>*{--w:calc(100cqh/(1 - var(--sink))*.94)}#nv.half .nv-desk{position:static;z-index:auto;max-width:none;background:var(--sky)}#nv.half .nv-desk>*{max-width:480px;margin-inline:auto}
#nv.half .nv-say{box-shadow:none;z-index:1}#nv.half .nv-name{bottom:auto;top:0;left:20px;transform:translateY(-100%)}#nv.half .nv-desk{padding-top:52px}
#nv.bye{opacity:0;transition:opacity .2s;pointer-events:none}
html:is([data-theme=dark],[data-tone=black]) #nv{--sky:#36422f;--say:#25241f}html:is([data-theme=dark],[data-tone=black]) .nv-say{color:#f3efe4}html:is([data-theme=dark],[data-tone=black]) .nv-skip{color:#dbe3cf}html:is([data-theme=dark],[data-tone=black]) .nv-name{background:#8fa881;color:#1f2a1b}
html:is([data-theme=dark],[data-tone=black]) .nv-line mark{background-image:linear-gradient(transparent 56%,#d8bc6c66 56% 94%,transparent 94%)}
@keyframes nv-in{from{opacity:0}}@keyframes nv-up{from{transform:translateY(60%)}}@keyframes nv-pop{from{opacity:0;transform:translateY(14px)}}@keyframes nv-hop{40%{transform:translateY(-5%) scale(1.02,1.03)}}
@media(max-height:600px){.nv-say{min-height:96px;padding:16px 18px 14px}.nv-line{font-size:16px}}
@media(prefers-reduced-motion:reduce){#nv,#nv *{animation:none!important;transition:none!important}}
`;document.head.append(css);
window.NoahVisit={visit,hello,morning,tough,finish,close,again(){for(const k of [DAY,MET])try{localStorage.removeItem(k);}catch(_){}run=null;}};
})();
