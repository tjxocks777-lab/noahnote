/* ---------- 노아와 이어 듣기 (v20261231-F) ----------
   복습할 것을 노아가 이어서 읽어 준다. 낱말, 떠올릴 틈, 뜻, 예문, 해석 순서.
   아이폰은 화면이 꺼진 동안 다음 소리를 새로 틀지 못하는 일이 있어서(WebKit 261554) 조각 소리를 하나의 긴 mp3 로 이어 붙여 한 번만 튼다.
   어느 때에 무엇을 읽는지는 프레임 수로 안다. 듣기는 복습 기록과 간격을 바꾸지 않는다. */
const LISTEN_MAX=60,LISTEN_KEEP=700,LISTEN_SPEEDS=[1.2,1.4,1.6,1];
/* ── 순수 함수: 읽을 글과 소리 이어 붙이기 ── */
function listenText(t){return String(t||'').replace(/\*\*/g,'').replace(/[~〜～]/g,'무엇').replace(/\s*[;；/]\s*/g,', ').replace(/[()[\]{}<>"“”*_#→]/g,' ').replace(/\s+/g,' ').replace(/\s+([,.?!])/g,'$1').trim().slice(0,200);}
function listenLang(t){return /[가-힣]/.test(t)?'ko':'en';}
function listenCard(q){
  const rows=wlParts(q).rows,ex=rows.find(r=>r.ex&&listenLang(r.ex)==='en'),word=listenText(q.question),lang=listenLang(word),clip=t=>({text:t,lang:listenLang(t)});
  const memo=lang==='ko'?rows.find(r=>r.memo&&r.memo.length<=80):null;
  return {q,word:clip(word),mean:clip(listenText(q.answer)),ex:ex?clip(listenText(ex.ex)):memo?clip(listenText(memo.memo)):null,exRaw:ex?.ex||memo?.memo||'',ko:ex?.ko?clip(listenText(ex.ko)):null,koRaw:ex?.ko||''};
}
/* 한 낱말을 읽는 순서. gap 은 읽고 난 뒤 쉬는 초 */
function listenSteps(c,full){
  const s=[{part:'word',clip:c.word,gap:0},{part:'think',gap:1.2},{part:'mean',clip:c.mean,gap:.35}];
  if(full&&c.ex){s.push({part:'ex',clip:c.ex,gap:c.ko?.3:0});if(c.ko)s.push({part:'ko',clip:c.ko,gap:0});}
  else s.push({part:'again',clip:c.word,gap:0});
  s.push({part:'rest',gap:.6});return s;
}
const LISTEN_FRAME=1152/44100;
/* ElevenLabs 의 mp3(44.1kHz, 64kbps, 한 채널)를 프레임으로 나눈다. 길이를 잘못 알리는 머리표(ID3, Info)는 뺀다 */
function listenFrames(u8){
  let i=0;const out=[];
  if(u8[0]===73&&u8[1]===68&&u8[2]===51)i=10+((u8[6]&127)<<21|(u8[7]&127)<<14|(u8[8]&127)<<7|u8[9]&127);
  while(i+4<=u8.length){
    if(u8[i]!==255||(u8[i+1]&0xfe)!==0xfa||(u8[i+2]&0xfc)!==0x50){i++;continue;}   // MPEG1 Layer3, 64kbps, 44.1kHz
    const n=208+(u8[i+2]>>1&1);if(i+n>u8.length)break;
    const f=u8.subarray(i,i+n),tag=out.length?'':String.fromCharCode(...f.subarray(4,40));if(!/Xing|Info/.test(tag))out.push(f);i+=n;
  }
  return out;
}
/* 소리 없는 프레임. 채움 바이트를 규칙대로 섞어야 폰이 계산하는 재생 위치가 밀리지 않는다 */
function listenQuiet(sec,st){
  const out=[];for(let k=Math.round(sec/LISTEN_FRAME);k>0;k--){st.pad=(st.pad||0)+43200;let p=0;if(st.pad>=44100){st.pad-=44100;p=1;}const f=new Uint8Array(208+p);f.set([255,251,0x50|p<<1,0xc4]);out.push(f);}
  return out;
}
/* → {blob, marks:[{t,i,part}], total}. 소리가 하나도 없는 낱말은 건너뛴다 */
function listenJoin(cards,full,sounds){
  const bits=[],marks=[],st={},starts=[];let n=0;const add=fs=>{for(const f of fs)bits.push(f);n+=fs.length;};
  add(listenQuiet(.1,st));
  cards.forEach((c,i)=>{
    if(!sounds.get(c.word.lang+'|'+c.word.text)||!sounds.get(c.mean.lang+'|'+c.mean.text))return;
    starts[i]=n*LISTEN_FRAME;
    for(const s of listenSteps(c,full)){
      if(s.clip){const f=sounds.get(s.clip.lang+'|'+s.clip.text);if(!f)continue;marks.push({t:n*LISTEN_FRAME,i,part:s.part});add(f);if(s.gap){marks.push({t:n*LISTEN_FRAME,i,part:s.part+'-'});add(listenQuiet(s.gap,st));}}
      else{marks.push({t:n*LISTEN_FRAME,i,part:s.part});add(listenQuiet(s.gap,st));}
    }
  });
  return {blob:new Blob(bits,{type:'audio/mpeg'}),marks,starts,total:n*LISTEN_FRAME};
}
/* ── 소리 받기: 만들어 둔 것은 한 번에 받고, 없는 것은 서버가 조금씩 만든다 ── */
const listenSounds=new Map();
async function listenPack(left,peek=false){   // → 아직 소리가 없는 것. stop 이면 오늘은 더 만들 수 없다
  const r=await fetch('/api/noah-listen',{method:'POST',headers:{...scanHeaders(),'Content-Type':'application/json'},body:JSON.stringify({items:left.map(x=>x[1]),peek})});
  if(!r.ok){const e=await r.json().catch(()=>null);throw Object.assign(Error('listen '+r.status),{say:e?.message||''});}
  const u=new Uint8Array(await r.arrayBuffer()),v=new DataView(u.buffer),next=[];let at=0;
  for(const x of left){const n=v.getUint32(at,true);at+=4;const f=n?listenFrames(u.subarray(at,at+n)):[];at+=n;if(f.length)listenSounds.set(x[0],f);else next.push(x);}
  next.stop=r.headers.get('x-noah-stop')==='limit';return next;
}
async function listenLoad(cards,full,step,live){
  if(listenWarming)await listenWarming;
  if(listenSounds.size>LISTEN_KEEP)listenSounds.clear();
  const need=new Map();for(const c of cards)for(const s of listenSteps(c,full))if(s.clip&&s.clip.text){const k=s.clip.lang+'|'+s.clip.text;if(!listenSounds.has(k))need.set(k,s.clip);}
  let left=[...need],stuck=0;
  while(left.length&&live()){
    const next=await listenPack(left);
    stuck=next.length===left.length?stuck+1:0;left=next;step?.(need.size-left.length,need.size);
    if(next.stop)return 'limit';if(stuck>3)break;if(left.length)await new Promise(ok=>setTimeout(ok,stuck?2500:200));
  }
}
/* 복습 첫 화면이 뜨면 이미 만들어 둔 소리만 미리 받아, 누르면 바로 시작한다. 새로 만들지는 않는다 */
let listenWarming=null;const listenAsked=new Set();   // 한 번 물어본 것은 다시 묻지 않는다
function listenWarm(list){
  const clips=new Map();for(const q of list){const c=listenCard(q);for(const s of listenSteps(c,listenMemo.full!==false))if(s.clip?.text){const k=s.clip.lang+'|'+s.clip.text;if(!listenSounds.has(k)&&!listenAsked.has(k))clips.set(k,s.clip);}}
  if(!clips.size||listenWarming||!listenMemo.used||navigator.onLine===false||navigator.connection?.saveData)return;   // 이어 듣기를 써 본 사람만
  for(const k of clips.keys())listenAsked.add(k);
  listenWarming=listenPack([...clips],true).catch(()=>{}).finally(()=>{listenWarming=null;});
}
/* ── 무엇을 들을지 ── */
function listenLists(){
  const all=data.questions.filter(flOk),t=todayStr(),parts=[...new Set(all.map(q=>q.part||'기타'))],out=[];
  const due=all.filter(q=>q.nextReviewDate<=t),star=all.filter(q=>q.favorite);
  if(due.length)out.push({key:'due',name:'오늘 복습할 것',list:due});
  if(star.length)out.push({key:'star',name:'별표한 것',list:star});
  for(const p of parts)out.push({key:'p:'+p,name:p,list:all.filter(q=>(q.part||'기타')===p)});
  return out.map(x=>({...x,list:x.list.slice(0,LISTEN_MAX)}));
}
const listenMemo=(()=>{let v={};try{v=JSON.parse(localStorage.getItem('noah-listen')||'{}')||{};}catch(_){}return v;})();
const listenKeep=()=>{try{localStorage.setItem('noah-listen',JSON.stringify(listenMemo));}catch(_){}};
const LI={prev:'<path d="M19 6v12l-9-6zM6 6v12"/>',next:'<path d="M5 6v12l9-6zM18 6v12"/>',play:'<path d="M8 5v14l11-7z"/>',pause:'<path d="M8 5v14M16 5v14"/>'};
const listenIcon=(k,fill)=>'<svg viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?4:2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+LI[k]+'</svg>';
/* ── 화면 ── */
function listenOpen(){
  if(document.getElementById('listen-room'))return;
  if(navigator.onLine===false&&!listenSounds.size){showToast('인터넷에 연결되면 노아가 읽어 줘요');return;}
  const lists=listenLists();if(!lists.length){showToast('암기에 단어를 넣으면 노아가 읽어 줘요');return;}
  kpFonts();sayVoice.stop();
  globalThis.noahListenOn=true;   // 듣는 동안에는 공부 소리가 잠금화면을 바꾸지 않는다
  const owner=data,book=currentSubject,d=document.createElement('dialog');d.id='listen-room';d.className='kp say-room';d.setAttribute('aria-label','노아와 이어 듣기');d.style.setProperty('--f0',KP_FILES[0]);document.body.append(d);
  let pick=lists[0],cards=[],track=null,url='',turn=0,at=-1,part='',ended=false,wish=true,missed=0,short='';
  const full=()=>listenMemo.full!==false,speed=()=>LISTEN_SPEEDS.includes(listenMemo.rate)?listenMemo.rate:LISTEN_SPEEDS[0],$=s=>d.querySelector(s);
  const snd=new Audio();snd.setAttribute('playsinline','');snd.preload='auto';
  /* 누른 순간에 한 번 틀어 두어야 소리를 다 받은 뒤 저절로 시작된다 */
  snd.src='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';snd.play().catch(()=>{});
  d.innerHTML='<div class="kp-page"><div class="kp-bar"><label class="ls-pick"><select aria-label="무엇을 들을까요">'+lists.map((l,i)=>'<option value="'+i+'">'+escapeHtml(l.name)+'</option>').join('')+'</select></label><button type="button" class="kp-x" data-ls-x aria-label="닫기">×</button></div>'
    +'<h2 class="talk-h" tabindex="-1">노아와 이어 듣기</h2><i class="noah-face big" role="img" aria-label="노아"></i>'
    +'<div class="kp-sheet talk"><div class="ls-card"></div><div class="kp-foot"><div class="ls-line"><i></i></div><p class="ls-count"><span></span><span></span></p>'
    +'<div class="ls-go"><button type="button" class="ls-side" data-ls="prev" aria-label="앞 단어">'+listenIcon('prev',1)+'</button><button type="button" class="say-mic" data-ls="play"></button><button type="button" class="ls-side" data-ls="next" aria-label="다음 단어">'+listenIcon('next',1)+'</button></div>'
    +'<div class="ls-set"><button type="button" class="kp-btn" data-ls="full"></button><button type="button" class="kp-btn" data-ls="speed"></button></div></div></div></div>';
  const R={d,mic:null},A=noahActor(R);
  const on=()=>!!track&&!snd.paused&&!snd.ended,live=()=>d.isConnected;
  const min=s=>{const m=Math.round(s/60);return m<1?'1분 안 남음':m+'분 남음';};
  const markAt=t=>{const m=track.marks;let lo=0,hi=m.length-1;while(lo<hi){const k=lo+hi+1>>1;if(m[k].t<=t+.02)lo=k;else hi=k-1;}return m[lo];};
  function buttons(){
    const go=on(),b=$('[data-ls=play]');b.innerHTML=listenIcon(go?'pause':'play',!go);b.setAttribute('aria-label',go?'멈추기':'듣기');b.disabled=!track;
    for(const k of ['prev','next'])$('[data-ls='+k+']').disabled=!track;
    const f=$('[data-ls=full]');f.textContent='예문까지 듣기';f.setAttribute('aria-pressed',String(full()));
    $('[data-ls=speed]').textContent='속도 '+speed()+'배';
    if(navigator.mediaSession)navigator.mediaSession.playbackState=!track?'none':go?'playing':'paused';
  }
  function show(){   // 지금 읽는 낱말과 칸
    const c=cards[at],box=$('.ls-card');if(!c)return;
    const ex=full()&&c.ex;
    box.innerHTML='<p class="ls-word">'+escapeHtml(c.q.question)+'</p><p class="ls-mean">'+escapeHtml(c.q.answer)+'</p>'+'<p class="ls-hint" aria-hidden="true">뜻을 떠올려 보세요</p>'+(ex?'<p class="ls-ex">'+wlMark(c.exRaw,c.q.question)+'</p>'+(c.koRaw?'<p class="ls-ko">'+escapeHtml(c.koRaw)+'</p>':''):'');
  }
  function tick(){
    if(!track||ended)return;
    const t=snd.currentTime,m=markAt(t),fresh=m.i!==at;
    if(fresh){at=m.i;show();recentMark([cards[at].q]);listenMemo.at={book,key:pick.key,day:todayStr(),id:cards[at].q.id};listenKeep();cover();}
    if(fresh||m.part!==part){part=m.part;const base=part.replace('-','');d.dataset.part=base;}
    const talk=on()&&!/-$|think|rest/.test(part);A.speaking=talk;A.mood=part==='think'&&on()?'think':talk?'talk':A.mood==='talk'||A.mood==='think'?'base':A.mood;
    $('.ls-line i').style.width=Math.min(100,t/track.total*100)+'%';
    const [a,b]=d.querySelectorAll('.ls-count span'),heard=track.starts.filter(x=>x!==undefined);a.textContent=heard.indexOf(track.starts[at])+1+' / '+heard.length;b.textContent=min((track.total-t)/speed());
  }
  /* 잠금화면: 지금 낱말과 뜻, 앞뒤 단추 */
  function cover(){
    const S=navigator.mediaSession;if(!S||!cards[at])return;
    try{S.metadata=new MediaMetadata({title:cards[at].q.question+' · '+cards[at].q.answer,artist:'노아와 이어 듣기',album:pick.name,artwork:[{src:new URL('noah-listen.png',location.href).href,sizes:'384x384',type:'image/png'}]});}catch(_){}
    place();
  }
  function place(){try{navigator.mediaSession?.setPositionState?.({duration:track.total,position:Math.min(snd.currentTime,track.total),playbackRate:speed()});}catch(_){}}
  const act=(k,f)=>{try{navigator.mediaSession?.setActionHandler(k,f);}catch(_){}};
  const play=()=>{wish=true;if(!track)return;if(ended){again();return;}snd.playbackRate=speed();snd.play().catch(()=>buttons());},pause=()=>{wish=false;snd.pause();};
  function hop(by){   // 앞으로: 낱말이 시작된 지 3초가 지났으면 그 낱말을 처음부터
    if(!track)return;const live=track.starts.map((t,i)=>[t,i]).filter(x=>x[0]!==undefined),k=live.findIndex(x=>x[1]===at);
    let n=by<0&&snd.currentTime-live[k][0]>3?k:k+by;if(n<0)n=0;if(n>=live.length){snd.currentTime=Math.max(0,track.total-.05);return;}
    ended=false;d.classList.remove('done');snd.currentTime=live[n][0]+.001;tick();place();
  }
  function say(title,more,button=''){$('.ls-card').innerHTML='<p class="ls-say">'+title+'</p>'+(more?'<p class="ls-ko">'+more+'</p>':'')+button;}
  function fin(){
    ended=true;A.speaking=false;A.mood='star';d.classList.add('done');delete listenMemo.at;listenKeep();
    say(track.starts.filter(x=>x!==undefined).length+'개를 끝까지 들었어요',missed?(short?escapeHtml(short)+' ':'')+'소리가 없는 '+missed+'개는 건너뛰었어요.':'','<div class="ls-end"><button type="button" class="kp-btn" data-ls="again">처음부터 다시</button><button type="button" class="kp-btn main" data-ls="flash">플래시로 확인</button></div>');
    $('.ls-line i').style.width='100%';d.querySelectorAll('.ls-count span').forEach(x=>x.textContent='');buttons();
  }
  function again(){ended=false;d.classList.remove('done');at=-1;A.mood='base';snd.currentTime=0;wish=true;snd.playbackRate=speed();snd.play().catch(()=>{});tick();buttons();}
  /* 고른 것의 소리를 받아 하나로 잇는다. keepId 가 있으면 그 낱말부터 */
  async function load(keepId){
    const mine=++turn;snd.pause();track=null;ended=false;d.classList.remove('done');at=-1;part='';d.dataset.part='';buttons();
    cards=pick.list.map(listenCard).filter(c=>c.word.text&&c.mean.text);
    say('노아가 책을 펴고 있어요','');A.mood='write';d.querySelectorAll('.ls-count span').forEach(s=>s.textContent='');$('.ls-line i').style.width='0';
    let why='';try{if(await listenLoad(cards,full(),(n,all)=>{if(mine===turn&&n<all)say('노아가 읽을 준비를 하고 있어요',Math.round(n/all*100)+'%');},()=>mine===turn&&live())==='limit')why='오늘 노아가 새로 읽을 수 있는 만큼 다 읽었어요. 내일 다시 눌러 주세요.';}catch(e){why=e.say||'';}
    if(mine!==turn||!live())return;
    const t=listenJoin(cards,full(),listenSounds),ok=t.starts.filter(x=>x!==undefined).length;missed=cards.length-ok;
    short=why;if(ok){listenMemo.used=1;listenKeep();}
    if(!ok){A.mood='base';say('노아의 목소리를 받지 못했어요',escapeHtml(why||'인터넷을 확인하고 다시 눌러 주세요.'),'<div class="ls-end"><button type="button" class="kp-btn main" data-ls="retry">다시 받기</button></div>');return;}
    if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(t.blob);snd.src=url;
    const from=keepId?cards.findIndex(c=>c.q.id===keepId):-1,start=t.starts[from]||0;
    const seek=()=>{if(mine!==turn)return;track=t;if(start)snd.currentTime=start+.001;snd.playbackRate=speed();at=-1;A.mood='base';tick();if(wish)snd.play().catch(()=>{wish=false;buttons();});buttons();};
    if(snd.readyState>=1)seek();else snd.addEventListener('loadedmetadata',seek,{once:true});snd.load();
  }
  const last=listenMemo.at,resume=()=>listenMemo.at&&listenMemo.at.book===book&&listenMemo.at.key===pick.key&&listenMemo.at.day===todayStr()?listenMemo.at.id:null;
  if(last&&last.book===book&&last.day===todayStr()){const l=lists.findIndex(x=>x.key===last.key);if(l>0){pick=lists[l];$('select').value=l;}}
  snd.addEventListener('timeupdate',tick);
  for(const e of ['play','pause','playing'])snd.addEventListener(e,()=>{if(track&&!ended){buttons();tick();place();}});
  snd.addEventListener('ended',()=>{if(track&&!ended)fin();});
  const beat=setInterval(()=>{if(on())tick();},120);
  act('play',play);act('pause',pause);act('nexttrack',()=>hop(1));act('previoustrack',()=>hop(-1));act('seekto',e=>{if(track&&e.seekTime!=null){snd.currentTime=e.seekTime;tick();place();}});
  $('select').onchange=e=>{pick=lists[+e.target.value];wish=true;load(null);};
  d.onclick=e=>{
    if(e.target.closest('[data-ls-x]')){d.close();return;}
    const k=e.target.closest('[data-ls]')?.dataset.ls;if(!k)return;
    if(k==='play'){on()?pause():play();}
    else if(k==='prev')hop(-1);else if(k==='next')hop(1);
    else if(k==='again')again();
    else if(k==='retry'){wish=true;snd.play().catch(()=>{});load(null);}
    else if(k==='speed'){listenMemo.rate=LISTEN_SPEEDS[(LISTEN_SPEEDS.indexOf(speed())+1)%LISTEN_SPEEDS.length];listenKeep();snd.playbackRate=speed();buttons();if(track&&!ended){tick();place();}}
    else if(k==='full'){const id=cards[at]?.q.id,was=on();listenMemo.full=!full();listenKeep();wish=was||ended;if(was)snd.play().catch(()=>{});load(ended?null:id);}
    else if(k==='flash'){const l=cards.map(c=>c.q);d.close();flOpen(l,'');}
  };
  d.onclose=()=>{turn++;track=null;clearInterval(beat);A.stop();snd.pause();snd.removeAttribute('src');snd.load();if(url)URL.revokeObjectURL(url);
    for(const k of ['nexttrack','previoustrack','seekto','play','pause'])act(k,null);if(navigator.mediaSession){navigator.mediaSession.metadata=null;navigator.mediaSession.playbackState='none';}
    globalThis.noahListenOn=false;dispatchEvent(new Event('noah-listen-end'));
    d.remove();if(data===owner)renderReviewHome();};
  d.showModal();$('h2').focus({preventScroll:true});buttons();load(resume());
}
/* 복습 첫 화면의 '골라서 공부하기' 맨 위에 한 줄. renderReviewHome 이 그릴 때마다 부른다 */
function listenStrip(){
  const grid=document.querySelector('#s-ways>div');if(!grid)return;
  let b=document.getElementById('ls-start');
  if(!b){b=document.createElement('button');b.type='button';b.id='ls-start';b.innerHTML='<i class="noah-face" style="--at:1" aria-hidden="true"></i><span><b>노아와 이어 듣기</b><small></small></span>'+SAY_EAR;b.onclick=listenOpen;grid.before(b);}
  const l=currentSubject?listenLists()[0]:null;b.hidden=!l;if(!l)return;
  b.querySelector('small').textContent=l.name+' '+l.list.length+'개를 읽어 줘요';
  if(document.getElementById('panel-review').classList.contains('active'))listenWarm(l.list);
}
if(typeof dataReady!=='undefined'&&dataReady)listenStrip();
