/* 친구와 같이 공부하기 (v20261231-B): 일지의 네 번째 색인 '같이'. 서로 오늘 공부한 시간을 보고 응원 도장을 찍는다.
   보내는 것은 별명, 날마다 공부한 분, 지금 공부 중인지뿐이다. 공책 내용, 할 일 이름, 사진은 보내지 않는다.
   종이는 noah-paper.js 가 깔고 여기서는 그 안을 채운다. 로그인하면 모임 열쇠가 내 아이디를 따라 다른 기기로도 간다. */
window.NoahFriends=(()=>{'use strict';
const KEY='noah-note-mates',$=(s,r=document)=>r.querySelector(s),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const STAMPS=['잘하고 있어','조금만 더','오늘 고생했어','나도 할게'],PENS=['#f8dd90','#b2ccf1','#f4c0d3','#ccbef0','#a9dce0','#fbcfaa'];
const CODE=/^[2-9A-HJKMNP-Z]{8}$/,span=n=>(n=Math.floor(n))>=60?(n/60|0)+'시간'+(n%60?' '+n%60+'분':''):n+'분';
const N=['','','둘이','셋이','넷이','다섯이','여섯이','일곱이','여덟이','아홉이','열이','열하나가','열둘이'];
const svg=(p,w=22)=>'<svg viewBox="0 0 24 24" width="'+w+'" height="'+w+'" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>',BACK='<path d="m14 6-6 6 6 6"/>',DOTS='<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>';
let st=(()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'null');return x&&CODE.test(x.code)&&/^[a-f0-9]{64}$/.test(x.key)?x:null;}catch(_){return null;}})();
let open='',stuck='',sig='',at=0,busy=false,off=false,skew=0;
const DEV=(()=>{let d='';try{d=localStorage.getItem(KEY+'-dev')||'';if(!/^[a-f0-9]{8}$/.test(d))localStorage.setItem(KEY+'-dev',d=newKey().slice(0,8));}catch(_){d=newKey().slice(0,8);}return d;})();
const put=()=>{try{st?localStorage.setItem(KEY,JSON.stringify(st)):localStorage.removeItem(KEY);}catch(_){}};
const ok=()=>typeof syncHostOk==='function'&&syncHostOk();
/* ── 내 시간 ── 모든 공책의 기록을 더한다. 재고 있는 타이머는 시작한 때와 끝날 때만 보낸다 */
function mineNow(){
 const t=todayStr(),from=addDays(t,-7),days={},all=typeof allSubjects==='object'&&allSubjects?{...allSubjects}:{};if(typeof currentSubject!=='undefined'&&currentSubject&&typeof data!=='undefined'&&data)all[currentSubject]=data;
 for(const s of Object.values(all))for(const r of Object.values(s?.arkFocus||{}))if(r?.day>=from&&r.day<=t&&r.minutes>0)days[r.day]=(days[r.day]||0)+r.minutes;
 for(const d in days)days[d]=Math.min(1440,Math.round(days[d]));
 const k=window.Ark?.timer?.get?.(),out={day:t,days,dev:DEV};if(!k)return out;
 if(k.running){out.on=k.startedAt-(k.elapsed||0);out.until=k.open?out.on+Math.ceil((Date.now()-out.on+36e5)/36e5)*36e5:out.on+k.duration;}
 else if(k.elapsed>0){const e=k.spans?.at(-1)?.[1]||Date.now();out.on=e-k.elapsed;out.until=e;}
 return out;
}
/* ── 서버 ── */
async function call(op,body){
 const r=await fetch('/api/friends?op='+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({day:todayStr(),...body}),cache:'no-store'});
 const b=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(b.error||'net'),{status:r.status});return b;
}
const SAY={gone:'이 모임을 찾을 수 없어요. 코드를 다시 확인해 주세요.',closed:'지금은 초대가 닫혀 있어요. 모임을 만든 친구에게 다시 불러 달라고 해 주세요.',full:'열두 명이 모두 차 있어요.',nick:'별명은 한 글자부터 여덟 글자까지예요.'};
const say=e=>SAY[e.message]||'지금은 연결되지 않아요. 잠시 뒤 다시 해 주세요.';
const took=b=>{if(!st)return;skew=b.now-Date.now();const old=st.board;st.board=b;at=Date.now();off=false;put();
 const news=b.got.filter(g=>g.at>(st.seen||0)&&!(old?.got||[]).some(x=>x.from===g.from&&x.at===g.at));
 if(news.length&&old&&!$('#pg.mates')&&!document.hidden){const w=b.members.find(m=>m.id===news.at(-1).from);if(w&&typeof showToast==='function')showToast(w.nick+' 님이 응원 도장을 찍어 줬어요');}
 draw();};
const ended=()=>{const o=st;st=null;put();void drop(o);sig='';draw();if(typeof showToast==='function')showToast('이제 이 모임에 들어 있지 않아요');};
async function beat(){
 if(!st||busy||!ok()||navigator.onLine===false)return;busy=true;const m=mineNow(),was=st;
 try{const b=await call('beat',{code:st.code,key:st.key,...m});if(st===was){sig=JSON.stringify(m);took(b);}}
 catch(e){if(st===was){if(e.message==='gone')ended();else{at=Date.now();off=true;draw();}}}finally{busy=false;}
}
/* ── 내 아이디와 함께 (v20261231-B) ── 아이디 상자에 '코드:열쇠'로 담는다. 로그인한 기기가 모두 한 사람 자리를 같이 쓴다.
   이 기기에 모임이 있고 상자가 비었으면 담고, 이 기기에 없고 상자에 있으면 가져온다. 양쪽이 다르면 이 기기 것을 그대로 둔다 */
const box=o=>o?o.code+':'+o.key:'';
let followed=false,following=null;
function follow(again){
 if(again)followed=false;if(followed||!ok()||!window.NoahId?.mates)return following;followed=true;
 return following=(async()=>{try{
  const mine=st,v=await NoahId.mates(m=>m||box(mine));if(v===null)return;
  if(mine){if(v===box(mine)&&st===mine){st.kept=true;put();}return;}
  if(!v||st)return;const [code,key]=v.split(':');
  try{const b=await call('beat',{code,key,...mineNow()});if(!st){st={code,key,seen:Date.now(),kept:true,board:b};put();at=Date.now();skew=b.now-at;draw();}}
  catch(e){if(e.message==='gone')await drop({code,key});else followed=false;}
 }catch(_){followed=false;}})();
}
/* 나간 모임은 상자에서도 뺀다. 그 사이 다른 모임으로 바뀌었으면 건드리지 않는다 */
const drop=async o=>{try{if(o)await window.NoahId?.mates?.(m=>m===box(o)?'':m);}catch(_){}};
/* 로그아웃: 아이디에 담긴 모임은 이 기기에서만 치운다. 다시 로그인하면 돌아온다 */
const forget=()=>{followed=false;if(st?.kept){st=null;put();sig='';draw();}};
/* 아이디 지우기: 서버의 모임에서 먼저 나간다. 연결이 안 되면 멈추고 알린다 */
async function quit(v){
 const l=new Set([v,box(st)].filter(Boolean));for(const x of l){const [code,key]=x.split(':');try{await call('leave',{code,key});}catch(e){if(e.message!=='gone')throw Error(say(e));}}
 st=null;put();sig='';draw();
}
/* 내 시간이 달라지면 바로, '같이'를 보고 있으면 20초마다, 아니면 5분마다 맞춘다. 화면을 안 보고 있으면 쉰다 */
function tick(){
 if(st&&!st.kept)void follow();
 if(!st||document.hidden||typeof dataReady!=='undefined'&&!dataReady)return;live();const gap=Date.now()-at;
 if(gap>(off?3e4:JSON.stringify(mineNow())!==sig?4e3:$('#pg.mates')?2e4:3e5))void beat();
}
setInterval(tick,5e3);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-at>4e3)void beat();});
/* ── '같이' 종이 ── */
const now=()=>Date.now()+skew,isOn=m=>m.until>now(),sum=(m,k)=>m[k]+(m.on?Math.max(0,Math.min(now(),m.until)-m.on)/6e4:0);
const stamp=(k,cls='')=>'<i class="mstp k'+k+' '+cls+'" role="img" aria-label="'+STAMPS[k]+' 도장"><b>'+STAMPS[k].replace(' ','<br>')+'</b></i>';
const who=id=>st.board.members.find(m=>m.id===id)?.nick||'';
const btn=(a,t,cls='',x='')=>'<button type="button" class="'+cls+'" data-mate="'+a+'" '+x+'>'+t+'</button>';
function row(m,i,top){
 const b=st.board,me=m.id===b.me,t=sum(m,'today'),on=isOn(m),sent=b.sent[m.id],has=Number.isInteger(sent);
 return '<article class="mb'+(on?' on':'')+'" data-m="'+m.id+'" style="--pen:'+PENS[i%PENS.length]+'"><div class="l1"><b>'+E(m.nick)+'</b>'+(me?'<small>나</small>':'')+(on?'<small class="live">공부 중</small>':'')+'<span class="tt">'+(t>=1?span(t):'')+'</span></div>'+
 '<div class="mbar"><i style="width:'+Math.min(100,t/top*100).toFixed(1)+'%"></i></div><div class="l2"><span class="wk">이번 주 '+span(sum(m,'week'))+'</span>'+(me?'':btn('pick',has?stamp(sent,stuck===m.id?'hit':''):'<span class="slot">응원</span>','stp','data-id="'+m.id+'" aria-expanded="'+(open===m.id)+'" aria-label="'+E(m.nick)+' 님에게 응원 도장 '+(has?'바꾸기':'찍기')+'"'))+'</div>'+
 (me&&b.got.length?'<div class="got">'+b.got.map(g=>'<span>'+stamp(g.kind)+'<small>'+E(who(g.from))+'</small></span>').join('')+'</div>':'')+
 (open===m.id?'<div class="four" role="group" aria-label="도장 고르기">'+STAMPS.map((s,k)=>btn('cheer',stamp(k),'','data-id="'+m.id+'" data-k="'+k+'" aria-label="'+s+'"')).join('')+'</div>':'')+'</article>';
}
function page(){
 if(!st)return '<header class="mh"><h2>같이</h2></header><div class="mate-0"><p class="big">친구와 서로<br>공부한 시간을 봐요</p><p>오늘 얼마나 공부했는지 보고<br>응원 도장을 찍어 줄 수 있어요.</p><p class="sm">친구에게는 별명과 공부한 시간만 보여요.<br>무엇을 공부했는지는 보이지 않아요.</p>'+btn('start','친구 부르기','go')+btn('code','받은 코드 넣기','ln')+'</div>';
 const b=st.board,l=b.members,t=l.reduce((n,m)=>n+sum(m,'today'),0),top=Math.max(240,...l.map(m=>sum(m,'today')*1.08)),me=l.findIndex(m=>m.id===b.me),order=[l[me],...l.filter((_,i)=>i!==me)];
 return '<header class="mh"><h2>같이</h2><p class="all">'+(l.length>1&&t>=1?'오늘 '+N[l.length]+' '+span(t):'')+'</p>'+btn('manage',svg(DOTS),'more','aria-label="모임 고치기"')+'</header>'+
 '<section class="mates-l">'+order.map(m=>row(m,l.indexOf(m),top)).join('')+'</section>'+
 (l.length<2?'<p class="alone">아직 혼자예요. 친구가 들어오면 여기에 함께 보여요.</p>':'')+(!b.full&&(b.host||!b.closed)?btn('invite','친구 부르기',l.length<2?'go':'ln'):'')+
 (off?'<p class="offl">지금은 연결되지 않아 '+new Date(st.board.now-skew).toTimeString().slice(0,5)+'에 본 것을 보여 드려요.</p>':'');
}
/* 오늘 받은 도장은 일간에도 한 줄로 남는다 */
const strip=()=>st?.board?.got?.length?'<section class="mate-got" data-mates role="button" tabindex="0" aria-label="받은 응원 도장 보기"><span class="pr">받은 응원</span><div>'+st.board.got.map(g=>'<span>'+stamp(g.kind)+'<small>'+E(who(g.from))+'</small></span>').join('')+'</div></section>':'';
const fresh=()=>!!st?.board?.got?.some(g=>g.at>(st.seen||0));
function draw(){const n=$('#pg.mates .in');if(n){const h=page();if(n.dataset.h!==h){n.innerHTML=h;n.dataset.h=h;}seen();}else $('#pg [data-mates].on,#pg nav [data-mates]')?.classList.toggle('new',fresh());stuck='';}
function live(){if($('#pg.mates')&&st)draw();}
const seen=()=>{if(st&&fresh()){st.seen=Math.max(...st.board.got.map(g=>g.at));put();}};
const shown=()=>{void follow();const n=$('#pg.mates .in');if(n)n.dataset.h=page();seen();if(st&&Date.now()-at>4e3)void beat();};
/* ── 화면 전체로 여는 것들: 별명 정하기, 초대, 들어가기, 모임 고치기 ── */
function sheet(html,wire){
 let d=$('#dp-mates');if(!d){d=document.createElement('dialog');d.id='dp-mates';d.addEventListener('close',()=>d.remove());document.body.append(d);}
 d.innerHTML='<div class="pg"><button type="button" class="bk" data-x aria-label="닫기">'+svg(BACK,24)+'</button>'+html+'</div>';{const h=$('h2',d);h.tabIndex=-1;h.setAttribute('autofocus','');if(!d.open)d.showModal();else h.focus();}d.scrollTop=0;
 $('[data-x]',d).onclick=()=>d.close();const msg=t=>{const m=$('.msg',d);if(m)m.textContent=t;};wire?.(d,msg);return d;
}
const shut=()=>$('#dp-mates')?.close();
const nickIn=v=>'<label>별명<input name="nick" maxlength="8" autocomplete="off" enterkeyhint="done" placeholder="친구가 알아볼 이름" value="'+E(v||'')+'"></label>';
const back=()=>{const h=$('#study-diary');if(h&&h.getClientRects().length)document.dispatchEvent(new Event('pg-mates'));else{const t=document.querySelector('#na-tabs [data-na-tab=journal]');if(t?.getClientRects().length&&!$('#cover-screen')?.getClientRects().length){t.click();setTimeout(()=>document.dispatchEvent(new Event('pg-mates')),500);}else showToast('들어왔어요. 공책을 펼치고 일지의 ‘같이’에서 볼 수 있어요');}};
const enter=(b,key)=>{st={code:b.code,key,seen:0,board:b};put();sig='';open='';back();draw();void beat();void follow(true);};
function newKey(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
/* 누르는 동안 버튼을 잠그고, 안 되면 까닭을 그 자리에 적는다 */
const run=(d,msg,fn)=>{d.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=$('.main',d);if(b.disabled)return;b.disabled=true;msg('');try{await fn(new FormData(e.target));}catch(x){msg(say(x));}finally{b.disabled=false;}};};
function start(){
 sheet('<h2>어떤 이름으로 보일까요?</h2><p>친구에게는 이 별명과 공부한 시간만 보여요.</p><form>'+nickIn()+'<p class="msg" role="status"></p><button class="main">초대 링크 만들기</button></form>',(d,msg)=>run(d,msg,async f=>{
  const nick=String(f.get('nick')).trim();if(!nick)return msg(SAY.nick);const key=newKey();enter(await call('create',{key,nick}),key);invite();}));
}
const link=()=>location.origin+'/#mate='+st.code;
async function invite(){
 if(st.board.closed&&st.board.host){try{took(await call('open',{code:st.code,key:st.key}));}catch(e){return showToast(say(e));}}
 const c=st.code,share='노아노트에서 같이 공부해요. 서로 공부한 시간을 보고 응원할 수 있어요.';
 sheet('<h2>친구를 불러요</h2><p>링크를 받은 친구가 별명만 적으면 바로 들어와요. 열두 명까지 함께할 수 있어요.</p><div class="tk"><small>초대 코드</small><b>'+c.slice(0,4)+' '+c.slice(4)+'</b></div><button type="button" class="main" data-s>링크 보내기</button><button type="button" class="ln" data-c>링크 복사</button><p class="msg" role="status"></p><p class="tip">홈 화면에 넣은 앱을 쓰는 친구는 일지의 ‘같이’에서 이 코드를 넣어도 돼요.</p>',(d,msg)=>{
  const copy=async()=>{try{await navigator.clipboard.writeText(link());msg('링크를 복사했어요. 친구에게 붙여 넣어 주세요.');}catch(_){msg(link());}};
  $('[data-c]',d).onclick=copy;$('[data-s]',d).onclick=async()=>{if(!navigator.share)return copy();try{await navigator.share({title:'노아노트',text:share,url:link()});}catch(e){if(e.name!=='AbortError')void copy();}};
 });
}
function code(){
 sheet('<h2>받은 코드를 넣어 주세요</h2><form><label>초대 코드<input name="code" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="여덟 글자"></label><p class="msg" role="status"></p><button class="main">다음</button></form>',(d,msg)=>run(d,msg,async f=>{
  const c=String(f.get('code')).toUpperCase().replace(/[^0-9A-Z]/g,'');if(!CODE.test(c))return msg('여덟 글자를 모두 넣어 주세요. 헷갈리는 0, 1, I, L, O는 쓰지 않아요.');await join(c);}));
}
async function join(c){
 if(st?.code===c){shut();back();return;}
 const p=await call('peek',{code:c});if(p.closed||p.full)throw Error(p.closed?'closed':'full');
 const l=p.names,t=l.length>3?l.slice(0,3).join(', ')+' 님 외 '+(l.length-3)+'명':l.join(', ')+' 님';
 sheet('<h2>같이 공부할까요?</h2><p class="names">'+E(t)+'이 기다려요.</p><p>친구에게는 내 별명과 공부한 시간만 보여요. 무엇을 공부했는지는 보이지 않아요.</p>'+(st?'<p class="warn">모임은 하나만 들어갈 수 있어요. 들어가면 지금 모임에서는 나가게 돼요.</p>':'')+'<form>'+nickIn(st?st.board.members.find(m=>m.id===st.board.me)?.nick:'')+'<p class="msg" role="status"></p><button class="main">들어가기</button></form>',(d,msg)=>run(d,msg,async f=>{
  const nick=String(f.get('nick')).trim();if(!nick)return msg(SAY.nick);const key=newKey(),b=await call('join',{code:c,key,nick}),old=st;
  if(old){void call('leave',{code:old.code,key:old.key}).catch(()=>{});await drop(old);}enter(b,key);shut();}));
}
function manage(){
 const b=st.board,me=b.members.find(m=>m.id===b.me),rest=b.members.filter(m=>m!==me),auth={code:st.code,key:st.key};
 sheet('<h2>모임</h2><form>'+nickIn(me.nick)+'<p class="msg" role="status"></p><button class="main">별명 바꾸기</button></form>'+(b.host&&rest.length?'<h3>함께하는 친구</h3><ul>'+rest.map(m=>'<li><span>'+E(m.nick)+'</span><button type="button" class="ln" data-k="'+m.id+'">내보내기</button></li>').join('')+'</ul>':'')+'<button type="button" class="ln out" data-l>모임에서 나가기</button>',(d,msg)=>{
  run(d,msg,async f=>{const nick=String(f.get('nick')).trim();if(!nick)return msg(SAY.nick);took(await call('name',{...auth,nick}));shut();});
  /* 되돌릴 수 없는 일은 같은 버튼을 한 번 더 눌러야 한다 */
  const twice=(x,t,fn)=>{x.onclick=async()=>{if(!x.dataset.y){x.dataset.y=1;x.textContent=t;return;}x.disabled=true;try{await fn();}catch(e){msg(say(e));x.disabled=false;}};};
  for(const x of d.querySelectorAll('[data-k]'))twice(x,'한 번 더 누르면 내보내요',async()=>{took(await call('kick',{...auth,to:x.dataset.k}));manage();});
  twice($('[data-l]',d),'한 번 더 누르면 나가요',async()=>{try{await call('leave',auth);}catch(e){if(e.message!=='gone')throw e;}const o=st;st=null;put();sig='';shut();draw();void drop(o);});
 });
}
document.addEventListener('click',async e=>{
 const x=e.target.closest?.('#pg [data-mate]');if(!x)return;const a=x.dataset.mate,id=x.dataset.id;
 if(a==='start')start();else if(a==='code')code();else if(a==='invite')void invite();else if(a==='manage')manage();
 else if(a==='pick'){open=open===id?'':id;draw();}
 else if(a==='cheer'){const k=+x.dataset.k;open='';const b=st.board,old=b.sent[id];b.sent[id]=k;stuck=id;draw();window.NoahSfx?.play('drop');
  try{took(await call('cheer',{code:st.code,key:st.key,to:id,kind:k}));}catch(err){if(old===undefined)delete b.sent[id];else b.sent[id]=old;draw();if(err.message==='gone')ended();else showToast(say(err));}}
});
/* 초대 링크로 들어온 사람: 앱이 다 열리면 물어본다. 주소의 코드는 바로 지운다. 이미 열린 앱에서 링크를 눌러도 같다 */
const linked=()=>{const c=location.hash.match(/^#mate=([2-9A-HJKMNP-Z]{8})$/)?.[1];if(!c)return;history.replaceState(null,'',location.pathname+location.search);
 const go=()=>{if(typeof dataReady!=='undefined'&&!dataReady||$('dialog[open]')&&!$('#dp-mates'))return setTimeout(go,300);join(c).catch(e=>sheet('<h2>들어가지 못했어요</h2><p>'+say(e)+'</p>'));};setTimeout(go,600);};
linked();addEventListener('hashchange',linked);
setTimeout(tick,1500);
return {page,strip,fresh,shown,beat,follow,forget,quit,code:()=>st?.code||'',start};
})();
