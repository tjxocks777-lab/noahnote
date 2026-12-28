/* 간소화 초안: 원래 버튼은 지우지 않고 숨겨 두고, 새 자리에서 그 버튼을 대신 누른다. 그래서 기능은 그대로다. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const P={search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.500 15.500 5 5"/>',star:'<path d="m12 3.800 2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8z"/>',dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',gear:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.800v2.700M12 18.500v2.700M2.800 12h2.700M18.500 12h2.700M5.500 5.500l1.900 1.900M16.600 16.600l1.900 1.900M18.500 5.500l-1.900 1.900M7.400 16.600l-1.900 1.900"/>',range:'<path d="M4 6h16M4 12h10M4 18h6"/><path d="m15 17 2 2 4-4"/>',wrong:'<path d="M5 4h14v16H5z"/><path d="m9 9 6 6M15 9l-6 6"/>',quiz:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.500 6 1 1 1.800-2M3.500 12l1 1 1.800-2M3.500 18l1 1 1.800-2"/>',game:'<path d="M4 18 7.500 8 11 18M5.200 15h4.600M14 8h6M14 13h6M14 18h4"/>',flash:'<rect x="4" y="7" width="13" height="12"/><path d="M8 4h12v11"/>',blank:'<path d="M4 7h16M4 17h4M16 17h4"/><rect x="9" y="13" width="6" height="7"/>',exam:'<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 3h5"/>',coach:'<path d="M5 5h14v10h-8l-4 4v-4H5z"/><path d="M9 9h6M9 12h3"/>',folder:'<path d="M3.500 6h6l2 2.500h9V19h-17z"/>',plan:'<path d="M5 5h14v15H5zM5 9.500h14M9 3v4M15 3v4"/><path d="m9 14.500 2 2 4-4"/>',look:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 11h8M8 15h5"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500h4"/>',goal:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.500"/>',stats:'<path d="M5 20v-8M12 20V5M19 20v-6"/>',clock:'<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>',ai:'<path d="m12 4 1.800 5.200L19 11l-5.200 1.800L12 18l-1.800-5.200L5 11l5.200-1.800z"/>',data:'<path d="M12 4v10M8 10.500l4 4 4-4M5 19h14"/>',pen:'<path d="m5 19 1-4L16 5l3 3L9 18z"/>',more:'<path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/>',book:'<path d="M6 4h12v16H6zM9 4v16"/>',check:'<path d="m5 12.500 4.500 4.500L19 7"/>'};
const ic=(n,w=1.8)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+P[n]+'</svg>';
const C=['#ffeebb','#f9dfe0','#dccff5','#d3ebed','#dfe9d0','#f1ede3'],tag=(n,i)=>'<i class="s-i" style="--p:'+C[i%6]+'">'+ic(n)+'</i>';
const el=(h)=>{const t=document.createElement('template');t.innerHTML=h;return t.content.firstElementChild;};
/* 종이 한 장: rows=[아이콘,이름,설명,누르면,오른쪽 값] */
let sh;function sheet(title,rows){
 if(!sh){sh=el('<dialog id="s-sheet"></dialog>');document.body.append(sh);sh.addEventListener('click',e=>{if(e.target===sh)sh.close();});}
 sh.setAttribute('aria-label',title);sh.innerHTML='<h2>'+title+'</h2>';
 rows.filter(Boolean).forEach(([i,t,s,go,v],n)=>{const b=el('<button type="button" class="r">'+tag(i,n)+'<span>'+t+(s?'<small>'+s+'</small>':'')+'</span><b></b></button>');b.lastChild.textContent=v||'';b.onclick=()=>{sh.close();go();};sh.append(b);});
 const x=el('<button type="button" class="x">닫기</button>');x.onclick=()=>sh.close();sh.append(x);sh.showModal();sh.scrollTop=0;
}
const press=s=>()=>{const b=typeof s==='string'?$(s):s;b?.click();};
/* 머리글 */
function head(){
 const a=$('.top-actions');if(!a||$('#s-gear'))return;const g=el('<button type="button" class="top-ico" id="s-gear" aria-label="설정">'+ic('gear',2)+'</button>');a.append(g);g.onclick=press('#na-tabs [data-na-tab=settings]');
}
/* 복습: 방법은 그림 카드 여섯 장으로 다 보이고, 어느 것을 눌러도 똑같은 한 장에서 범위와 개수를 고른다 (v20261228-B) */
const O='stroke="#4a4640" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"',pic=h=>'<svg viewBox="0 0 74 74" aria-hidden="true" fill="none" '+O+'>'+h+'</svg>';
const ART={
flash:pic('<rect x="22" y="12" width="36" height="46" rx="3" fill="#f9d9dc" transform="rotate(11 40 35)"/><rect x="14" y="15" width="36" height="46" rx="3" fill="#fffdf6" transform="rotate(-6 32 38)"/><path d="m21 33 20-2" stroke-width="6" stroke="#ffdf85" stroke-linecap="butt"/><path d="m22 33 18-2M23 43l12-1.300"/>'),
test:pic('<rect x="13" y="11" width="44" height="52" rx="3" fill="#fffdf6"/><circle cx="23" cy="24" r="4" fill="#f1ede3"/><circle cx="23" cy="37" r="4" fill="#ffdf85"/><circle cx="23" cy="50" r="4" fill="#f1ede3"/><path d="M32 24h16M32 37h12M32 50h15"/><path d="m47 45 13-15 5 4-13 15-6 2z" fill="#a9dce0"/>'),
game:pic('<rect x="9" y="12" width="26" height="26" rx="3" fill="#dccff5"/><rect x="39" y="12" width="26" height="26" rx="3" fill="#fffdf6"/><rect x="9" y="42" width="26" height="22" rx="3" fill="#fffdf6"/><rect x="39" y="42" width="26" height="22" rx="3" fill="#dccff5"/><path d="m22 18 2.200 4.700 5 .6-3.700 3.500 1 5-4.500-2.500-4.500 2.500 1-5-3.700-3.500 5-.6z" fill="#ffdf85"/><path d="m52 46.500 2 4 4.400.6-3.200 3.100.8 4.400-4-2.100-4 2.100.8-4.400-3.200-3.100 4.400-.6z" fill="#ffdf85"/>'),
quiz:pic('<path d="M37 20c-7-5-17-6-26-4v42c9-2 19-1 26 4 7-5 17-6 26-4V16c-9-2-19-1-26 4z" fill="#fffdf6"/><path d="M37 20v42"/><path d="M17 27c5-.8 10-.4 14 1.500M17 35c5-.8 10-.4 14 1.500M17 43c4-.6 7-.4 10 .6"/><path d="m44 38 5 6 10-15" stroke="#e58f78" stroke-width="4"/>'),
exam:pic('<path d="M31 8h12M37 8v8"/><circle cx="37" cy="40" r="24" fill="#ffdf85"/><circle cx="37" cy="40" r="17.500" fill="#fffdf6"/><path d="M37 29v11l8 5" stroke-width="2.600"/><path d="m57 19 4 4"/>'),
coach:pic('<path d="M10 14h54v34H36L23 60V48H10z" fill="#d3ebed"/><path d="M20 39l9-9 8 6 15-14" stroke-width="2.600"/><circle cx="29" cy="30" r="2.800" fill="#ffdf85"/><circle cx="37" cy="36" r="2.800" fill="#ffdf85"/><circle cx="52" cy="22" r="2.800" fill="#ffdf85"/>')};
ART.blank=pic('<rect x="13" y="11" width="48" height="52" rx="3" fill="#fffdf6"/><path d="M21 24h32M21 50h22M21 37h7M50 37h3"/><rect x="32" y="31" width="14" height="12" rx="2" fill="#ffdf85"/>');
const WAYS=[['flash','플래시','장'],['test','단어시험','문제'],['game','단어게임','개'],['quiz','문제 풀기','문제'],['exam','모의고사'],['coach','학습 코치'],['blank','빈칸 채우기']];
const GAMES=[['pair','짝맞추기'],['rain','단어비'],['spell','스펠링 퍼즐'],['memory','기억력 카드']];
const esc=t=>escapeHtml(String(t)),keep={get(k){try{return JSON.parse(localStorage.getItem('s-way:'+k))||{};}catch(_){return{};}},set(k,v){try{localStorage.setItem('s-way:'+k,JSON.stringify(v));}catch(_){}}};
function review(){
 const h=$('#cs-home');if(!h)return;
 if(!$('#s-amount')){const a=el('<button type="button" class="s-chip" id="s-amount">분량 바꾸기</button>');h.append(a);a.onclick=press('#cs-setup');}
 const am=$('#s-amount'),off=$('#cs-setup').hidden;if(am.hidden!==off)am.hidden=off;
 const bl=()=>{const t=$('#s-ways [data-way=blank]'),r=$('#rv-modes [data-mode=blank]'),hid=!r||r.style.display==='none';if(t&&t.hidden!==hid)t.hidden=hid;};
 if($('#s-ways')){bl();return;}
 const w=el('<section id="s-ways" aria-labelledby="s-ways-t"><h2 id="s-ways-t">골라서 공부하기</h2><div>'+WAYS.map(([k,t])=>'<button type="button" data-way="'+k+'">'+ART[k]+'<span>'+t+'</span></button>').join('')+'</div></section>');
 h.after(w);bl();w.onclick=e=>{const k=e.target.closest('[data-way]')?.dataset.way;if(k==='exam')press('#v-exam')();else if(k==='coach')press('#v-coach')();else if(k==='blank')press('#rv-modes [data-mode=blank]')();else if(k)way(k);};
}
/* 이 방법으로 공부할 수 있는 것 전부 */
function wayPool(k){
 if(k==='quiz'){const t=todayStr();return data.questions.filter(q=>q.type!=='memo'&&!reviewedToday(q,t));}
 const words=new Set(flWordCats().map(([c])=>c));return data.questions.filter(q=>flOk(q)&&words.has(q.part||'기타'));
}
let wd;function way(k){
 const [,name,unit]=WAYS.find(x=>x[0]===k),pool=wayPool(k),part=q=>q.part||'기타';
 if(!pool.length){showToast(k==='quiz'?(data.questions.some(q=>q.type!=='memo')?'오늘 풀 문제를 다 풀었어요':'넣기에서 문제를 먼저 넣어 주세요'):'넣기에서 단어를 먼저 넣어 주세요');return;}
 const t=todayStr(),{cats,totals}=catPickData(),org=unitOrgRead(data.unitOrg),has=new Set(pool.map(part)),old=keep.get(k),spot='where:'+currentSubject,at=keep.get(spot);
 const rec=recentUnits(cats.map(c=>[c,totals[c]]),data.history,recentLog(),org,t,addDays(t,-13)).map(u=>({day:u.day,cats:u.rows.map(([c])=>c).filter(c=>has.has(c))})).filter(u=>u.cats.length);
 const last=rec[0]?.day,recent=new Set(rec.filter(u=>u.day===last).flatMap(u=>u.cats));
 const list={all:pool,recent:pool.filter(q=>recent.has(part(q))),wrong:pool.filter(q=>!q.mastered&&(q.wrongCount||0)>0)};
 const mine=(Array.isArray(at.units)?at.units:[]).filter(c=>has.has(c));
 const S={range:at.range==='pick'&&mine.length?'pick':list[at.range]?.length?at.range:'all',n:[10,20,30,0].includes(old.n)?old.n:10,game:GAMES.some(g=>g[0]===old.game)?old.game:'pair',units:new Set(at.range==='pick'?mine:[])};
 const picked=()=>S.range==='pick'?pool.filter(q=>S.units.has(part(q))):list[S.range];
/* 단원 고르기 (v20261228-E): 'Day 1, Day 2…'처럼 번호로 이어지는 단원은 숫자판으로, 나머지는 이름 조각으로. 숫자 위를 그으면 그 사이가 한 번에 칠해진다 */
 const cnt=new Map(),bad=new Map();for(const q of pool){const c=part(q);cnt.set(c,(cnt.get(c)||0)+1);if(!q.mastered&&(q.wrongCount||0)>0)bad.set(c,(bad.get(c)||0)+1);}
 const names=[...has].sort(naturalCompare),title=c=>unitTitle(c,org),runs=new Map();
 for(const c of names){const m=title(c).match(/^(.*?)\s*(\d{1,3})\s*([가-힣]{0,2})$/);if(m){const id=m[1]+'|'+m[3];if(!runs.has(id))runs.set(id,{pre:m[1],post:m[3],rows:[]});runs.get(id).rows.push([c,+m[2]]);}}
 const boards=[...runs.values()].filter(b=>b.rows.length>2&&new Set(b.rows.map(x=>x[1])).size===b.rows.length).map(b=>({...b,rows:b.rows.sort((x,y)=>x[1]-y[1])}));
 const onBoard=new Set(boards.flatMap(b=>b.rows.map(x=>x[0]))),groups=unitGroups(names.filter(c=>!onBoard.has(c)).map(c=>[c,cnt.get(c)]),org),fold=groups.length>1&&groups.reduce((n,g)=>n+g.rows.length,0)>12;
 const say=c=>title(c)+', '+cnt.get(c)+'개'+(bad.has(c)?', 틀린 것 '+bad.get(c)+'개':'');
 const sets=[...boards.map(b=>b.rows.map(x=>x[0])),...groups.map(g=>g.rows.map(x=>x[0]))];
 if(!wd){wd=el('<dialog id="s-way"></dialog>');document.body.append(wd);wd.addEventListener('click',e=>{if(e.target===wd)wd.close();});}
 const rows=[['all','전체'],['recent',last===t?'오늘 공부':'최근 공부'],['wrong','틀린 것만']];
 wd.setAttribute('aria-label',name);
 wd.innerHTML='<header>'+ART[k]+'<h2>'+name+'</h2><button type="button" class="s-tool" data-x aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><div class="b">'
  +(k==='game'?'<h3>어떤 게임</h3><div class="set two" role="radiogroup" aria-label="어떤 게임">'+GAMES.map(([g,t])=>'<button type="button" class="s-chip" role="radio" data-game="'+g+'">'+t+'</button>').join('')+'</div>':'')
  +'<h3>어디서</h3><div class="set three" role="group" aria-label="어디서">'+rows.map(([r,t])=>'<button type="button" class="s-chip" data-range="'+r+'"'+(list[r].length?'':' disabled')+'>'+t+'<small>'+(list[r].length?list[r].length.toLocaleString('ko-KR')+'개':'없어요')+'</small></button>').join('')+'</div>'
  +boards.map((b,i)=>'<div class="uh"><h3>'+esc((b.pre+' '+b.post).trim()||'단원')+'</h3><button type="button" class="s-chip" data-next="'+i+'" hidden></button><button type="button" class="all" data-g="'+i+'"></button></div><div class="nums" data-b="'+i+'">'+b.rows.map(([c,n])=>'<button type="button" data-unit="'+esc(c)+'" aria-label="'+esc(say(c))+'"'+(bad.has(c)?' class="bad"':'')+'>'+n+'</button>').join('')+'</div>').join('')
  +(boards.length?'<p class="tip"><span>숫자 위를 옆으로 쭉 그으면 한 번에 골라져요.</span>'+(boards.some(b=>b.rows.some(x=>bad.has(x[0])))?'<b><i></i>틀린 것이 있는 단원</b>':'')+'</p>':'')
  +groups.map((g,i)=>{const open=!fold||g.rows.some(([c])=>S.units.has(c));return'<div class="uh">'+(fold?'<button type="button" class="f" data-f aria-expanded="'+open+'">'+esc(g.name)+'<small>'+g.rows.length+'</small></button>':'<h3>'+esc(g.name==='기타 단원'?(boards.length?'그 밖의 단원':'단원'):/^[a-z]{1,4}$/.test(g.name)?g.name.toUpperCase():g.name)+'</h3>')+'<button type="button" class="all" data-g="'+(boards.length+i)+'"></button></div><div class="names"'+(open?'':' hidden')+'>'+g.rows.map(([c,n])=>'<button type="button" class="s-chip" data-unit="'+esc(c)+'" aria-label="'+esc(say(c))+'"><span>'+esc(title(c))+'</span><small>'+n+'</small></button>').join('')+'</div>';}).join('')
  +'</div><footer><div class="many"><h3>몇 개</h3><div class="set four" role="radiogroup" aria-label="몇 개">'+[10,20,30,0].map(n=>'<button type="button" class="s-chip" role="radio" data-n="'+n+'">'+(n||'전부')+'</button>').join('')+'</div></div><p role="status"></p><button type="button" class="s-go"></button></footer>';
 const next=i=>{const u=boards[i].rows.map(x=>x[0]),k=Math.max(...u.map((c,j)=>S.units.has(c)?j:-1));return S.range==='pick'&&k>=0?u[k+1]:undefined;};
 const spoken=()=>{const out=[];for(const b of boards){let from=null,prev=null;const end=()=>{if(from!==null)out.push((b.pre+' '+(from===prev?from:from+'~'+prev)+b.post).trim());from=null;};b.rows.forEach(([c,n])=>{if(S.units.has(c)){if(from===null)from=n;prev=n;}else end();});end();}for(const g of groups)for(const [c] of g.rows)if(S.units.has(c))out.push(title(c));return out.length>3?out.slice(0,2).join(', ')+' 외 '+(out.length-2)+'곳':out.join(', ');};
 const go=$('.s-go',wd);
 const count=l=>k==='game'?miniPool(S.game,l).length:l.length;
 const why=l=>!l.length?'단원을 골라 주세요':k==='game'?miniReason(S.game,miniPool(S.game,l).length):k==='test'&&!wtBuild(l,1).length?'뜻이 서로 다른 단어가 4개 이상 있어야 해요.':'';
 function draw(){
  for(const b of $$('[data-range]',wd))b.setAttribute('aria-pressed',String(b.dataset.range===S.range));
  for(const b of $$('[data-n]',wd)){const on=+b.dataset.n===S.n;b.setAttribute('aria-checked',String(on));b.setAttribute('aria-pressed',String(on));}
  for(const b of $$('[data-game]',wd)){const on=b.dataset.game===S.game;b.setAttribute('aria-checked',String(on));b.setAttribute('aria-pressed',String(on));}
  for(const b of $$('[data-unit]',wd))b.setAttribute('aria-pressed',String(S.range==='pick'&&S.units.has(b.dataset.unit)));
  for(const w of $$('.nums',wd))[...w.children].forEach((b,i,l)=>b.classList.toggle('j',b.getAttribute('aria-pressed')==='true'&&(i+1)%6!==0&&l[i+1]?.getAttribute('aria-pressed')==='true'));
  for(const b of $$('[data-g]',wd))b.textContent=S.range==='pick'&&sets[+b.dataset.g].every(c=>S.units.has(c))?'모두 빼기':'모두';
  for(const b of $$('[data-next]',wd)){const c=next(+b.dataset.next);b.hidden=!c;if(c)b.textContent='다음 '+title(c);}
  $('.many',wd).hidden=k==='game'&&S.game==='pair';
  const l=picked(),c=count(l),n=Math.min(S.n||c,c),r=why(l);
  go.disabled=!!r;go.textContent=r&&!l.length?'단원을 골라 주세요':k==='game'&&S.game==='pair'?'짝맞추기 시작':(k==='game'?GAMES.find(g=>g[0]===S.game)[1]:name)+' '+n+unit+' 시작';$('footer p',wd).textContent=!l.length?'':r||(S.range==='pick'?spoken():rows.find(x=>x[0]===S.range)[1])+' · '+(k==='game'&&S.game==='pair'||n>=l.length?l.length+'개':l.length+'개 중 '+n+'개');
 }
 wd.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('x' in d){wd.close();return;}
  if(d.f!==undefined){const on=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(on));b.parentElement.nextElementSibling.hidden=!on;return;}
  if(d.range){S.range=d.range;S.units.clear();}
  else if('n' in d)S.n=+d.n;else if(d.game)S.game=d.game;
  else if(d.next!==undefined){const c=next(+d.next);S.units.clear();S.units.add(c);}
  else if(d.unit!==undefined){if(drag?.moved)return;S.units.has(d.unit)?S.units.delete(d.unit):S.units.add(d.unit);settle();}
  else if(d.g!==undefined){const u=sets[+d.g],all=u.every(c=>S.units.has(c));u.forEach(c=>all?S.units.delete(c):S.units.add(c));settle();}
  else if(b===go){start();return;}
  draw();};
 function settle(){S.range=S.units.size?'pick':'all';}
 let drag=null;
 for(const w of $$('.nums',wd)){
  const u=[...w.children];
  w.onpointerdown=e=>{const i=u.indexOf(e.target.closest('button'));drag=i<0||e.button?null:{i,id:e.pointerId,moved:false,base:new Set(S.units),on:!S.units.has(u[i].dataset.unit)};};
  w.onpointermove=e=>{if(!drag||e.pointerId!==drag.id||drag.done)return;const j=u.indexOf(document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.nums button'));if(j<0||(j===drag.i&&!drag.moved))return;
   if(!drag.moved){drag.moved=true;try{w.setPointerCapture(e.pointerId);}catch(_){}}
   S.units=new Set(drag.base);for(let x=Math.min(j,drag.i);x<=Math.max(j,drag.i);x++)drag.on?S.units.add(u[x].dataset.unit):S.units.delete(u[x].dataset.unit);settle();draw();};
  w.onpointerup=()=>{if(!drag)return;drag.done=true;if(drag.moved){keep.set('drag',{seen:1});const d=drag;setTimeout(()=>{if(drag===d)drag=null;},60);}};
  w.onpointercancel=()=>{if(drag?.moved){S.units=drag.base;settle();draw();}drag=null;};
 }
 if(keep.get('drag').seen){const h=$('.tip span',wd);if(h)h.hidden=true;}
 function start(){
  const l=shuffleArray(picked().slice()),cut=S.n?l.slice(0,S.n):l;keep.set(k,{n:S.n,game:S.game});keep.set(spot,{range:S.range,units:[...S.units]});wd.close();
  if(k==='flash')flOpen(cut,'');
  else if(k==='test')wtOpen(cut,true);
  else if(k==='game')miniStart(S.game,l,S.n||l.length);
  else{reviewCats=new Set();startSession();session.queue=reorderAvoidingRepeatAnswers(cut);renderReview();rvShow('session');}
 }
 draw();wd.showModal();$('.b',wd).scrollTop=0;$('.b [data-unit][aria-pressed=true]',wd)?.scrollIntoView({block:'nearest'});
}
/* 암기 · 문제: 요점과 같은 자리에 같은 도구 */
function lists(){
 const p=$('#panel-memo'),v=p?.dataset.view;if(!p)return;let t=$('#s-tools');
 if(!t){t=el('<div class="s-tools" id="s-tools"><span></span><button type="button" class="s-tool" data-t="find" aria-label="검색">'+ic('search')+'</button><button type="button" class="s-tool" data-t="fav" aria-label="즐겨찾기" aria-pressed="false">'+ic('star')+'</button><button type="button" class="s-chip" data-t="miss" aria-pressed="false">틀린 것만</button><button type="button" class="s-tool" data-t="more" aria-label="더 보기">'+ic('dots')+'</button></div>');
  p.querySelector('#memo-list').before(t);
  t.onclick=e=>{const k=e.target.closest('button')?.dataset.t,memo=p.dataset.view==='memo';if(!k)return;
   if(k==='find'){if(memo)press('[data-mn-search-toggle]')();else{const on=p.classList.toggle('s-find');if(on)$('.wa-search')?.focus();}}
   if(k==='fav'){const on=$('.mn-index-favorite')?.getAttribute('aria-current');press(on?'.mn-index-all':'.mn-index-favorite')();}
   if(k==='miss'){press($('#wrong-f-wrong').classList.contains('active')?'#wrong-f-all':'#wrong-f-wrong')();}
   if(k==='more')sheet(memo?'암기 정리':'문제 정리',memo?[['folder','단원 묶음 정리','이름 바꾸기, 옮기기, 합치기',press('[data-unit-manage]')]]:[['wrong','왜 틀렸는지 모아 보기','원인별 오답',press('#f-wrong')]]);
   queueMicrotask(run);};}
 const memo=v==='memo',wrong=v==='wrong',open=!!$('#wrong-note-list .wa-detail:not([hidden])');t.style.display=memo||wrong&&!open?'':'none';if(!memo&&!wrong)return;
 const set=(e,k,x)=>{if(e.getAttribute(k)!==x)e.setAttribute(k,x);},b=k=>$('[data-t='+k+']',t);
 b('fav').hidden=!memo;b('fav').style.display=memo?'':'none';b('miss').style.display=wrong?'':'none';
 const fav=!!$('.mn-index-favorite[aria-current]');set(b('fav'),'aria-pressed',String(fav));set(b('miss'),'aria-pressed',String($('#wrong-f-wrong').classList.contains('active')));
 const s=memo?(fav?'즐겨찾기':''):($('.wa-overview-head p')?.textContent||'');if(t.firstChild.textContent!==s)t.firstChild.textContent=s;
}
/* 일지 */
let shown='';
function diary(){
 const d=$('#study-diary');if(!d)return;const nav=$('.sd-nav',d);
 if(nav&&!$('[data-s]',nav)){const b=el('<button type="button" data-s aria-label="일지 더 보기">'+ic('dots')+'</button>');nav.append(b);b.onclick=e=>{e.stopPropagation();more();};}
 const paper=$('.sd-paper',d);if(!paper?.classList.contains('day'))return;
 for(const f of $$('.dp-fold,.dp-alarm',d)){const k=f.dataset.fold||'alarm';f.classList.toggle('s-open',shown===k);}
 const seen=new Set();
 for(const r of $$('.dp-grid .dp-row',d)){const id=$('.dp-hit',r)?.dataset.id,i=id&&$('.dp-list input[data-task="'+CSS.escape(id)+'"]',d);if(!i)continue;seen.add(id);r.classList.toggle('s-did',i.checked);let c=$('.s-check',r);
  if(!c){c=el('<button type="button" class="s-check" role="checkbox">'+ic('check',2.6)+'</button>');c.setAttribute('aria-label',$('em',r)?.textContent+' 다 했어요');c.onclick=e=>{e.stopPropagation();i.click();};r.append(c);}
  c.setAttribute('aria-checked',String(i.checked));}
 for(const m of $$('.dp-row span.mins',d))if(m.textContent.endsWith(' 계획'))m.textContent=m.textContent.slice(0,-3);
 const l=$('.dp-list',d);if(l&&!l.dataset.s){l.dataset.s=1;let left=0;for(const t of $$('.sd-task',l)){const id=$('[data-task]',t)?.dataset.task;if(seen.has(id))t.style.display='none';else left++;}l.classList.toggle('s-none',!left);if(left&&seen.size){$('h3',l).textContent='시간 안 정한 일';$('.dp-head span',l)?.remove();}}
 const ph=$('.dp-photo>.dp-btn:only-child',d),ln=$('.dp-line',d);if(ph&&ln&&ph.parentNode.nextElementSibling===ln)ln.after(ph.parentNode);if(ph&&!ph.dataset.s){ph.dataset.s=1;ph.setAttribute('aria-label','사진이나 손글씨 남기기');ph.lastChild.textContent='사진 남기기';}
}
function more(){
 const day=!!$('#study-diary .sd-paper.day'),show=k=>()=>{shown=k;diary();const f=$('#study-diary '+(k==='alarm'?'.dp-alarm':'[data-fold='+k+']'));if(!f)return;if('open' in f)f.open=true;f.scrollIntoView({block:'center'});};
 const wiz=$$('#study-diary [data-sd=wizard]')[0],lay=$$('#study-diary [data-sd=layout]')[0],al=$('#study-diary .dp-switch');
 sheet('일지 더 보기',[wiz?['plan','계획과 루틴 짜기','하루 계획을 같이 세워요',press(wiz)]:null,al?['bell','공부 시작 알람','정한 시각에 폰으로 알려 줘요',press(al),al.getAttribute('aria-checked')==='true'?'켜짐':'꺼짐']:null,day?['goal','목표 시간과 만족도','오늘의 우선순위도 여기 있어요',show('more')]:null,day?['clock','시간표 직접 고치기','루틴 보관함도 여기 있어요',show('time')]:null,lay?['look','속지와 스티커','',press(lay)]:null,['stats','학습 통계','',press('#hdr-stats')]]);
}
/* 넣기 */
function input(){const h=$('#ni-home');if(!h||h.dataset.s)return;h.dataset.s=1;const t=$('#tut-help');if(t)t.textContent='사용법 보기';}
/* 설정 */
function settings(){
 const p=$('#panel-settings'),beta=$('#beta-block');if(!p||!beta)return;
 const nf=$('#nf-open');if(nf&&!$('.s-i',nf)){nf.prepend(el(tag('look',2)));$('span',nf).firstChild.textContent='꾸미기';$('small',nf).textContent='다이어리, 글씨체, 색';}
 const ed=$('#na-edit-cover');if(ed&&!$('.s-i',ed)){ed.textContent='';ed.append(el(tag('book',4)),el('<span>표지와 공책 이름</span>'));}
 const names=[['bell','복습과 알림','복습 주기, 알림 시각',0],['data','백업과 동기화','기기 바꾸기, 휴지통',3],['more','그 밖의 설정','앱 설치, 스캔, 그룹',5]];
 $$('.nn-section',p).forEach((b,i)=>{const n=names[i];if(!n)return;if(!$('.s-i',b))b.prepend(el(tag(n[0],n[3])));if($('b',b).textContent!==n[1])$('b',b).textContent=n[1];if($('small',b).textContent!==n[2])$('small',b).textContent=n[2];});
 if(!$('#s-ai')){const b=el('<button type="button" id="s-ai" aria-expanded="false">'+tag('ai',1)+'<span>AI 이용권<small>남은 양, 초대 링크</small></span></button>');beta.before(b);b.onclick=()=>b.setAttribute('aria-expanded',String(beta.classList.toggle('s-open')));}
 const g=$('#s-gear');if(g)p.classList.contains('active')?g.setAttribute('aria-current','page'):g.removeAttribute('aria-current');
}
/* 책장 */
function shelf(){const b=$('#nn-books'),r=$('#rescue');if(b&&r&&!b.contains(r)){b.append(r);$('summary',b).textContent='공책 정리와 백업';}}
let q=0;function run(){q=0;ob.disconnect();for(const f of [head,review,lists,diary,input,settings,shelf])try{f();}catch(e){console.error('simple',f.name,e);}ob.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','data-view','aria-current']});}
const ob=new MutationObserver(()=>{if(!q)q=requestAnimationFrame(run);});
document.addEventListener('click',e=>{if(e.target.closest('#na-tabs,.sd-nav [data-sd],.sd-pagehead'))shown='';},true);
run();
})();
