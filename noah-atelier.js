/* V7 appearance layer: intentionally no learning-data writes, sync calls or schema migration. */
(()=>{'use strict';
const $=id=>document.getElementById(id), q=(s,r=document)=>r.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const KEY='noah-atelier-v7-appearance';
const colors=['#e1dbc8','#f1e9d4','#d1b68c','#b5a491','#c9c4b5','#ae8058','#aabca4','#79845e','#526951','#324a3d','#b7d5c2','#397d80','#a2b7c2','#bacfe5','#697e98','#303f50','#beb1d5','#6e5676','#e1b6ba','#bb7884','#743d4a','#b76e50','#33363a','#252525'];
const designs=[['Ivory Archive','#e1b6ba'],['Heritage','#743d4a'],['Leather Atelier','#9b6340'],['Soft Index','#aabca4'],['Graphite','#33363a'],['Frosted File','#bacfe5'],['Linen Signature','#e1dbc8'],['Library Signature','#324a3d'],['Midnight Signature','#303f50']];
const coverFonts=[['design','표지 기본','Georgia,serif'],['serif','우아한 명조','AtelierCormorant,AppleMyungjo,Batang,serif'],['classic','클래식 명조','AtelierPlayfair,AppleMyungjo,Batang,serif'],['bold','굵은 명조','AtelierPlayfair,AppleMyungjo,Batang,serif'],['native','전통 명조','AppleMyungjo,Batang,serif'],['sans','깔끔한 고딕','-apple-system,Malgun Gothic,sans-serif'],['modern','모던 세리프','AtelierBodoni,AppleMyungjo,Batang,serif'],['soft','부드러운 세리프','AtelierLora,AppleMyungjo,Batang,serif']];
/* 고른 글씨체 아홉 (v20261225-AD): 제목과 본문을 한 벌로 맞춰 모든 탭에 똑같이 입힌다. 모양은 noah-cover.css 의 '글씨체 한 벌' 에 있다. */
const suits=[['pretend','단정한 고딕'],['maru','책 제목'],['hahm','잡지'],['mallang','말랑'],['mungu','문구점'],['batang','시집'],['pov','편집숍'],['tajagi','타자기'],['dambaek','담백']];
const interiors=[...suits,['editorial','에디토리얼'],['classic','클래식 리딩'],['modern','모던 스터디'],['focus','집중 학습'],['academic','아카데믹'],['quiet','콰이어트 미니멀'],['softline','소프트 라인'],['french','프렌치 노트'],['atelier','아틀리에 리딩'],['gowun','다정한 돋움'],['jua','둥근 글씨'],['pen','손글씨']];
const papers=[['plain','무지'],['ruled','줄지'],['grid','격자'],['dot','도트'],['corn','코넬'],['voca','단어장']];
const valid=(list,x,fallback)=>list.some(a=>a[0]===x)?x:fallback;
function normalize(x={},name=''){return {design:Number.isInteger(x.design)&&x.design>=0&&x.design<9?x.design:7,name:typeof x.name==='string'?x.name.slice(0,100):name,color:/^#[0-9a-f]{6}$/i.test(x.color||'')?x.color:'#324a3d',titleFont:valid(coverFonts,x.titleFont,'design'),subjectFont:valid(coverFonts,x.subjectFont,'serif'),titleSize:Math.min(52,Math.max(16,Number(x.titleSize)||35)),subjectSize:Math.min(40,Math.max(10,Number(x.subjectSize)||22)),interior:valid(interiors,x.interior,'editorial'),paper:valid(papers,x.paper,'ruled'),...(x.solo===true?{solo:true}:{}),...(window.NoahCover?.clean(x.custom)?{custom:NoahCover.clean(x.custom)}:{}),...(window.NoahKind?.has(x.kind)?{kind:x.kind,...(typeof x.pic==='string'?{pic:x.pic.slice(0,20)}:{}),...(x.base?{base:{interior:valid(interiors,x.base.interior,'editorial'),paper:valid(papers,x.base.paper,'ruled')}}:{})}:{})}}
function read(){try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
const get=name=>normalize(Object.hasOwn(read(),name)?read()[name]:{},name);
function save(name,v){try{let map=Object.assign(Object.create(null),read());map[name]=normalize(v,name);let serialized=JSON.stringify(map);localStorage.setItem(KEY,serialized);return localStorage.getItem(KEY)===serialized}catch{return false}}
const current=()=>typeof currentSubject==='string'?currentSubject:'';
const ink=c=>{let [r,g,b]=c.slice(1).match(/../g).map(n=>parseInt(n,16));return .299*r+.587*g+.114*b>143?'#453b2b':'#f2ddb0'};
const font=k=>coverFonts.find(f=>f[0]===k)[2];
const tabColors=['#b4c6a5','#e4cba1','#b5cad9','#c7beda','#c3d1c3','#e2bfae','#dedbd0'];
/* 다이어리 (v20261225-AE): kind 가 있으면 표지와 화면을 그 다이어리로 입힌다. 표지 색과 직접 꾸민 표지는 지우지 않고 두었다가 '기본'으로 돌아오면 다시 쓴다. base 는 다이어리를 고르기 전의 글씨체와 속지다. */
const dressed=v=>v.kind==='crayon'?NoahCover.asCray(v,v.pic||'서양배'):v.kind?{...v,custom:undefined}:v;
function cover(v,subject){if(v.kind==='crayon')return NoahCover.cover(dressed(v),subject);if(v.kind)return NoahKind.cover(v.kind);if(v.custom)return NoahCover.cover(v,subject);return '<span class="na-book na-design-'+v.design+'" style="--na-cover:'+v.color+';--na-cover-ink:'+ink(v.color)+';--na-name-font:'+esc(font(v.titleFont))+';--na-sub-font:'+esc(font(v.subjectFont))+';--na-title-size:'+v.titleSize/2.35+'cqw;--na-sub-size:'+v.subjectSize/2.35+'cqw;--na-weight:'+(v.titleFont==='bold'?700:400)+'"><span class="na-back"></span><span class="na-edges">'+tabColors.map(c=>'<i style="background:'+c+'"></i>').join('')+'</span><span class="na-face"><span class="na-imprint">NOAH NOTE</span><span class="na-name">'+esc(v.name||'My Notebook')+'</span><span class="na-sub">'+esc(v.solo||subject===v.name?'':subject||'나의 공책')+'</span><span class="na-mark">N O A H</span></span></span>'}
let dlg,draft,editing,previousFocus;
function animateBook(name){if(!name||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const layer=document.createElement('div');layer.className='na-open-animation';layer.innerHTML=cover(get(name),name);$('app-shell').append(layer);layer.addEventListener('animationend',()=>layer.remove(),{once:true});setTimeout(()=>layer.remove(),1200)}
function close(){if(dlg?.open)dlg.close();previousFocus?.focus?.()}
function open(name=null){if(!dataReady||storageBlocked||loadFailed){showToast('저장 상태를 먼저 확인해 주세요.');return} editing=name;draft=name===null?normalize({design:7,color:'#324a3d',name:''}):get(name);draft.subject=name||'';previousFocus=document.activeElement;dlg.showModal();name===null?choose():setup();window.NoahCover?.entry(dlg,draft,name||'',()=>NoahCover.open(bridge,draft,name||''),()=>{delete draft.custom;setup();NoahCover.entry(dlg,draft,name,()=>NoahCover.open(bridge,draft,name),()=>{})})}
// 꾸미기 화면(noah-cover.js)은 고른 값만 넘기고, 저장과 공책 만들기는 여기 폼이 그대로 맡는다 (v20261225-Q)
const bridge={has:n=>Object.hasOwn(allSubjects,n),error:()=>q('.na-error',dlg)?.textContent||'',reopen:n=>{if(!dlg.open)open(n)},exam:v=>{const i=q('[name=exam]',dlg);if(!i)return null;if(v!==undefined){i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))}return{value:i.value,min:i.min}},finish:v=>{Object.assign(draft,v);const f=q('form',dlg),i=q('[name=name]',dlg);i.value=v.name;f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));return !dlg.open}};
function rename(a,b){const map=read();if(!Object.hasOwn(map,a))return;const v=get(a);if(v.name===a)v.name=b;if(!save(b,v))return;map[b]=v;delete map[a];try{localStorage.setItem(KEY,JSON.stringify(map))}catch{}void window.NoahCover?.movePic(a,b).then(apply);apply()}
window.NoahAtelier={rename(a,b){rename(a,b);room.fresh()}};
// 새 공책: 문구점 선반에서 표지를 고르고 이름 하나만 적으면 끝. 과목 이름은 공책 이름과 같게 둔다.
const shelfOrder=[6,7,8,0,1,2,3,4,5],koNames=['분홍','와인','가죽','민트','먹색','하늘','리넨','초록','남색'];
const shelfBook=i=>{const on=draft.design===i;return cover(normalize({...draft,design:i,color:on?draft.color:designs[i][1],name:on&&draft.name.trim()?draft.name:' '}),' ')};
function choose(){dlg.classList.add('na-new');dlg.innerHTML='<form class="nw"><div class="nw-head"><h2 class="nw-title">표지를 골라요</h2><button type="button" data-na-close aria-label="닫기">✕</button></div><div class="nw-shelves">'+[0,3,6].map(k=>'<div class="nw-shelf">'+shelfOrder.slice(k,k+3).map(i=>'<button type="button" data-na-design="'+i+'" aria-label="'+koNames[i]+' 표지" aria-pressed="'+(draft.design===i)+'">'+shelfBook(i)+'</button>').join('')+'</div>').join('')+'</div><div class="nw-one" hidden></div><div class="nw-name"><input name="name" maxlength="100" autocomplete="off" enterkeyhint="done" aria-label="공책 이름" placeholder="공책 이름 (예: 토익)" value="'+esc(draft.name)+'"><label class="nw-exam"><span>시험 보는 날 <small>있으면</small></span><input type="date" name="exam" min="'+todayStr()+'"></label></div><p class="na-error" role="status"></p><div class="nw-more" hidden><div class="na-colors" aria-label="표지 색상">'+colors.map(c=>'<button type="button" class="na-color" data-na-color="'+c+'" style="background:'+c+'" aria-label="'+c+'" aria-pressed="'+(draft.color===c)+'"></button>').join('')+'</div><div class="nw-papers" role="radiogroup" aria-label="속지">'+papers.map(([v,t])=>'<label><input type="radio" name="paper" value="'+v+'" '+(v===draft.paper?'checked':'')+'><i class="nw-p-'+v+'"></i>'+t+'</label>').join('')+'</div></div><div class="nw-foot"><button type="button" class="ni-flag" data-na-more aria-expanded="false">색 · 속지</button><button class="ni-tape na-submit" type="submit">시작하기</button></div></form>'}
const options=(list,val)=>list.map(f=>'<option value="'+f[0]+'" '+(f[0]===val?'selected':'')+'>'+esc(f[1])+'</option>').join('');
const fontOptions=val=>'<optgroup label="글씨체 한 벌">'+options(suits,val)+'</optgroup><optgroup label="그 밖의 글꼴">'+options(interiors.slice(suits.length),val)+'</optgroup>';
function setup(){dlg.classList.remove('na-new');dlg.innerHTML='<div class="na-dialog-head"><button type="button" data-na-close>이전</button><h2>공책 표지 설정</h2></div><div class="na-setup"><div class="na-preview">'+cover(draft,draft.subject)+'</div><form class="na-form"><label>공책 이름<input name="name" required maxlength="100" value="'+esc(draft.name)+'"></label><label>과목 이름<input name="subject" required maxlength="100" readonly value="'+esc(draft.subject)+'"></label>'+['title','subject'].map(k=>'<div class="na-types"><label>'+(k==='title'?'공책':'과목')+' 글씨체<select name="'+k+'Font">'+options(coverFonts,draft[k+'Font'])+'</select></label><label>크기 <output>'+draft[k+'Size']+'</output><input type="range" name="'+k+'Size" min="'+(k==='title'?16:10)+'" max="'+(k==='title'?52:40)+'" value="'+draft[k+'Size']+'"></label></div>').join('')+'<div class="na-colors" aria-label="표지 색상">'+colors.map(c=>'<button type="button" class="na-color" data-na-color="'+c+'" style="background:'+c+'" aria-label="'+c+'" aria-pressed="'+(draft.color===c)+'"></button>').join('')+'<input type="color" name="color" value="'+draft.color+'" aria-label="직접 색 선택"></div><p class="na-error" role="status"></p><button class="na-submit" type="submit">적용하기</button></form></div>'}
function refresh(){if(editing===null){dlg.querySelectorAll('[data-na-design]').forEach(b=>{const i=+b.dataset.naDesign,on=String(i===draft.design);if(on==='true'||b.getAttribute('aria-pressed')==='true')b.innerHTML=shelfBook(i);b.setAttribute('aria-pressed',on)});q('.nw-one',dlg).innerHTML=shelfBook(draft.design)}else q('.na-preview',dlg).innerHTML=cover(draft,draft.subject);dlg.querySelectorAll('[data-na-color]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.naColor===draft.color));const input=q('[name=color]',dlg);if(input)input.value=draft.color}
function apply(){const name=current(),shell=$('app-shell');if(!name||shell.style.display==='none'){window.NoahKind?.set('');window.NoahCover?.paint(shell,null);delete document.documentElement.dataset.naActiveInterior;return;}let v=get(name);document.documentElement.dataset.naActiveInterior=v.interior;shell.dataset.naInterior=v.interior;shell.dataset.naPaper=v.paper;shell.style.setProperty('--na-cover',v.color);$('current-subject-label').textContent=v.name||name;room.sync(v);syncTabs();window.NoahKind?.set(v.kind);window.NoahCover?.paint(shell,dressed(v),name)}
/* 탭 네 개와 학습 안쪽 줄 (v20261225-P): 학습 안에 복습 · 암기 · 문제 · 요점을 둔다. 학습을 누르면 마지막에 보던 곳이 열리고, 앱을 새로 켜면 복습이다. */
const tabs=[['study','학습','#b4c6a5'],['journal','일지','#c7beda'],['scaninput','넣기','#eb9f88'],['settings','설정','#dedbd0']];
const studies=[['review','복습','#c3dcc6'],['memo','암기','#f3d9a4'],['wrong','문제','#bfd8ec'],['note','요점','#d2e2ba']];
let lastStudy='review';
/* 노트 디자인 화면 (v20261225-AD): 글씨체 · 색 테마 · 표지 색 · 속지 · 글씨 크기를 한곳에서 고른다. 누르면 바로 저장되고, 위의 작은 화면들이 그 모습으로 바뀐다.
   설정의 '화면 꾸미기'도 여기로 합쳤다 (v20261226-C): 앞쪽은 지금 공책, 뒤쪽은 모든 공책에 적용되는 것(색 테마 · 글씨 크기 · 앱 이름 · 첫 화면 글꼴)이다. */
const room=(()=>{let el;
 const nav=on=>'<nav>'+tabs.map(([k,t,c])=>'<b class="'+(k===on?'on':'')+'" style="--na-tab:'+c+'">'+t+'</b>').join('')+'</nav>',screen=(id,on,body)=>'<div class="nf-scr" data-scr="'+id+'">'+nav(on)+body+'</div>';
 const show=()=>screen('home','study','<div class="nf-pg nf-home"></div>')+screen('kp','study','<div class="nf-pg kp">'+[['문법',2,'#f8dbd1'],['어휘',1,'#faedc9'],['전치사',1,'#deead2']].map(([t,n,c])=>'<p style="--f0:'+c+'"><b class="nf-t">'+t+'</b><span>'+n+'</span></p>').join('')+'</div>')
  +screen('card','study','<div class="nf-pg kp card" style="--f0:#f8dbd1"><b class="nf-t">문법</b><div><b class="nf-t">가정법 과거</b><section><small>한 줄 핵심</small><span>지금 사실과 반대로 말할 때 써요.</span></section><section><small>공식</small><span class="m">If + 주어 + 과거동사</span></section><section><small>예시</small><span class="e">If I were you, I would go.</span></section></div></div>')
  +screen('day','journal','<div class="nf-pg nf-day"><strong>12월 25일 금</strong><div><strong>RC 모의고사 풀기</strong><small>17:00 – 18:00</small></div>'+[['15:00','단어 60개 외우기','#9ad8da'],['17:00','RC 모의고사 풀기','#e4dcf3'],['20:00','가정법 다시 보기','#ffe9a8']].map(([h,t,c])=>'<p>'+h+'<em style="--pen:'+c+'">'+t+'</em></p>').join('')+'</div>')
  +screen('memo','study','<div class="nf-pg nf-memo"><b class="nf-t">오늘의 단어</b>'+[['reluctant','꺼리는'],['thorough','철저한'],['postpone','미루다'],['eligible','자격이 있는'],['deadline','마감일']].map(([a,b])=>'<p><b>'+a+'</b>'+b+'</p>').join('')+'</div>')
  +'<div class="nf-scr nf-start" data-scr="start"><span class="nf-bk">'+cover(normalize({design:7,name:'NOAH',color:'#324a3d'}),'N O T E')+'</span><b id="nf-app"></b><span>화면을 눌러 시작하기</span></div>';
 const put=(k,x)=>{const name=current();if(!name)return;const v=get(name);v[k]=x;if(!save(name,v))showToast('디자인 저장에 실패했어요');apply()};
 // 다이어리를 고르면 어울리는 글씨체와 무지 속지를 함께 맞춘다. 그 뒤에 따로 바꾼 것은 그대로 둔다.
 const choose=(k,pic)=>{const name=current();if(!name)return;const v=get(name),was=v.kind||'';
  if(k!==was){if(!was)v.base={interior:v.interior,paper:v.paper};if(k){v.interior=NoahKind.suit(k);v.paper='plain'}else{Object.assign(v,v.base);delete v.base}}
  if(k){v.kind=k;if(k==='crayon')v.pic=pic||v.pic||(v.custom?.cray?v.custom.art:'서양배')}else{delete v.kind;delete v.pic}
  if(!save(name,v))showToast('디자인 저장에 실패했어요');apply();mini();look('home')};
 const kinds=()=>{const v=get(current()),plain={...v};delete plain.kind;return [['','기본','지금까지 쓰던 공책'],...NoahKind.list].map(([k,n,d])=>'<button type="button" data-kind-pick="'+k+'" aria-pressed="'+((v.kind||'')===k)+'"><span class="nf-bk">'+cover(k?{...plain,kind:k,pic:v.pic}:plain,current())+'</span><b>'+n+'</b><small>'+d+'</small></button>').join('')};
 const pics=()=>{const v=get(current());return NoahCover.crays().map(a=>'<button type="button" data-cray-pick="'+a.name+'" aria-label="'+a.name+'" aria-pressed="'+((v.pic||'서양배')===a.name)+'"><img alt="" src="'+a.src+'"></button>').join('')};
 const look=id=>{const s=q('[data-scr='+id+']',el),w=q('.nf-show',el);if(s)w.scrollTo({left:s.offsetLeft-w.offsetLeft-20,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
 function init(){el=document.createElement('dialog');el.id='nf-room';el.setAttribute('aria-labelledby','nf-title');
  el.innerHTML='<header class="nf-head"><h2 id="nf-title">노트 디자인</h2><button type="button" data-nf-close aria-label="닫기">✕</button></header><div class="nf-show" role="img" aria-label="고른 디자인으로 미리 본 요점, 일지, 암기, 첫 화면">'+show()+'</div><div class="nf-body"><div><p class="nf-sec">지금 공책<b id="nf-now"></b></p><h3>다이어리</h3><div class="nf-kinds" role="group" aria-label="다이어리"></div><div class="nf-crays" role="group" aria-label="크레파스 그림" hidden></div><h3>글씨체</h3><div class="nf-pick" role="group" aria-label="글씨체">'+suits.map(([k,n])=>'<button type="button" data-nf="'+k+'" aria-pressed="false" style="--nf-p:nf-p-'+k+'"><b aria-hidden="true">가정법</b><span>'+n+'</span></button>').join('')+'</div><label class="nf-more">다른 글꼴<select id="na-font">'+fontOptions('editorial')+'</select></label><h3 class="nf-own">표지 색</h3><div class="nf-cover" role="group" aria-label="표지 색">'+colors.map(c=>'<button type="button" data-cover="'+c+'" aria-label="'+c+'" aria-pressed="false"><i style="--sw:'+c+'"></i></button>').join('')+'</div><button type="button" class="nf-link" data-nf-cover>표지 그림 · 표지 글씨 바꾸기</button><h3>속지</h3><div class="nf-paper" role="group" aria-label="속지">'+papers.map(([k,n])=>'<button type="button" data-paper="'+k+'" aria-pressed="false"><i></i><span>'+n+'</span></button>').join('')+'</div><h3 id="nf-subj-title">공책 이름</h3><div id="nf-subj"></div><p class="nf-sec">모든 공책</p><h3>색 테마</h3><div id="nf-theme"></div><p class="nf-note nf-kind-note">다이어리를 고른 공책은 제 색을 쓰고, 색 테마는 다크와 블랙만 따라가요.</p><h3>글씨 크기</h3><div id="nf-size"></div><h3>앱 이름</h3><div id="nf-name"></div><h3>첫 화면과 책장 글꼴</h3><div id="nf-font"></div><p class="nf-note">모든 공책에 적용되는 설정은 이 기기에만 저장돼요.</p></div></div>';
  $('app-shell').append(el);
  // index.html 의 화면 꾸미기 조각을 제자리로 옮긴다. 고르고 저장하는 일은 거기 prefsUi 가 그대로 한다.
  for(const [to,part] of [['nf-theme','pf-theme'],['nf-size','pf-size'],['nf-name','pf-name-row'],['nf-font','pf-font'],['nf-subj','pf-subj-row']])$(to).append($(part));$('look-parts').remove();
  // 앱 이름과 첫 화면 글꼴은 첫 화면 그림으로 넘겨 바로 보여 준다
  $('pf-name').addEventListener('input',app);$('pf-name').addEventListener('focus',()=>look('start'));$('pf-font').addEventListener('click',()=>look('start'));
  for(const k of ['pf-name','pf-subj'])$(k).addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.target.blur();$(k+'-save').click()}});
  $('na-font').addEventListener('change',e=>put('interior',e.target.value));
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
   if('nfClose' in d)el.close();else if('nfCover' in d){el.close();open(current())}
   else if(d.kindPick!==undefined)choose(d.kindPick);else if(d.crayPick)choose('crayon',d.crayPick);else if(d.nf)put('interior',d.nf);else if(d.cover)put('color',d.cover);
   else if(d.paper){put('paper',d.paper);look(d.paper==='corn'?'card':'memo')}});
  // 이 화면이 열려 있는 동안 알림 글이 뒤에 가리지 않게 안으로 데려온다
  el.addEventListener('close',()=>{document.body.append($('toast'));$('nf-open').focus()})}
 const app=()=>{$('nf-app').textContent=$('pf-name').value.trim()||'NOAH NOTE'};
 function sync(v){if(!el)return;const own=v.name===current()?'공책 이름':'과목 이름';$('nf-subj-title').textContent=own;$('pf-subj').setAttribute('aria-label',own);$('nf-now').textContent=v.name||current();$('na-font').value=v.interior;const on=(a,x)=>el.querySelectorAll('['+a+']').forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute(a)===x)));on('data-nf',v.interior);on('data-cover',v.custom?'':v.color);on('data-paper',v.paper);
  // 직접 꾸민 표지는 색이 그림에 맞춰져 있어 표지 그림 화면에서 바꾼다
  const c=q('.nf-cover',el);c.hidden=!!v.custom||!!v.kind;q('.nf-own',el).hidden=q('.nf-link',el).hidden=!!v.kind;q('.nf-kind-note',el).hidden=!v.kind;on('data-kind-pick',v.kind||'');on('data-cray-pick',v.pic||'서양배');q('.nf-crays',el).hidden=v.kind!=='crayon'}
 // 표지와 크레파스 그림은 화면을 열 때 그린다. 그림 파일은 크기가 커서 그때 받는다.
 const fill=()=>{q('.nf-kinds',el).innerHTML=kinds();q('.nf-crays',el).innerHTML=pics()};
 const mini=()=>{const h=q('.nf-home',el);h.innerHTML='<div class="kh">'+(window.NoahKind?.hero()||'<p>오늘의 학습</p>')+'</div><p>'+($('cs-preview').innerHTML)+'</p><b>학습 시작</b>'}
 return{init,sync,fresh(){if(el?.open){fill();sync(get(current()))}},open(){if(!current())return;prefsUi();app();sync(get(current()));el.append($('toast'));window.NoahDiary?.fonts();window.kpFonts?.();fill();mini();void NoahCover.crayArt().then(()=>{if(el.open)fill()});el.showModal();const on=q('.nf-kinds [aria-pressed=true]',el);on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-20;q('.nf-body',el).scrollTop=0}}})();
function syncTabs(){const nav=$('na-tabs');if(!nav)return;const tab=q('.panel.active')?.id?.replace('panel-','');let active=tab==='memo'?($('panel-memo').dataset.view==='favorite'?'memo':$('panel-memo').dataset.view):tab;const row=$('na-study'),study=studies.some(x=>x[0]===active);if(study)lastStudy=active;
 row.hidden=!study;if(study&&row.parentElement!==q('.panel.active'))q('.panel.active').prepend(row);
 for(const b of [...nav.children,...row.children]){const k=b.dataset.naTab;b.setAttribute('aria-selected',String(k===active||(k==='study'&&study)))}}
function init(){if($('na-dialog'))return;dlg=document.createElement('dialog');dlg.id='na-dialog';dlg.className='na-dialog';document.body.append(dlg);
// 키보드가 올라와 화면이 줄어도 이름칸이 버튼 줄 뒤로 숨지 않게
const keepName=()=>{const a=document.activeElement;if(dlg.open&&dlg.classList.contains('na-new')&&a?.name==='name')a.scrollIntoView({block:'center'})};window.visualViewport?.addEventListener('resize',keepName);dlg.addEventListener('focusin',()=>setTimeout(keepName,60));
dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-na-close'))close();else if(b.hasAttribute('data-na-more')){const m=q('.nw-more',dlg);m.hidden=!m.hidden;const on=!m.hidden;b.setAttribute('aria-expanded',String(on));b.textContent=on?'표지 고르기':'색 · 속지';q('.nw-title',dlg).textContent=on?'색과 속지를 골라요':'표지를 골라요';q('.nw-shelves',dlg).hidden=on;q('.nw-one',dlg).hidden=!on;refresh();dlg.scrollTop=0}else if(b.dataset.naDesign!==undefined){draft.design=+b.dataset.naDesign;draft.color=designs[draft.design][1];refresh()}else if(b.dataset.naColor){draft.color=b.dataset.naColor;refresh()}});dlg.addEventListener('input',e=>{const t=e.target;if(!t.name)return;draft[t.name]=t.type==='range'?+t.value:t.value;if(t.name==='exam')t.parentNode.classList.toggle('on',!!t.value);q('.na-error',dlg).textContent='';if(t.type==='range')t.previousElementSibling.value=t.value;refresh()});dlg.addEventListener('submit',e=>{e.preventDefault();const name=draft.name.trim(),subject=editing===null?name:draft.subject.trim(),err=q('.na-error',dlg);if(!subject||!name){err.textContent='공책 이름을 적어 주세요.';q('[name=name]',dlg).focus();err.scrollIntoView({block:'nearest'});return}if(editing===null&&Object.hasOwn(allSubjects,subject)){err.textContent='같은 이름의 공책이 있어요.';q('[name=name]',dlg).focus();err.scrollIntoView({block:'nearest'});return}if(!save(subject,{...draft,name,solo:editing===null||draft.solo})){err.textContent='디자인 저장에 실패했습니다.';return}close();if(editing===null){$('new-subject-input').value=subject;$('new-subject-btn').click();if(currentSubject===subject&&takeExam(draft.exam))void saveData();animateBook(subject)}else{apply();renderSubjectList()}});
const nav=document.createElement('nav');nav.id='na-tabs';nav.setAttribute('aria-label','공책 색인');nav.setAttribute('role','tablist');nav.innerHTML=tabs.map(([key,label,color])=>'<button role="tab" type="button" data-na-tab="'+key+'" style="--na-tab:'+color+'">'+(key==='scaninput'?'<i aria-hidden="true"></i>':'')+label+'</button>').join('');
const row=document.createElement('div');row.id='na-study';row.setAttribute('role','tablist');row.setAttribute('aria-label','학습');row.innerHTML=studies.map(([key,label,color])=>'<button role="tab" type="button" data-na-tab="'+key+'" style="--na-mark:'+color+'"><span>'+label+'</span></button>').join('');q('#panel-review').prepend(row);
q('#app-shell .top').after(nav);const pick=e=>{const b=e.target.closest('button[data-na-tab]');if(!b)return;const k=b.dataset.naTab==='study'?lastStudy:b.dataset.naTab;if(['note','memo','wrong','journal'].includes(k)){const t=q('.tabs [data-tab=memo]');t.dataset.next=k;t.click();delete t.dataset.next;/* 곧 다른 보기로 바뀌므로 보던 보기를 한 번 더 그리지 않는다 (v20261229-G) */q('.list-toggle-btn[data-listview='+k+']').click()}else{q('.tab-btn[data-tab='+k+']').click()}syncTabs();window.nnMove?.(k==='journal'?$('journal-area'):q('.panel.active'))};nav.addEventListener('click',pick);row.addEventListener('click',pick);
const settings=$('panel-settings');const block=document.createElement('section');block.className='na-appearance';block.innerHTML='<h3>노트 디자인</h3><button type="button" id="nf-open"><i aria-hidden="true">가</i><span>노트와 화면 꾸미기<small>다이어리 · 글씨체 · 속지 · 색 테마 · 앱 이름</small></span></button><button type="button" id="na-edit-cover">표지 · 공책 이름 설정</button>';$('settings-search').after(block);$('settings-search').addEventListener('input',e=>{const query=e.target.value.toLowerCase().replace(/\s/g,'');block.hidden=!('노트와화면꾸미기앱이름과목이름첫화면책장노트디자인다이어리스물일곱올하루한장여행길꽃밭크레파스공책디자인표지공책이름설정색테마화이트기존다크블랙크림블루그린핑크속지글꼴글씨체속지종류표지색글씨크기'.includes(query));if(!block.hidden)$('settings-empty').hidden=true});$('na-edit-cover').onclick=()=>open(current());$('nf-open').onclick=()=>room.open();room.init();
const hero=q('#cover-screen .cover-inner');const book=document.createElement('div');book.className='na-intro-book';book.innerHTML=cover(normalize({design:7,name:'NOAH',color:'#324a3d'}),'N O T E');hero.prepend(book);
const create=document.createElement('button');create.type='button';create.id='na-create';create.textContent='공책 새로 만들기';$('rescue').before(create);create.addEventListener('click',()=>open());
const first=document.createElement('div');first.className='na-first';first.setAttribute('aria-hidden','true');first.innerHTML=[6,8,7].map(i=>cover(normalize({design:i,color:designs[i][1],name:' '}),' ')).join('')+'<b>내 공책</b>';create.before(first);
function decorate(){if(!$('subject-list'))return;for(const row of document.querySelectorAll('#subject-list .subject-row')){if(q('.na-book,.nc-bk,.nk-bk',row))continue;const n=row.dataset.name,v=get(n),old=q('.v-book',row);if(old){const holder=document.createElement('span');holder.className='na-shelf-cover';holder.innerHTML=cover(v,n);old.replaceWith(holder)}const label=q('.subject-row-name',row);if(label)label.textContent=v.name||n} }
new MutationObserver(decorate).observe($('subject-list'),{childList:true,subtree:true});decorate();
// 꾸민 표지의 그림은 IndexedDB 에서 조금 늦게 온다. 오면 책장과 머리글을 다시 그린다.
window.NoahCover?.ready.then(()=>{for(const old of document.querySelectorAll('#subject-list .na-shelf-cover'))if(q('.nc-bk',old)){const n=old.closest('.subject-row').dataset.name;old.innerHTML=cover(get(n),n)}apply()});
// 크레파스 다이어리를 쓰는 공책이 있을 때만 그림 파일을 받아 표지와 화면에 채운다
if(Object.values(read()).some(v=>v?.kind==='crayon'))void window.NoahCover?.crayArt().then(()=>{for(const old of document.querySelectorAll('#subject-list .na-shelf-cover')){const n=old.closest('.subject-row').dataset.name,v=get(n);if(v.kind==='crayon')old.innerHTML=cover(v,n)}apply()});
new MutationObserver(()=>{apply();}).observe($('app-shell'),{attributes:true,attributeFilter:['style']});document.addEventListener('click',e=>{if(e.target.closest('.tab-btn,.list-toggle-btn,#note-fav-chip'))queueMicrotask(syncTabs);if(e.target.closest('#subject-list .subject-row')&&!e.target.closest('.subject-del-btn'))queueMicrotask(()=>{apply();animateBook(current())})});
apply();
}
init();
})();

/* Study diary — independent planner fields in the existing notebook graph. */
(()=>{
'use strict';
const modes={month:['월간','클래식','스크랩북','보태니컬'],week:['주간','체크리스트','시간표','주간 일기'],day:['일간','스터디 플래너','불렛 저널','감성 기록']};
const dayNames=['월','화','수','목','금','토','일'];
const patterns={gingham:'체크',stripe:'스트라이프',dots:'도트',solid:'무지'};
const colors={sage:'#a8b89a',lilac:'#c5b5d7',peach:'#e5b99f',blue:'#adc4d4',butter:'#e8d29a',rose:'#d8a7a9'};
const stamps={star:['✦','잘했어요'],check:['✓','완료'],heart:['♡','기억하기'],exam:['✎','시험'],book:['▤','공부'],focus:['◎','집중'],rest:['☕','휴식']};
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dstr=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const date=s=>new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10),12);
const shift=(s,n)=>{const d=date(s);d.setDate(d.getDate()+n);return dstr(d)};
const week=s=>shift(s,-((date(s).getDay()+6)%7));
const month=s=>s.slice(0,7)+'-01';
const key=(m,d)=>m+':'+(m==='month'?month(d):m==='week'?week(d):d);
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=()=>crypto.randomUUID();
const array=x=>Array.isArray(x)?x:[];
const text=(x,n=1000)=>typeof x==='string'?x.slice(0,n):'';
const record=(m,d)=>drafts.get(key(m,d))?.value||data?.studyDiary?.[key(m,d)]||{};
const row=(label,value,attrs='')=>'<label class="sd-field"><span>'+E(label)+'</span><input '+attrs+' value="'+E(value)+'" maxlength="240"></label>';
const textarea=(label,value,attrs='')=>'<label class="sd-field"><span>'+E(label)+'</span><textarea '+attrs+' maxlength="2000" rows="3">'+E(value)+'</textarea></label>';
const btn=(action,label,cls='',extra='')=>'<button type="button" class="'+cls+'" data-sd="'+action+'" '+extra+'>'+E(label)+'</button>';
let mode='day',selected=null,owner=null,book=null,host=null,legacy=null,layoutPicker=false,decorate=false,wizard=null,saving=false,status='',dirty=false;
let drafts=new Map();const bookDrafts=new WeakMap();let unsavedBooks=new Set();
function draftFor(k){if(!drafts.has(k)){const r=data?.studyDiary?.[k]||{};drafts.set(k,{base:JSON.stringify(r),value:clone(r),dirty:false});}return drafts.get(k);}
function page(){return draftFor(key(mode,selected));}
function change(fn){if(saving)return;const v=page();fn(v.value);v.dirty=true;dirty=true;status='저장 대기 중';unsavedBooks.add(owner);updateStatus();}
function updateStatus(){if(!host)return;const s=host.querySelector('#sd-status');if(s)s.textContent=status||(dirty?'저장 대기 중':'');const b=host.querySelector('[data-sd=save]');if(b)b.disabled=saving||!dirty;}
function layout(){if(globalThis.NoahPaper?.on)return 'A';const val=page().value.layout||drafts.get('pref:'+mode)?.value.layout||data.studyDiary?.['pref:'+mode]?.layout;return ['A','B','C'].includes(val)?val:'A';}
function tape(v){const p=patterns[v.pattern]?v.pattern:'gingham',c=colors[v.color]||colors.sage;return '<i aria-hidden="true" class="sd-tape '+p+'" style="--tape:'+c+'"></i>'}
function cards(label,content,v,extra=''){return '<section class="sd-card '+extra+'">'+tape(v)+'<h3>'+label+'</h3>'+content+'</section>';}
function tasks(v,label='할 일',filter=null){const all=array(v.tasks);const list=filter?all.filter(filter):all;return '<section class="sd-tasks"><h3>'+E(label)+'</h3>'+list.map(t=>'<div class="sd-task"><label><input type="checkbox" data-task="'+E(t.id)+'" '+(t.done?'checked':'')+'><span class="'+(t.done?'done':'')+'">'+E(t.title)+'</span></label>'+btn('task-remove','×','sd-remove','aria-label="할 일 삭제" data-id="'+E(t.id)+'"')+'</div>').join('')+'<form class="sd-add" data-form="task"><input aria-label="'+E(label)+' 추가" name="title" maxlength="180" placeholder="할 일 추가"><button type="submit" aria-label="할 일 추가">+</button></form></section>';}
function eventRows(v){return array(v.events).filter(t=>!t.routineId&&!t.routineSkip).map(t=>'<div class="sd-event"><span>'+E(t.day||(t.time&&t.duration? t.time+'–'+clock(timeMins(t.time)+Number(t.duration)):t.time)||'')+'</span><span>'+E(t.title)+'</span>'+btn('event-remove','×','sd-remove','aria-label="일정 삭제" data-id="'+E(t.id)+'"')+'</div>').join('')}
function addEvent(m){return '<form class="sd-add sd-add-event" data-form="event"><input name="when" '+(m==='day'?'class="t24" readonly aria-label="시간" placeholder="시각"':'type="date" aria-label="날짜" value="'+selected+'"')+' required><input name="title" aria-label="일정 내용" placeholder="일정 추가" maxlength="120" required><button type="submit">+</button></form>'}
function periodEvents(v){return eventRows(v)+addEvent(mode);}
function linkedEvents(d){return ['month','week'].flatMap(m=>array(record(m,d).events).filter(x=>x.day===d))}
function stats(d){const counts=Object.values(data.history?.[d]||{}).reduce((a,r)=>({done:a.done+(Number(r?.done)||0),correct:a.correct+(Number(r?.correct)||0)}),{done:0,correct:0});const minutes=Object.values(data.arkFocus||{}).filter(x=>x?.day===d).reduce((a,x)=>a+(Number(x.minutes)||0),0);return {...counts,minutes};}
function decorations(v,slot){return '<div class="sd-stamps" aria-label="스티커 '+(slot==='top'?'위':'아래')+'">'+array(v.stickers).filter(s=>s.slot===slot&&stamps[s.kind]).map(s=>'<span class="sd-stamp" style="--stamp:'+ (colors[s.color]||colors.sage)+'"><span>'+stamps[s.kind][0]+'</span><small>'+stamps[s.kind][1]+'</small>'+(decorate?btn('sticker-move','↕','sd-stamp-action','data-id="'+E(s.id)+'" aria-label="스티커 위치 이동"')+btn('sticker-remove','×','sd-stamp-action','data-id="'+E(s.id)+'" aria-label="스티커 제거"'):'')+'</span>').join('')+'</div>';}
function monthView(v,l){
 const first=month(selected),dt=date(first),offset=(dt.getDay()+6)%7,days=new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate();
 let html='<div class="sd-calendar">'+dayNames.map(x=>'<b>'+x+'</b>').join('');for(let i=0;i<offset;i++)html+='<span class="sd-blank"></span>';
 for(let i=1;i<=days;i++){const d=shift(first,i-1),r=record('day',d),events=[...array(v.events).filter(x=>x.day===d),...array(record('week',d).events).filter(x=>x.day===d),...effectiveEvents(d,r)],cnt=array(r.tasks).length,proof=dayCards(d),m=stats(d).minutes;html+=btn('date',i,'sd-cell'+(proof.length?' proof':'')+(proof.some(c=>c.run===arriving)?' wait':'')+(d===selected?' selected':'')+(d===todayStr()?' today':''),'data-date="'+d+'" aria-label="'+(date(d).getMonth()+1)+'월 '+i+'일'+(m?' 공부 '+spanText(m):'')+(proof.length?' 인증 '+proof.length+'장':'')+(events.length?' 일정 '+events.length+'개':'')+(cnt?' 할 일 '+cnt+'개':'')+'"').replace('>'+i+'</button>',()=>'><span class="n">'+i+'</span>'+dayPile(proof)+(m?'<b class="sum" data-m="'+m+'">'+shortTime(m)+'</b>':events.length||cnt||jrHas(data.journal?.[d])?'<i class="dot"></i>':'')+'</button>');}
 html+='</div>'+monthCards(first,days);
 const goal=cards('월간 목표',tasks(v,'목표')+textarea('이달의 메모',v.memo,'data-field="memo"'),v,'sd-goals');
 const events=cards('시험 · 일정',periodEvents(v),v,'sd-events');
 const habit=cards('학습 습관',habitView(v,first,days),v,'sd-habits');
 return html+(l==='A'?goal+events:l==='B'?'<div class="sd-pair">'+goal+events+'</div>':habit+'<div class="sd-pair">'+goal+events+'</div>');
}
function habitView(v,start,count){const done=Array.from({length:count},(_,i)=>shift(start,i)).filter(d=>stats(d).done>0||stats(d).minutes>0).length;return '<div class="sd-habit-grid">'+Array.from({length:count},(_,i)=>{const d=shift(start,i),s=stats(d);return '<span class="'+(s.done||s.minutes?'marked':'')+'" title="'+d+'">'+(count>7?i+1:dayNames[i])+'</span>'}).join('')+'</div><small>학습 기록이 있는 날 '+done+'/'+count+'일</small>'}
function weekView(v,l){
 if(l==='A')return weekPaper(v);
 const first=week(selected),ds=Array.from({length:7},(_,i)=>shift(first,i));
 const rows=ds.map((d,i)=>{const r=record('day',d),ts=array(r.tasks),events=[...effectiveEvents(d,r),...linkedEvents(d)];return '<div class="sd-week-row">'+btn('date',dayNames[i]+' '+date(d).getDate(),'sd-week-day','data-date="'+d+'"')+'<div>'+ (ts.length?ts.slice(0,5).map(t=>'<div class="sd-week-task">'+(t.done?'✓':'□')+' '+E(t.title)+'</div>').join(''):'<small>계획 추가</small>')+(l==='C'&&r.memo?'<p>'+E(r.memo)+'</p>':'')+events.slice(0,2).map(x=>'<small>'+E(x.time||'')+' '+E(x.title)+'</small>').join('')+'</div></div>'}).join('');
 const blocks='<div class="sd-week-times"><div></div>'+ds.map((d,i)=>btn('date',dayNames[i]+' '+date(d).getDate(),'sd-time-day','data-date="'+d+'"')).join('')+Array.from({length:15},(_,i)=>{const h=String(i+8).padStart(2,'0');return '<span class="sd-hour">'+h+':00</span>'+ds.map(d=>'<button type="button" class="sd-time-cell" data-sd="date" data-date="'+d+'" aria-label="'+d+' '+h+'시">'+effectiveEvents(d).filter(t=>eventInHour(t,h)).map(t=>'<small>'+E(t.title)+'</small>').join('')+'</button>').join('')}).join('')+'</div>';
 const goal=cards('이번 주 목표',tasks(v,'목표')+periodEvents(v),v);
 const memo=cards('주간 회고',textarea('기록',v.memo,'data-field="memo"')+habitView(v,first,7),v);
 return l==='B'?goal+blocks+memo:'<div class="sd-week-list diary">'+rows+'</div><div class="sd-pair">'+goal+memo+'</div>';
}
const routineKinds={life:['생활','#dce4ec','gingham','▣'],study:['공부','#e8d29a','stripe','✎'],rest:['휴식','#d7e4d2','dots','☕'],special:['특별 일정','#e4d9ed','solid','✦']};
let routineEdit=null,routineSelected=null;
const routineList=()=>array((drafts.get('pref:routines')?.value||data?.studyDiary?.['pref:routines'])?.events).filter(r=>r&&typeof r.id==='string'&&typeof r.title==='string');
const rDuration=r=>Math.max(15,Math.min(1440,Number(r.duration)||30));
function routineOccurs(r,d){const wd=date(d).getDay();return d>=(r.since||'0000-00-00')&&(r.repeat==='daily'||(r.repeat==='weekdays'&&wd>=1&&wd<=5)||(r.repeat==='weekends'&&(wd===0||wd===6))||(r.repeat==='custom'&&array(r.days).includes(wd)));}
function instance(r,d,time=r.time){return {id:'routine:'+r.id+':'+d,title:r.title,time,duration:rDuration(r),kind:r.kind,color:r.color,pattern:r.pattern,routineId:r.id,locked:!!r.locked};}
function effectiveEvents(d,v=record('day',d)){const raw=array(v.events),seen=new Set(raw.map(x=>x.id));return [...raw.filter(x=>!x.routineSkip),...routineList().filter(r=>routineOccurs(r,d)).map(r=>instance(r,d)).filter(r=>!seen.has(r.id))];}
function routineStyle(r){const k=routineKinds[r.kind]||routineKinds.life;return ' style="--rt-color:'+(/^#[0-9a-f]{6}$/i.test(r.color||'')?r.color:k[1])+'" data-pattern="'+(patterns[r.pattern]?r.pattern:k[2])+'"';}
const routineIcon=r=>(routineKinds[r.kind]||routineKinds.life)[3];
function routineOptions(list,val){return Object.entries(list).map(([k,n])=>'<option value="'+E(k)+'" '+(k===val?'selected':'')+'>'+E(Array.isArray(n)?n[0]:n)+'</option>').join('');}
function routineForm(){if(!routineEdit)return '';const r=routineEdit;return '<form class="sd-routine-form" data-form="routine"><h3>'+(r.id?'루틴 수정':'새 루틴')+'</h3><label>이름<input name="title" required maxlength="80" value="'+E(r.title||'')+'" placeholder="예: 출근, 토익 공부"></label><div class="sd-routine-fields"><label>기본 시작<input class="t24" readonly name="time" aria-label="시작 시각" value="'+E(r.time||'09:00')+'"></label><label>소요 시간(분)<input type="number" name="duration" min="15" max="1440" step="5" required value="'+rDuration(r)+'"></label><label>종류<select name="kind">'+routineOptions(routineKinds,r.kind||'life')+'</select></label><label>색상<input name="color" type="color" value="'+E(r.color||'#dce4ec')+'"></label><label>무늬<select name="pattern">'+routineOptions(patterns,r.pattern||'gingham')+'</select></label><label>반복<select name="repeat">'+routineOptions({none:'직접 배치',daily:'매일',weekdays:'평일',weekends:'주말',custom:'요일 선택'},r.repeat||'none')+'</select></label></div><fieldset><legend>반복 요일 (요일 선택 시)</legend><div class="sd-routine-days">'+[1,2,3,4,5,6,0].map((n,i)=>'<label><input type="checkbox" name="days" value="'+n+'" '+(array(r.days).includes(n)?'checked':'')+'>'+dayNames[i]+'</label>').join('')+'</div></fieldset><label>프리셋 이름 (선택)<input name="preset" maxlength="40" value="'+E(r.preset||'')+'" placeholder="예: 출근하는 날"></label><label class="sd-rt-lock"><input type="checkbox" name="locked" '+(r.locked?'checked':'')+'> 시간 고정</label><div class="sd-controls">'+btn('routine-cancel','취소')+(r.id?btn('routine-delete','보관함에서 삭제'):'')+'<button type="submit" class="sd-primary">루틴 저장</button></div></form>';}
function routineShelf(){const list=routineList().filter(r=>!r.sleep),presets=[...new Set(list.map(r=>r.preset).filter(Boolean))];return '<section class="sd-routine-shelf"><div class="sd-rt-heading"><h3>루틴 보관함</h3>'+btn('routine-new','+ 루틴')+'</div><div class="sd-rt-tray">'+list.map(r=>'<div class="sd-rt-tile"'+routineStyle(r)+'><button type="button" class="sd-rt-grab" data-rt-drag="template" data-id="'+E(r.id)+'" data-sd="routine-select" aria-pressed="'+(routineSelected===r.id)+'">'+routineIcon(r)+' '+E(r.title)+'<small>'+rDuration(r)+'분'+(r.repeat!=='none'?' · 반복':'')+'</small></button>'+btn('routine-edit','⋯','sd-rt-edit','data-id="'+E(r.id)+'" aria-label="'+E(r.title)+' 수정"')+'</div>').join('')+'</div>'+(list.length?'<small>블록을 끌거나 눌러 시간표에 배치하세요.</small>':'<small>자주 하는 일을 등록하면 시간표에 붙일 수 있어요.</small>')+(presets.length?'<form data-form="routine-preset" class="sd-add"><select name="preset" aria-label="루틴 프리셋">'+presets.map(p=>'<option>'+E(p)+'</option>').join('')+'</select><button type="submit">오늘에 적용</button></form>':'')+routineForm()+'</section>';}
function timeline(v){const events=effectiveEvents(selected,v).filter(r=>Number.isFinite(timeMins(r.time))).sort((a,b)=>timeMins(a.time)-timeMins(b.time));const items=[];let group=[],end=0;function flush(){const lanes=[];for(const e of group){let i=lanes.findIndex(n=>n<=timeMins(e.time));if(i<0)i=lanes.length;lanes[i]=timeMins(e.time)+Math.max(15,Number(e.duration)||60);items.push({e,lane:i,group});}group.lanes=lanes.length;group=[];}for(const e of events){const start=timeMins(e.time);if(group.length&&start>=end){flush();end=0;}group.push(e);end=Math.max(end,start+Math.max(15,Number(e.duration)||60));}if(group.length)flush();
 const grid='<div class="sd-rt-clock">'+Array.from({length:24},(_,h)=>'<span style="top:'+h/24*100+'%">'+clock(h*60)+'</span>').join('')+'</div><div class="sd-rt-track" data-rt-track>'+Array.from({length:24},(_,h)=>'<button type="button" class="sd-rt-slot" data-sd="routine-slot" data-id="'+h*60+'" aria-label="'+clock(h*60)+' 배치"></button>').join('')+items.map(({e,lane,group})=>{const start=timeMins(e.time),dur=Math.min(1440-start,Math.max(15,Number(e.duration)||60));return '<div class="sd-rt-event '+(e.routineId?'routine':'manual')+'"'+routineStyle(e).replace('style="','style="--rt-top:'+start/1440*100+'%;--rt-height:'+dur/1440*100+'%;--rt-left:'+lane/group.lanes*100+'%;--rt-width:'+100/group.lanes+'%;')+'><button type="button" data-sd="routine-event" data-id="'+E(e.id)+'" '+(e.routineId&&!e.locked?'data-rt-drag="event"':'')+' class="sd-rt-event-title">'+(e.locked?'🔒 ':'')+E(e.title)+' <small>'+E(e.time)+'</small></button>'+(e.routineId&&!e.locked?'<button type="button" class="sd-rt-resize" data-rt-drag="resize" data-id="'+E(e.id)+'" aria-label="'+E(e.title)+' 시간 길이 조절"></button>':'')+'</div>';}).join('')+'</div>';
 return '<section class="sd-timeline"><h3>시간표</h3>'+routineShelf()+(routineSelected?'<form class="sd-add" data-form="routine-place"><input class="t24" readonly name="time" aria-label="시작 시각" value="'+E(routineList().find(r=>r.id===routineSelected)?.time||'09:00')+'"><button type="submit">선택 루틴 배치</button>'+btn('routine-deselect','취소')+'</form>':'')+'<div class="sd-rt-board">'+grid+'</div><div class="sd-rt-placed">'+events.filter(e=>e.routineId).map(e=>btn('routine-event',e.time+' · '+e.title+(e.locked?' · 고정':''),'','data-id="'+E(e.id)+'"')).join('')+'</div>'+eventRows(v)+addEvent('day')+'</section>';}
function routinePlace(r,minute,existing=null,resize=false){if(!r||!Number.isFinite(minute))return;let duration=resize?Math.max(15,Math.min(1440-timeMins(r.time),minute-timeMins(r.time))):rDuration(r);let start=resize?timeMins(r.time):minute;if(start<0||start+duration>1440){status='자정을 넘지 않게 시간을 선택해 주세요.';updateStatus();return;}if(effectiveEvents(selected).some(e=>e.id!==existing?.id&&Number.isFinite(timeMins(e.time))&&start<timeMins(e.time)+(Number(e.duration)||60)&&start+duration>timeMins(e.time))){status='이미 일정이 있는 시간이에요. 다른 시간을 선택해 주세요.';updateStatus();return;}
 const item=existing?{...existing,time:clock(start),duration}:instance(r,selected,clock(start));if(!existing){const base=effectiveEvents(selected).find(e=>e.id===item.id);if(base){status='이미 오늘에 배치된 루틴이에요.';updateStatus();return;}}planChange(key('day',selected),v=>{v.events=[...array(v.events).filter(e=>e.id!==item.id),item];});routineSelected=null;render();void save();}
function routineEventEdit(id){const r=effectiveEvents(selected).find(x=>x.id===id);if(!r)return;if(!r.routineId){status='일반 일정은 아래 일정 목록에서 관리할 수 있어요.';updateStatus();return;}const old=host.querySelector('.sd-rt-instance');old?.remove();const el=document.createElement('form');el.className='sd-routine-form sd-rt-instance';el.dataset.form='routine-instance';el.dataset.id=id;el.innerHTML='<h3>'+E(r.title)+'</h3><label>시작 시간<input class="t24" readonly name="time" value="'+E(r.time)+'" '+(r.locked?'disabled':'')+'></label><label>소요 시간 (분)<input name="duration" type="number" min="15" max="1440" step="5" required value="'+rDuration(r)+'" '+(r.locked?'disabled':'')+'></label><label class="sd-rt-lock"><input type="checkbox" name="locked" '+(r.locked?'checked':'')+'> 시간 고정</label><div class="sd-controls">'+btn('routine-event-cancel','취소')+btn('routine-event-remove','오늘만 제거','','data-id="'+E(id)+'"')+'<button type="submit" class="sd-primary">적용</button></div>';host.querySelector('.sd-routine-shelf').after(el);el.scrollIntoView({block:'nearest'});}
function routineClick(a,id){if(a==='routine-new'){routineEdit={};}else if(a==='routine-edit'){routineEdit={...routineList().find(r=>r.id===id)};}else if(a==='routine-cancel'){routineEdit=null;}else if(a==='routine-delete'){if(!routineEdit?.id)return; if(!confirm('보관함에서 삭제할까요? 이미 배치한 일정은 남겨 둡니다.'))return;const r=routineEdit;planChange('pref:routines',v=>v.events=array(v.events).filter(x=>x.id!==r.id));routineEdit=null;routineSelected=null;render();void save();return;}else if(a==='routine-select'){routineSelected=routineSelected===id?null:id;}else if(a==='routine-deselect'){routineSelected=null;}else if(a==='routine-slot'){if(routineSelected)routinePlace(routineList().find(r=>r.id===routineSelected),+id);return;}else if(a==='routine-event'){routineEventEdit(id);return;}else if(a==='routine-event-cancel'){host.querySelector('.sd-rt-instance')?.remove();return;}else if(a==='routine-event-remove'){const r=effectiveEvents(selected).find(x=>x.id===id);if(!r)return;if(r.locked){status='시간 고정을 먼저 해제해 주세요.';updateStatus();return;}planChange(key('day',selected),v=>v.events=[...array(v.events).filter(x=>x.id!==id),{...r,routineSkip:true}]);render();void save();return;}render();}
function routineSubmit(f,fd){const kind=f.dataset.form;if(kind==='routine'){const title=text(fd.get('title'),80).trim(),time=String(fd.get('time')),duration=Number(fd.get('duration')),repeat=String(fd.get('repeat')),days=fd.getAll('days').map(Number);if(!title||!Number.isFinite(timeMins(time))||duration<15||duration%5||timeMins(time)+duration>1440||(repeat==='custom'&&!days.length)){status='시간, 길이 및 반복 요일을 확인해 주세요.';updateStatus();return;}const r={id:routineEdit?.id||uid(),title,time,duration,repeat,days,since:routineEdit?.since||todayStr(),kind:String(fd.get('kind')),color:String(fd.get('color')),pattern:String(fd.get('pattern')),preset:text(fd.get('preset'),40).trim(),locked:fd.has('locked')};planChange('pref:routines',v=>v.events=[...array(v.events).filter(x=>x.id!==r.id),r]);routineEdit=null;render();void save();}else if(kind==='routine-place'){routinePlace(routineList().find(r=>r.id===routineSelected),timeMins(fd.get('time')));}else if(kind==='routine-preset'){let skipped=0;for(const r of routineList().filter(r=>r.preset===fd.get('preset'))){const x=instance(r,selected),start=timeMins(x.time);if(effectiveEvents(selected).some(e=>e.id===x.id||(Number.isFinite(timeMins(e.time))&&start<timeMins(e.time)+(Number(e.duration)||60)&&start+x.duration>timeMins(e.time)))){skipped++;continue;}planChange(key('day',selected),v=>v.events=[...array(v.events).filter(e=>e.id!==x.id),x]);}render();void save();if(skipped)showToast('중복 또는 겹치는 루틴 '+skipped+'개는 건너뛰었어요.');}else if(kind==='routine-instance'){const r=effectiveEvents(selected).find(e=>e.id===f.dataset.id);if(!r)return;const locked=fd.has('locked'),start=r.locked?timeMins(r.time):timeMins(fd.get('time')),duration=r.locked?rDuration(r):Number(fd.get('duration'));if(!Number.isFinite(start)||duration<15||duration%5||start+duration>1440){status='시작 시간과 길이를 확인해 주세요.';updateStatus();return;}if((start!==timeMins(r.time)||duration!==rDuration(r))&&effectiveEvents(selected).some(e=>e.id!==r.id&&Number.isFinite(timeMins(e.time))&&start<timeMins(e.time)+(Number(e.duration)||60)&&start+duration>timeMins(e.time))){status='이미 일정이 있는 시간이에요.';updateStatus();return;}planChange(key('day',selected),v=>v.events=[...array(v.events).filter(e=>e.id!==r.id),{...r,time:clock(start),duration,locked}]);render();void save();}}
function routinePointer(e){const b=e.target.closest('[data-rt-drag]');if(!b||saving||e.button!==0)return;const {rtDrag:type,id}=b.dataset;let moved=false;const sx=e.clientX,sy=e.clientY;let ghost=null;const move=ev=>{if(!moved&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<8)return;if(!moved){moved=true;ghost=document.createElement('div');ghost.className='sd-rt-ghost';ghost.textContent=b.closest('.sd-rt-event')?.innerText||b.innerText;document.body.append(ghost);}ghost.style.left=ev.clientX+12+'px';ghost.style.top=ev.clientY-22+'px';const track=host.querySelector('[data-rt-track]');if(track){const rc=track.getBoundingClientRect();track.classList.toggle('drag-over',ev.clientX>=rc.left&&ev.clientX<=rc.right&&ev.clientY>=rc.top&&ev.clientY<=rc.bottom);}let sc=host.parentElement;while(sc&&sc.scrollHeight<=sc.clientHeight+2)sc=sc.parentElement;const delta=type!=='template'?0:ev.clientY>innerHeight-80?16:ev.clientY<80?-16:0;if(delta){if(sc)sc.scrollBy(0,delta);else window.scrollBy(0,delta);}};const finish=ev=>{document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',finish,true);document.removeEventListener('pointercancel',finish,true);ghost?.remove();const track=host.querySelector('[data-rt-track]');track?.classList.remove('drag-over');if(!moved||ev.type==='pointercancel'||!track)return;const rc=track.getBoundingClientRect();const minute=Math.max(0,Math.min(type==='resize'?1440:1425,Math.round((ev.clientY-rc.top)/rc.height*96)*15));b.addEventListener('click',x=>{x.preventDefault();x.stopPropagation();},{once:true,capture:true});if(ev.clientX<rc.left||ev.clientX>rc.right||ev.clientY<rc.top||ev.clientY>rc.bottom)return;if(type==='template')routinePlace(routineList().find(r=>r.id===id),minute);else {const r=effectiveEvents(selected).find(x=>x.id===id);if(r&&!r.locked)routinePlace(r,minute,r,type==='resize');}};try{b.setPointerCapture(e.pointerId);}catch(_){}document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',finish,true);document.addEventListener('pointercancel',finish,true);}

function oldJournal(){const entry=data.journal?.[selected],has=jrHas(entry);if(!has&&selected>todayStr())return '';return '<section class="sd-card sd-old-journal">'+(has?'<h3>기록</h3><div class="sd-old-text">'+E(entry.text||'')+'</div>'+(noteHasVisual(entry)?'<div class="nv" data-jd="'+selected+'"></div>':''):'')+(selected<=todayStr()?btn('legacy-edit',has?'기록 편집':'사진·손글씨 기록'):'')+'</section>'; }
/* 일간 · 공부 플래너 (v20261224-O)
   비어 있으면 물음 하나, 공부 중이면 지금 할 것 하나와 10분 표, 다 끝내면 한마디.
   화면만 새로 그린다. 할 일·일정·기록은 전과 같은 자리(studyDiary · arkFocus · journal)에서 읽고 쓴다. */
/* 과목마다 형광펜 한 자루 (v20261224-Q) · 초록과 빨강을 뺀 '분홍과 버터' 조합 (v20261225-W) */
const pens=['#f4c0d3','#f8dd90','#b2ccf1','#fbcfaa','#ccbef0','#a9dce0','#e9bfe6','#dcd3c3'];
/* 플래너 버튼 (v20261224-S): 형광펜 자국 위에 작은 그림과 말. 주된 버튼은 'main'. */
const dpIcons={play:'<path d="M7 4.5v15l12-7.5z"/>',check:'<path d="m4.5 12.5 5 5 10-11"/>',pen:'<path d="m4 20 1-4.5L16 4.5l3.5 3.5L8.500 19zM14 6.500l3.500 3.500"/>',plan:'<path d="M4 6h10M4 12h7M4 18h5M18.500 9v9m-4.500-4.500h9"/>',photo:'<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>',later:'<path d="M12 7v5l3.500 2M4.500 12a7.500 7.500 0 1 0 2.500-5.600M4 4v4h4"/>',back:'<path d="m14.500 5-7 7 7 7"/>',share:'<path d="M12 15V4M8 7.500 12 3.500l4 4M6 11H5v9h14v-9h-1"/>',trash:'<path d="M4.500 7h15M9.500 7V4h5v3M6.500 7l1 13h9l1-13M10.500 11v5M13.500 11v5"/>',save:'<path d="M12 4v11M8 11.500l4 4 4-4M5 20h14"/>'};
const dpBtn=(action,label,icon,cls='',extra='')=>'<button type="button" class="dp-btn '+cls+'" data-sd="'+action+'" '+extra+'><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+dpIcons[icon]+'</svg>'+E(label)+'</button>';
let planFresh=0,plannerWrite=null,justDone=null,timing=false,landing=false;const plannerOpen=new Set();
const subjectOf=title=>String(title||'').split(' · ')[0].trim();
/* 과목 색: 공책에 처음 나온 순서대로 하나씩. 공책에 없는 이름은 글자로 정해서 어느 날에 봐도 같다. */
function subjectPens(){const names=[...new Set([...array(data.questions),...array(data.notes)].map(x=>x?.part).filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))];return new Map(names.map((n,i)=>[n,pens[i%pens.length]]));}
/* 다이어리를 고른 공책은 과목 색도 그 다이어리의 색으로 (v20261225-AE) */
const penShow=pen=>{const g=globalThis.NoahKind?.pens();return g?g[Math.max(0,pens.indexOf(pen))%g.length]:pen;};
/* '단어 13개'처럼 개수가 붙은 몫도 원래 할 일과 같은 색으로 (v20261228-V) */
const shareJob=t=>String(t||'').replace(/^(단어|문제|다시 볼 것) \d+개( \d+)?$/,(_,k)=>({단어:'단어 외우기',문제:'문제 풀기'})[k]||'오답 다시 보기');
function penOf(title,map=subjectPens()){title=shareJob(title);const n=subjectOf(title),own=planJobList().find(j=>pens.includes(j.color)&&(j.title===title||j.title===planBase(title)||j.title===n)),pen=own?.color||map.get(n)||planJobs.find(([j])=>j===planBase(n))?.[1]||pens[[...n].reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,7)%pens.length];return penShow(pen);}
const spanText=n=>n>=60?Math.floor(n/60)+'시간'+(n%60?' '+n%60+'분':''):n+'분';
/* 집중 타이머가 남긴 시작·끝 시각. 시각 없이 분만 남은 예전 기록은 합계에만 넣는다. */
function studyRuns(d){const from=new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10)).getTime();return Object.entries(data.arkFocus||{}).flatMap(([id,r])=>array(r?.spans).filter(x=>Array.isArray(x)&&Number.isFinite(x[0])&&Number.isFinite(x[1])).map(([a,b])=>({id,title:text(r.title,180),app:!!r.app,a:Math.max(0,(a-from)/60000),b:Math.min(1440,(b-from)/60000)}))).filter(x=>x.b>x.a).sort((x,y)=>x.a-y.a);}
const studySpans=d=>studyRuns(d).map(x=>[x.a,x.b]);
function plannerTasks(v,d=selected){const map=subjectPens(),ev=effectiveEvents(d,v);return array(v.tasks).map(t=>{t={...t,title:String(t.title??'')};const e=ev.find(x=>x.title===t.title&&Number.isFinite(timeMins(x.time))),start=e?timeMins(e.time):NaN;return {...t,start,end:start+(Number(e?.duration)||60),pen:penOf(t.title,map)};});}
const plannerEmpty=(v,s)=>!array(v.tasks).length&&!array(v.events).some(e=>!e.routineSkip)&&!linkedEvents(selected).length&&!s.minutes&&!String(v.goal||'').trim()&&!String(v.memo||'').trim()&&!Number(v.minutes)&&!Number(v.mood)&&!jrHas(data.journal?.[selected]);
function plannerNow(v){
 const left=plannerTasks(v).filter(t=>!t.done),today=selected===todayStr();if(!left.length)return '';
 const d=new Date(),n=today?d.getHours()*60+d.getMinutes():-1,timed=left.filter(t=>Number.isFinite(t.start)).sort((a,b)=>a.start-b.start);
 const on=timed.find(t=>t.start<=n&&n<t.end),next=timed.find(t=>t.start>n),t=on||next||left.find(t=>!Number.isFinite(t.start))||timed[0];
 const past=selected<todayStr(),label=past?'못 끝낸 것':!today?'처음 할 것':on||!Number.isFinite(t.start)?'지금 할 것':next?'다음 할 것':'아직 남은 것';
 const run=today&&globalThis.Ark?.timer?.get(),mine=run&&run.subject===book,late=today&&!mine&&Number.isFinite(t.start)&&t.start<n-5;
 return '<section class="dp-now" style="--pen:'+t.pen+'">'+dpSign(label,goalText(t.title),Number.isFinite(t.start)?clock(t.start)+' – '+clock(Math.min(1439,t.end)):taskMins(t)?spanText(taskMins(t)):'')+'<div class="dp-acts">'+(today?dpBtn('planner-timer',mine?'타이머 보기':'타이머 열기','play','main','data-id="'+E(t.id)+'"'):'')+dpBtn('planner-done','다 했어요','check','','data-id="'+E(t.id)+'"')+(late?dpBtn('planner-late','미루기','later','','data-id="'+E(t.id)+'"'):'')+'</div></section>';
}
/* 목표 팻말: 못에 끈으로 걸어 둔다. 일간 화면의 '지금 할 것'과 타이머가 같은 팻말을 쓴다 (v20261224-T) */
const goalText=title=>String(title||'').split(' · ').join(' ');
const dpSign=(label,title,sub='')=>'<div class="dp-sign"><svg viewBox="0 0 100 47" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M0 47L50 1L100 47"/></svg><i></i><small>'+E(label)+'</small><strong>'+E(title)+'</strong>'+(sub?'<p>'+E(sub)+'</p>':'')+'</div>';
/* 하루를 한 줄에 하나씩: 이름은 획 위에 펜글씨로 쓰고(글씨 크기는 모든 줄이 같다), 획은 오래 할수록 길다. 연한 획은 계획, 그 위의 진한 획은 공부한 시간이다 (v20261225-V) */
function dayRows(items){
 const did=x=>array(x.runs).reduce((n,r)=>n+r.b-r.a,0),scale=Math.max(60,Math.min(240,...[Math.max(0,...items.filter(x=>!x.rt).map(x=>Math.max(x.b-x.a,did(x))))])),pc=m=>Math.min(66,m/scale*66).toFixed(2)+'%';
 return items.sort((x,y)=>x.at-y.at||x.b-y.b).map((x,i)=>{
  const m=x.b-x.a,name=E(goalText(x.title)),head='<div class="dp-row'+(x.rt?' life':'')+'" style="--i:'+i+(x.pen?';--pen:'+x.pen:'')+'"><span>'+clock(Math.floor(x.at))+'</span><div>';
  if(x.rt)return head+'<i class="plan rt" style="width:'+(m>180?'66%':pc(m*.8))+'"><b>'+name+'</b></i><span class="mins">'+(m>180?clock(x.b%1440)+'까지':spanText(m))+'</span></div></div>';
  let from=0;const real=array(x.runs).map(r=>{const left=from;from+=r.b-r.a;return '<i class="real" data-run="'+E(r.id)+'" style="left:'+pc(left)+';width:'+(Math.min(66,from/scale*66)-Math.min(66,left/scale*66)).toFixed(2)+'%"></i>';}).join('');
  return head+(m>0?'<i class="plan" style="width:'+pc(m)+'"></i>':'')+real+'<em>'+name+'</em>'+(from?'<b class="mins">'+spanText(Math.max(1,Math.round(from)))+'</b>':'<span class="mins">'+spanText(m)+' 계획</span>')+(x.eid?'<button type="button" class="dp-hit" data-sd="quick-edit" data-id="'+E(x.eid)+'" aria-label="'+name+' 고치기"></button>':'')+'</div></div>';
 }).join('');
}
function plannerGrid(v,s){
 const map=subjectPens(),plans=effectiveEvents(selected,v).filter(e=>Number.isFinite(timeMins(e.time))).map(e=>({title:e.title,runs:[],rt:!!e.routineId&&e.kind!=='study',eid:e.routineId?'':array(v.tasks).find(t=>t.title===e.title)?.id||e.id,a:timeMins(e.time),b:Math.min(1440,timeMins(e.time)+Math.max(10,Number(e.duration)||60)),pen:e.routineId&&/^#[0-9a-f]{6}$/i.test(e.color||'')?'color-mix(in srgb,'+e.color+' 65%,#6b675c)':penOf(e.title,map)}));
 /* 공부한 시간은 이름이 같은 계획의 줄에 칠한다. 이름 없이 앱으로 공부한 시간은 그 시각의 계획에, 맞는 계획이 없으면 제 줄에 칠한다 */
 const runs=studyRuns(selected),own=[],over=(p,r)=>Math.min(p.b,r.b)-Math.max(p.a,r.a);
 for(const r of runs){const named=r.title&&!r.app,fit=plans.filter(p=>!p.rt&&(named?p.title===r.title:over(p,r)>0)).sort((x,y)=>over(y,r)-over(x,r))[0],mine=fit||own.find(o=>o.title===(r.title||'공부'));
  if(mine)mine.runs.push(r);else own.push({title:r.title||'공부',a:r.a,b:r.a,at:r.a,runs:[r],pen:r.title?penOf(r.title,map):'#c9c5ba'});}
 /* 계획한 때가 아닌 때에 공부했으면 실제로 시작한 시각을 적는다 */
 for(const p of plans)p.at=p.runs.length&&!p.runs.some(r=>over(p,r)>0)?p.runs[0].a:p.a;
 const known=Math.round(runs.reduce((n,x)=>n+x.b-x.a,0)),all=[...plans.map(p=>p.rt?{...p,pen:''}:p),...own],label='시간표. 계획 '+(plans.map(p=>clock(p.a)+' '+p.title).join(', ')||'없음')+'. 공부한 시간 '+spanText(s.minutes)+'.';
 const goal=Math.max(0,Number(v.minutes)||0),age=Date.now()-planFresh;
 return '<section class="dp-grid'+(age<2500?' fresh" style="--t:'+(250-age)+'ms':'')+'"><div class="dp-head"><h3>시간표</h3><span class="dp-total"><b>'+spanText(s.minutes)+'</b> 공부'+(goal?' / 목표 '+spanText(goal):'')+(s.done?' · 복습 '+s.done+'문제':'')+'</span></div>'+(all.length?'<div role="group" aria-label="'+E(label)+'">'+dayRows(all)+'</div><p class="dp-key">'+(plans.some(x=>x.rt)?'<span><i class="rt"></i>루틴</span>':'')+'<span><i class="plan"></i>계획</span><span><i class="real"></i>공부한 시간</span></p>':'<p class="dp-none">아직 시간을 정한 일이 없어요.</p>')+(s.minutes-known>1?'<small>시각을 모르는 '+spanText(s.minutes-known)+'은 합계에만 있어요.</small>':'')+(selected<todayStr()?'':'<div class="dp-replan">'+dpBtn('wizard','루틴 · 시간대 고치기','plan')+'</div>')+'</section>';
}
function plannerList(v){const list=plannerTasks(v);return '<section class="dp-list"><div class="dp-head"><h3>할 일</h3>'+(list.length?'<span>'+list.length+'개 중 '+list.filter(t=>t.done).length+'개 끝</span>':'')+'</div>'+list.map(t=>'<div class="sd-task" style="--pen:'+t.pen+'"><label><input type="checkbox" data-task="'+E(t.id)+'" '+(t.done?'checked':'')+'><span><span class="'+(t.done?'done':'')+(t.id===justDone?.id&&Date.now()-justDone.at<600?' fresh" style="animation-delay:-'+(Date.now()-justDone.at)+'ms':'')+'">'+(t.title.includes(' · ')?'<b>'+E(subjectOf(t.title))+'</b>'+E(t.title.split(' · ').slice(1).join(' · ')):E(t.title))+'</span></span></label>'+(t.done||Number.isFinite(t.start)?'':'<button type="button" class="dp-mins" data-sd="quick-edit" data-id="'+E(t.id)+'" aria-label="'+E(t.title)+' 걸리는 시간 정하기">'+(taskMins(t)?spanText(taskMins(t)):'얼마나?')+'</button>')+'<label class="dp-time'+(Number.isFinite(t.start)?'':' none')+'"><span>'+(Number.isFinite(t.start)?clock(t.start):'시각')+'</span><input class="t24" readonly data-task-time="'+E(t.id)+'" aria-label="'+E(t.title)+' 시작 시각" value="'+(Number.isFinite(t.start)?clock(t.start):'')+'"></label>'+btn('task-remove','×','sd-remove','aria-label="할 일 삭제" data-id="'+E(t.id)+'"')+'</div>').join('')+'<form class="sd-add" data-form="task"><input aria-label="할 일 추가" name="title" maxlength="180" placeholder="할 일 추가"><button type="button" class="when" data-sd="quick-more">시간 정하기</button><button type="submit" aria-label="할 일 추가">+</button></form></section>';}
/* 필름에는 이날 일지에 이미 넣어 둔 사진·손글씨만 건다. 없으면 필름도 없다. */
function plannerFilm(){const j=data.journal?.[selected],visual=!!j&&noteHasVisual(j),words=String(j?.text||'').trim(),can=selected<=todayStr();if(!visual&&!words)return can?'<div class="dp-photo">'+dpBtn('legacy-edit','사진·손글씨 남기기','photo')+'</div>':'';return '<section class="sd-old-journal dp-keep">'+(visual?'<h3>'+(selected===todayStr()?'오늘의 필름':'이날의 필름')+'</h3><div class="dp-film"><div class="nv" data-jd="'+selected+'"></div></div>':'<h3>기록</h3>')+(words?'<div class="sd-old-text">'+E(j.text)+'</div>':'')+(can?dpBtn('legacy-edit','기록 편집','pen'):'')+'</section>';}
/* 오늘의 사진: 타이머를 시작하고 끝낼 때 찍은 인증샷. 공부 기록에 함께 저장되고, 뺀 것은 그날 쪽의 noShots 에 적는다. */
function dayShots(d,v=record('day',d)){const off=new Set(array(v.noShots));return Object.entries(data.arkFocus||{}).filter(([,r])=>r?.day===d).flatMap(([run,r])=>array(r.att).filter(a=>a&&typeof a.id==='string'&&!off.has(a.id)).map(a=>({...a,run,title:text(r.title,180)}))).sort((a,b)=>(a.at||0)-(b.at||0));}
const hm=ms=>{const d=new Date(ms);return clock(d.getHours()*60+d.getMinutes());};
const shotLabel=a=>(Number.isFinite(a.at)?hm(a.at)+' ':'')+(a.k==='end'?'끝':'시작');
/* 오늘의 공부 인증: 사진이 있는 공부마다 인증 카드 한 장을 사진 모서리로 붙여 둔다. 그림은 저장하지 않고 기록과 사진으로 그때그때 그린다.
   고른 모양만 그날 쪽의 cards 에 적는다. (v20261224-Z) */
const cardPick=(run,v)=>{let k=v.cards?.[run];if(!k)try{k=localStorage.getItem(CARD_KEY);}catch(_){}return cardLook(k).k;};
function plannerShots(v){const runs=Object.entries(dayShots(selected,v).reduce((o,a)=>((o[a.run]||=[]).push(a),o),{}));return runs.length?'<section class="dp-keep dp-shots"><h3>'+(selected===todayStr()?'오늘의 공부 인증':'이날의 공부 인증')+'</h3><div class="'+(runs.length>1?'many':'')+'">'+runs.map(([run,a])=>'<button type="button" data-sd="card" data-id="'+E(run)+'" aria-label="'+E(goalText(a[0].title))+' 인증 카드 열기"><span class="mount'+(run===pasting?' wait':'')+'"><img alt="" data-card="'+E(run)+'" data-kind="'+cardPick(run,v)+'" data-shots="'+E(a.map(x=>x.id).join(' '))+'"><i></i><i></i><i></i><i></i></span></button>').join('')+'</div></section>':'';}
function hydrateShots(root){root.querySelectorAll('img[data-shot]').forEach(img=>attUrl({id:img.dataset.shot}).then(u=>{if(u)img.src=u;else img.parentElement.classList.add('gone');}));}
/* 월간 달력 (v20261224-Z): 인증한 날은 칸에 그날의 마지막 카드가 끼워지고, 아래에 이달의 카드가 날짜 순서로 모두 모인다 */
const dayCards=d=>{const v=record('day',d);return [...new Set(dayShots(d,v).map(a=>a.run))].map(run=>({run,d,kind:cardPick(run,v)}));};
const cardImg=(c,size)=>'<img alt=""'+(c.run===arriving?' class="new"':'')+' data-card="'+E(c.run)+'" data-kind="'+c.kind+'" data-size="'+size+'" style="--k:'+cardLook(c.kind).bg+(cardLook(c.kind).lay==='pair'?';--p:12%':'')+'">';
/* 칸에는 글 대신 그날의 사진과 총 공부시간만 둔다. 여러 번 인증하면 한 칸에 네 장까지 모으고, 나머지는 눌러서 본다 (v20261225-B) */
const shortTime=m=>(m>=60?Math.floor(m/60)+'<small>h</small>':'')+(m%60||m<60?(m>=60?' ':'')+m%60+'<small>m</small>':'');
const dayPile=list=>list.length?'<span class="pile n'+Math.min(4,list.length)+'">'+list.slice(-4).map(c=>cardImg(c,.7)).join('')+(list.length>4?'<em>+'+(list.length-4)+'</em>':'')+'</span>':'';
/* 달력에서 날짜를 누르면 그날을 한 장으로 보여 준다: 총 공부시간, 인증 카드, 공부한 것, 할 일과 일정 */
function daySheet(d){
 const v=record('day',d),proof=dayCards(d),m=stats(d).minutes,runs=Object.values(data.arkFocus||{}).filter(x=>x?.day===d&&Number(x.minutes)>=1).map(x=>{const sp=array(x.spans).filter(Array.isArray);return {title:goalText(text(x.title||currentSubject,180)),m:Math.round(x.minutes),a:sp[0]?.[0],b:sp.at(-1)?.[1]};}).sort((a,b)=>(a.a||0)-(b.a||0));
 const plans=[...array(v.tasks).map(t=>({t:goalText(t.title),done:!!t.done})),...[...array(record('month',d).events).filter(x=>x.day===d),...array(record('week',d).events).filter(x=>x.day===d),...effectiveEvents(d,v).filter(e=>!array(v.tasks).some(t=>t.title===e.title))].map(e=>({t:(e.time?e.time+' ':'')+goalText(e.title),plan:true}))];
 if(!m&&!proof.length&&!plans.length&&!jrHas(data.journal?.[d]))return false;
 void cardFonts();const q=date(d);
 const w=sheet('<section class="dp-day"><h2>'+(q.getMonth()+1)+'월 '+q.getDate()+'일 '+dayNames[(q.getDay()+6)%7]+'요일</h2>'+(m?'<p class="sum">'+shortTime(m)+'</p><p class="cap">'+(d===todayStr()?'오늘':'이날')+' 공부한 시간</p>':'')+
  (proof.length?'<div class="row'+(proof.length>1?' many':'')+'">'+proof.map(c=>'<button type="button" data-sd="card-'+E(c.run)+'" aria-label="'+E(goalText(text(data.arkFocus[c.run].title,180)))+' 인증 카드 열기">'+cardImg(c,1.4)+'</button>').join('')+'</div>':'')+
  (runs.length?'<h3>공부한 것</h3><ul>'+runs.map(x=>'<li><span>'+E(x.title)+(Number.isFinite(x.a)&&Number.isFinite(x.b)?'<small>'+hm(x.a)+' – '+hm(x.b)+'</small>':'')+'</span><b>'+spanText(x.m)+'</b></li>').join('')+'</ul>':'')+
  (plans.length?'<h3>할 일과 일정</h3><ul>'+plans.map(x=>'<li class="'+(x.done?'done':'')+'"><span>'+E(x.t)+'</span>'+(x.plan?'':'<b>'+(x.done?'끝냄':'아직')+'</b>')+'</li>').join('')+'</ul>':'')+
  '<div class="dp-acts">'+dpBtn('open','이날 일지 열기','pen','main')+dpBtn('add','추가하기','plan')+'</div><button type="button" class="dp-quiet" data-sd="close">닫기</button></section>',(q.getMonth()+1)+'월 '+q.getDate()+'일 기록',a=>{if(a.startsWith('card-')){void cardSheet(a.slice(5));return false;}if(a==='open'){selected=d;setMode('day');}if(a==='add'){setTimeout(()=>quickSheet(d));}return true;});
 hydrateCards(w);return true;
}
function monthCards(first,days){const all=Array.from({length:days},(_,i)=>dayCards(shift(first,i))).flat();const sum=Array.from({length:days},(_,i)=>stats(shift(first,i)).minutes).reduce((a,b)=>a+b,0);if(!all.length)return '';
 return '<section class="dp-month">'+(sum?'<p class="sum">'+shortTime(sum)+'</p><p class="cap">이달에 공부한 시간</p>':'')+'<h3>이달의 공부 인증 <small>'+all.length+'장</small></h3><div>'+all.map(c=>'<button type="button" data-sd="card" data-id="'+E(c.run)+'" aria-label="'+date(c.d).getDate()+'일 '+E(goalText(text(data.arkFocus[c.run].title,180)))+' 인증 카드 열기">'+cardImg(c,.7)+'<span>'+date(c.d).getDate()+'일</span></button>').join('')+'</div></section>';}
/* 카드에 쓴 사진을 그대로 보고 한 장씩 지운다 */
function shotOpen(run){const day=data.arkFocus?.[run]?.day,list=dayShots(day).filter(a=>a.run===run);if(!list.length)return;const d=sheet(list.map((a,i)=>'<figure><img alt="'+E(shotLabel(a))+' 인증샷" data-shot="'+E(a.id)+'"><figcaption><span>'+E(shotLabel(a))+'</span>'+dpBtn('drop-'+i,'이 사진 지우기','trash')+'</figcaption></figure>').join('')+'<button type="button" class="dp-quiet" data-sd="close">닫기</button>','카드에 쓴 사진',k=>{if(k.startsWith('drop-'))void shotsDrop(day,[list[k.slice(5)].id]);return true;});d.classList.add('dp-look');hydrateShots(d);}
/* 인증 사진 지우기 (v20261225-E): 묻지 않고 바로 지우고, 잠깐 되돌리기를 띄운다. 공부시간은 남는다.
   지운 사진은 그날 쪽의 noShots 에 적어 일지·달력·카드에서 모두 빠진다. arkFocus 는 기기끼리 합칠 때 되살아나므로 고치지 않는다. */
async function shotsDrop(day,ids,back=false){
 const name=currentSubject,page=key('day',day);for(let i=0;saving&&i<200;i++)await cardLate(25);if(currentSubject!==name)return;own();
 planChange(page,v=>{const rest=array(v.noShots).filter(x=>!ids.includes(x));v.noShots=back?rest:[...rest,...ids];});render();await save();
 if(currentSubject!==name)return;if(draftFor(page).dirty){showToast('아직 저장하지 못했어요. 일지를 연 채로 다시 저장해 주세요.');return;}
 if(back){showToast('사진을 되돌렸어요.');return;}
 document.querySelector('.dp-undo')?.remove();const e=document.createElement('div');e.className='dp-fly dp-undo';e.setAttribute('role','status');e.innerHTML='<span>인증 사진을 지웠어요.<small>공부시간은 그대로 있어요.</small></span><button type="button">되돌리기</button>';document.body.append(e);
 const t=setTimeout(()=>e.remove(),8000);e.querySelector('button').onclick=()=>{clearTimeout(t);e.remove();if(currentSubject===name)void shotsDrop(day,ids,true);};
}
/* 공부 인증 카드 (v20261224-Z): 시작 사진과 끝 사진 사이에 공부한 시간을 넣어 스토리 크기 그림으로 만든다.
   그림은 이 기기에서만 그리고 어디에도 올리지 않는다. 고정 문구는 영어, 할 일 이름은 적은 그대로 쓴다. */
const cardLooks=[
 {k:'matte',n:'초록',bg:'#23312b',ink:'#f6f2e8',lay:'band',num:"600 200px 'Archivo Narrow'",en:"500 31px Jost",kr:"600 33px 'IBM Plex Sans KR'"},
 {k:'paper',n:'미색 종이',bg:'#f4efe3',ink:'#211f1c',ac:'#a83a22',lay:'page',num:"400 150px Jost",en:"500 30px Jost",kr:"600 33px 'IBM Plex Sans KR'"},
 {k:'cherry',n:'하늘과 체리',bg:'#bfdcf0',ink:'#b3121d',lay:'band',num:"400 218px Anton",en:"600 30px 'Familjen Grotesk'",kr:"700 33px 'Gothic A1'"},
 {k:'wine',n:'와인과 분홍',bg:'#561225',ink:'#f7c6d0',lay:'page',num:"400 208px 'Instrument Serif'",en:"400 33px 'DM Serif Display'",kr:"800 33px 'Nanum Myeongjo'"},
 {k:'butter',n:'버터와 갈색',bg:'#f8e79c',ink:'#512411',lay:'pair',num:"600 176px Fraunces",en:"600 30px Hahmlet",kr:"600 33px Hahmlet"},
 {k:'cobalt',n:'파랑과 우유',bg:'#1d3fc7',ink:'#fbf3dc',lay:'band',num:"700 190px 'Bricolage Grotesque'",en:"600 30px 'Bricolage Grotesque'",kr:"700 33px 'Gothic A1'"},
 {k:'olive',n:'올리브와 라일락',bg:'#48501f',ink:'#dccbf5',lay:'pair',num:"italic 400 176px 'DM Serif Display'",en:"italic 400 33px 'DM Serif Display'",kr:"800 33px 'Nanum Myeongjo'"},
 {k:'lilac',n:'라일락과 토마토',bg:'#dac9f2',ink:'#c8290f',lay:'page',num:"600 150px Unbounded",en:"600 25px Unbounded",kr:"700 33px 'Gothic A1'"},
 {k:'cocoa',n:'코코아와 하늘',bg:'#3d2118',ink:'#bfe0f5',lay:'band',num:"400 190px Gloock",en:"400 33px 'DM Serif Display'",kr:"800 33px 'Nanum Myeongjo'"},
 {k:'rose',n:'분홍과 오렌지',bg:'#f9cfdb',ink:'#c93400',lay:'pair',num:"700 236px 'Big Shoulders Display'",en:"700 35px 'Big Shoulders Display'",kr:"700 33px 'Gothic A1'"},
 {k:'clear',n:'투명 스티커',bg:'',ink:'#fff',lay:'clear',num:"600 200px 'Archivo Narrow'",en:"500 31px Jost",kr:"600 33px 'IBM Plex Sans KR'"}],
 cardLook=k=>cardLooks.find(x=>x.k===k&&k!=='clear')||cardLooks[0],CARD_KEY='noah-note-card';
const cardFonts=()=>{if(!document.getElementById('dp-card-fonts')){const l=document.createElement('link');l.id='dp-card-fonts';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Narrow:wght@600&family=Big+Shoulders+Display:wght@700&family=Bricolage+Grotesque:wght@600;700&family=DM+Serif+Display:ital@0;1&family=Familjen+Grotesk:wght@600&family=Fraunces:opsz,wght@144,600&family=Gloock&family=Gothic+A1:wght@700&family=Hahmlet:wght@600&family=IBM+Plex+Sans+KR:wght@600&family=Instrument+Serif&family=Jost:wght@400;500&family=Nanum+Myeongjo:wght@800&family=Unbounded:wght@600&display=swap';document.head.append(l);return new Promise(ok=>{l.onload=l.onerror=ok;});}};
const cardLate=ms=>new Promise(ok=>setTimeout(ok,ms));
/* 하루라도 공부한 날이 이어진 수 */
function studyStreak(d){const days=new Set(Object.values(data.arkFocus||{}).filter(r=>Number(r?.minutes)>=1).map(r=>r.day));for(const [k,h] of Object.entries(data.history||{}))if(Object.values(h||{}).some(x=>Number(x?.done)>0))days.add(k);let n=0;while(n<3650&&days.has(shift(d,-n)))n++;return Math.max(1,n);}
function cardInfo(run){
 const r=data.arkFocus?.[run];if(!r)return null;const off=new Set(array(record('day',r.day).noShots)),shots=array(r.att).filter(a=>a&&typeof a.id==='string'&&!off.has(a.id)),pick=k=>shots.find(a=>a.k===k),spans=array(r.spans).filter(x=>Array.isArray(x)&&Number.isFinite(x[0])&&Number.isFinite(x[1])),d=date(r.day);
 const a=spans[0]?.[0]??pick('start')?.at,b=spans.at(-1)?.[1]??pick('end')?.at,m=Math.max(1,Math.round(Number(r.minutes)||0));
 return {title:goalText(text(r.title||currentSubject,180)),m,h:Math.floor(m/60),from:Number.isFinite(a)?hm(a):'',to:Number.isFinite(b)?hm(b):'',full:r.day.replaceAll('-','.'),day:'Day '+studyStreak(r.day),shots:[pick('start'),pick('end')].filter(Boolean)};
}
async function cardPhotos(info){
 const out=[];for(const a of info.shots){const u=await attUrl({id:a.id});if(!u)continue;const i=new Image();i.src=u;try{await i.decode();out.push(i);}catch(_){}}return out;
}
function cardDraw(kind,I,pics,S=2){
 const t=cardLooks.find(x=>x.k===kind),clear=t.lay==='clear',H=clear?400:960,c=document.createElement('canvas');c.width=540*S;c.height=H*S;const x=c.getContext('2d');x.scale(S,S);x.imageSmoothingQuality='high';
 const serif=/Myeongjo|Hahmlet/.test(t.kr),back=','+(serif?"AppleMyungjo,'Noto Serif KR',serif":"'Apple SD Gothic Neo','Noto Sans KR',sans-serif"),N=t.num+back,EN=t.en+back,KR=t.kr+back,px=f=>parseFloat(f.match(/([\d.]+)px/)[1]),size=(f,z)=>f.replace(/[\d.]+px/,z+'px');
 const put=(s,X,Y,f,al='left',max=0)=>{let z=px(f);x.font=f;if(max){const least=z*.78;while(x.measureText(s).width>max&&z>least)x.font=size(f,--z);while(x.measureText(s).width>max&&s.length>2)s=s.replace(/…$/,'').slice(0,-1).trimEnd()+'…';}x.textAlign=al;x.fillText(s,X,Y);};
 // 공부한 시간: 숫자는 크게, h 와 m 은 작게. 글꼴마다 키가 달라서 실제 높이를 재어 top 부터 high 만큼의 자리 가운데에 놓는다
 const time=(X,top,max,high,mid)=>{const parts=[...(I.h?[[I.h,1],['h',.4]]:[]),...(I.h&&I.m%60===0?[]:[[I.m%60,1],[I.h?'m':'min',.4]])];let z=px(N),w,W,tall;
   const fit=()=>{w=parts.map(([s,k])=>{x.font=size(N,z*k);return x.measureText(s).width+(k<1?z*.11:z*.04);});W=w.reduce((a,b)=>a+b,-z*.11);x.font=size(N,z);tall=x.measureText('1').actualBoundingBoxAscent||z*.7;};
   for(fit();z>40&&(W>max||tall>high);fit())z-=2;
   let p=mid?X-W/2:X;x.textAlign='left';parts.forEach(([s,k],i)=>{x.font=size(N,z*k);x.fillText(s,p,top+(high+tall)/2);p+=w[i];});};
 const photo=(i,X,Y,W,h)=>{const p=pics[i];if(!p)return;const k=Math.max(W/p.naturalWidth,h/p.naturalHeight),a=W/k,b=h/k;x.drawImage(p,(p.naturalWidth-a)/2,(p.naturalHeight-b)/2,a,b,X,Y,W,h);};
 const two=pics.length>1,span=[I.from,I.to].filter(Boolean).join(' – ');if(!clear){x.fillStyle=t.bg;x.fillRect(0,0,540,960);}x.fillStyle=t.ink;
 const day=(X,Y)=>{x.fillStyle=t.ac||t.ink;put(I.day,X,Y,EN,'right');x.fillStyle=t.ink;};
 /* 스토리로 올리면 폰에서 0.72배로 보인다. 할 일 이름과 시각은 작아 보이지 않게 이보다 줄이지 않는다 */
 if(clear){x.shadowColor='#0009';x.shadowBlur=18;put(I.title,270,76,KR,'center',490);time(270,110,480,170,true);put([span,I.day].filter(Boolean).join('    '),270,344,EN,'center');}
 else if(t.lay==='band'){const y=two?300:600;photo(0,0,0,540,y);photo(1,0,660,540,300);put(I.title,40,y+62,KR,'left',460);time(38,y+92,464,166);put(span,40,y+320,EN);day(500,y+320);}
 else if(t.lay==='page'){const y=two?350:640;put(I.full,36,72,EN);day(504,72);photo(0,36,100,468,two?250:540);photo(1,36,634,468,290);put(I.title,36,y+56,KR,'left',468);time(34,y+82,470,134);put(span,36,y+265,EN);}
 else{put(I.full,36,78,EN);day(504,78);time(34,112,472,186);put(I.title,36,354,KR,'left',468);put(span,36,405,EN);photo(0,0,440,two?266:540,520);photo(1,274,440,266,520);}
 return c;
}
const cardReady=(t,looks)=>Promise.race([cardLate(5000),(async()=>{await cardFonts();await Promise.all([...new Set(looks.flatMap(x=>[x.num,x.en,x.kr]))].map(f=>document.fonts.load(f,t+' 0123456789:.–hminDay')));})().catch(()=>{})]);
/* 일지에 붙일 카드 그림. 화면을 다시 그릴 때마다 새로 만들지 않게 몇 장은 들고 있는다 */
const cardArt=new Map();let pasting='',arriving='';
async function cardUrl(run,kind,size=1.4){
 const I=cardInfo(run);if(!I)return'';const id=JSON.stringify([run,kind,size,I]);if(cardArt.has(id))return cardArt.get(id);
 const pics=await cardPhotos(I);await cardReady(I.title,[cardLook(kind)]);const c=cardDraw(kind,I,pics,size),b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.9));c.width=0;if(!b)return'';
 if(cardArt.has(id))return cardArt.get(id);const u=URL.createObjectURL(b);
 if(pics.length===I.shots.length){cardArt.set(id,u);if(cardArt.size>90){const [k,old]=cardArt.entries().next().value;cardArt.delete(k);URL.revokeObjectURL(old);}}else setTimeout(()=>URL.revokeObjectURL(u),30000);
 return u;
}
/* 한 장씩 차례로 그린다. 한 달 치 사진을 한꺼번에 펼치면 폰 메모리가 모자란다 */
let cardLine=Promise.resolve();
function hydrateCards(root){for(const i of root.querySelectorAll('img[data-card]'))cardLine=cardLine.then(async()=>{if(!i.isConnected)return;const u=await Promise.race([cardUrl(i.dataset.card,i.dataset.kind,Number(i.dataset.size)||1.4),cardLate(12000)]);if(u)i.src=u;}).catch(e=>console.error(e));}
/* 카드 창을 닫으면 보던 카드가 일지로 내려와 모서리에 끼워진다. 기록은 이미 저장된 뒤라 장면이 끊겨도 괜찮다 */
async function cardPaste(run,src,from){
 const at=()=>host?.querySelector('.dp-shots [data-card="'+CSS.escape(run)+'"]'),t=at();if(!t||!host.getClientRects().length)return;
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;t.closest('button').scrollIntoView({block:'center',inline:'center'});if(calm||!src||!from?.width)return;
 const b=t.getBoundingClientRect(),e=document.createElement('div');e.className='dp-fly dp-paste';e.style.cssText='left:'+b.x+'px;top:'+b.y+'px;width:'+b.width+'px;height:'+b.height+'px';e.innerHTML='<img alt="" src="'+src+'">';document.body.append(e);pasting=run;t.closest('.mount').classList.add('wait');
 const k=from.width/b.width,start='translate('+(from.x+from.width/2-b.x-b.width/2)+'px,'+(from.y+from.height/2-b.y-b.height/2)+'px) scale('+k+')';
 try{await e.animate([{transform:start},{transform:'translateY(-10px) scale(1.05)',offset:.72,easing:'ease-in'},{transform:'none'}],{duration:720,easing:'cubic-bezier(.3,.1,.2,1)',fill:'both'}).finished;}catch(_){}
 e.remove();pasting='';for(const n of host.querySelectorAll('.mount.wait')){n.classList.remove('wait');n.classList.add('set');}window.NoahSfx?.play('paste');try{navigator.vibrate?.(12);}catch(_){}
}
/* 일지에 붙은 카드가 떠올라 월간 달력의 그날 칸으로 들어간다 (v20261225-A). 그사이 화면을 누르면 바로 끝 모습이 된다 */
async function cardToMonth(run,src){
 const day=data.arkFocus?.[run]?.day,own=data,free=()=>data===own&&mode==='day'&&!timing&&!landing&&host?.getClientRects().length&&!document.querySelector('dialog[open]');if(!day||!src||!free())return;
 let hurry=matchMedia('(prefers-reduced-motion:reduce)').matches;const wait=ms=>new Promise(ok=>{const t=performance.now(),f=()=>hurry||performance.now()-t>=ms?ok():setTimeout(f,16);f();}),lively=[];
 const fx=(el,kf,o)=>{const a=el.animate(kf,{fill:'both',...o,...(hurry?{duration:1,delay:0}:{})});lively.push(a);return a.finished.catch(()=>{});};
 const shield=document.createElement('div');shield.className='dp-shield';shield.addEventListener('pointerdown',()=>{hurry=true;for(const a of lively)try{a.finish();}catch(_){}});document.body.append(shield);let fly=null;
 try{
  await wait(750);for(let i=0;saving&&i<200;i++)await cardLate(25);if(saving||!free())return;
  const from=host.querySelector('.dp-shots [data-card="'+CSS.escape(run)+'"]')?.getBoundingClientRect();if(!from)return;
  const vw=document.documentElement.clientWidth,w=Math.min(210,vw*.5),h=w*16/9,x=(vw-w)/2,y=Math.max(20,(innerHeight-h)/2);
  fly=document.createElement('div');fly.className='dp-fly dp-paste';fly.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';fly.innerHTML='<img alt="" src="'+src+'">';document.body.append(fly);
  const to=(b,z=1)=>'translate('+(b.x+b.width/2-x-w/2)+'px,'+(b.y+b.height/2-y-h/2)+'px) scale('+b.width/w*z+')';
  const lift=fx(fly,[{transform:to(from)},{transform:'none'}],{duration:460,easing:'cubic-bezier(.3,.1,.2,1)'});
  if(!hurry)void fx(host.querySelector('.sd-paper'),[{opacity:1},{opacity:0}],{duration:300});await lift;
  selected=day;mode='month';arriving=run;render();
  const cell=()=>host.querySelector('.sd-cell[data-date="'+day+'"] img[data-card="'+CSS.escape(run)+'"]'),t=cell();if(!t)return;
  t.closest('.sd-cell').scrollIntoView({block:'center'});
  void fx(host.querySelector('.sd-paper'),[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:380});
  [...host.querySelectorAll('.sd-cell.proof .pile')].filter(i=>!i.contains(t)).forEach((i,n)=>void fx(i,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],{duration:260,delay:160+Math.min(n,14)*35,easing:'cubic-bezier(.3,1.4,.5,1)'}));
  await wait(620);const b=cell()?.getBoundingClientRect();if(!b?.width)return;
  await fx(fly,[{transform:'none'},{transform:'translateY(-14px) scale(1.06)',offset:.22},{transform:to(b,1.18),offset:.84,easing:'ease-in'},{transform:to(b)}],{duration:820,easing:'cubic-bezier(.45,.05,.2,1)'});window.NoahSfx?.play('paste');
  try{navigator.vibrate?.(12);}catch(_){}
 }catch(e){console.error(e);}
 finally{shield.remove();const was=arriving;arriving='';const c=host?.querySelector('.sd-cell.wait');c?.classList.remove('wait');const sum=c?.querySelector('.sum'),all=Number(sum?.dataset.m),add=Math.round(Number(data.arkFocus?.[run]?.minutes)||0);
  // 칸의 작은 그림이 아직 없으면 날아온 그림을 그대로 보여 둔다
  const i=was&&c?.querySelector('img[data-card="'+CSS.escape(run)+'"]');if(i&&!i.src)i.src=src;fly?.remove();if(i&&!hurry){c.classList.add('land');
   // 카드가 들어가면 그날의 총 공부시간이 방금 공부한 만큼 올라간다
   if(sum){const t0=performance.now(),up=()=>{const p=Math.min(1,(performance.now()-t0)/800);if(!sum.isConnected)return;sum.innerHTML=shortTime(Math.round(all-add+add*p));if(p<1)requestAnimationFrame(up);};up();}}}
}
/* 카드 창: 색을 고르면 그 모양으로 바뀐다. 보고 있는 모양만 큰 그림으로 만들어 둔다 */
async function cardSheet(run,fresh=false){
 const info=cardInfo(run);if(!info)return;const page=key('day',data.arkFocus[run].day),looks=cardLooks;let kind=cardPick(run,draftFor(page).value),live=true,pics=null;
 const files={},urls={},name='NoahNote-'+String(data.arkFocus[run].day);
 // 닫을 때 보고 있던 모양을 일지에 남긴다. 투명 스티커는 사진 위에 얹는 용도라 일지 모양은 바꾸지 않는다
 const keep=()=>{const i=d.querySelector('.cards img'),b=i.getBoundingClientRect(),v=draftFor(page).value,look=kind==='clear'?cardPick(run,v):kind;
  if(v.cards?.[run]!==look){planChange(page,v=>v.cards={...v.cards,[run]:look});render();void save();}
  if(kind!=='clear'&&files[kind])void cardPaste(run,i.src,{x:b.x,y:b.y,width:b.width,height:b.height}).then(()=>{if(fresh)return cardToMonth(run,i.src);});};
 const d=sheet('<section class="dp-card" aria-busy="true"><div class="cards"><img alt="공부 인증 카드"></div><p class="look" aria-live="polite"></p><div class="chips" role="group" aria-label="카드 색">'+looks.map(t=>'<button type="button" data-sd="kind-'+t.k+'" aria-label="'+t.n+'" style="--a:'+(t.bg||'#fff')+';--b:'+(t.bg?t.ink:'#aaa59b')+'"></button>').join('')+'</div>'+(fresh?'<div class="dp-acts">'+dpBtn('close','일지에 붙이기','check','main')+'</div>':'')+'<div class="dp-acts">'+dpBtn('share','공유하기','share',fresh?'':'main','hidden')+dpBtn('save','저장하기','save')+'</div><div class="more">'+(info.shots.length?'<button type="button" class="dp-quiet" data-sd="photos">사진 보기</button><button type="button" class="dp-quiet" data-sd="erase">인증 지우기</button>':'')+(fresh?'':'<button type="button" class="dp-quiet" data-sd="close">닫기</button>')+'</div></section>','공부 인증 카드',a=>{
  if(a.startsWith('kind-')){void show(a.slice(5));return false;}
  if(a==='photos'){shotOpen(run);return false;}
  if(a==='erase'){void shotsDrop(data.arkFocus[run].day,info.shots.map(x=>x.id));return true;}
  const f=files[kind];if(a==='close'){keep();return true;}if(!f){showToast('카드를 만드는 중이에요. 잠깐만 기다려 주세요.');return false;}
  if(a==='share')navigator.share({files:[f]}).catch(e=>{if(e?.name!=='AbortError')showToast('공유 창을 열지 못했어요. 저장하기를 눌러 주세요.');});
  if(a==='save'){const l=document.createElement('a');l.href=urls[kind];l.download=f.name;document.body.append(l);l.click();l.remove();}
  return false;
 }),box=d.querySelector('.dp-card'),img=d.querySelector('.cards img');
 d.addEventListener('cancel',keep);d.addEventListener('click',e=>{if(e.target===d)keep();});
 d.addEventListener('close',()=>{live=false;setTimeout(()=>Object.values(urls).forEach(u=>URL.revokeObjectURL(u)),60000);});
 const mark=()=>{box.dataset.kind=kind;d.querySelector('.look').textContent=looks.find(x=>x.k===kind).n;for(const b of d.querySelectorAll('.chips button'))b.setAttribute('aria-pressed',String(b.dataset.sd==='kind-'+kind));const f=files[kind];if(f)img.src=urls[kind];box.toggleAttribute('aria-busy',!f);d.querySelector('[data-sd=share]').hidden=!(f&&navigator.canShare?.({files:[f]}));};
 async function show(k){
  kind=k;if(k!=='clear')try{localStorage.setItem(CARD_KEY,k);}catch(_){}mark();if(files[k])return;
  try{
   pics||=await cardPhotos(info);await cardReady(info.title,[looks.find(x=>x.k===k)]);if(!live||files[k])return;
   const png=k==='clear',c=cardDraw(k,info,pics),b=await new Promise(ok=>c.toBlob(ok,png?'image/png':'image/jpeg',.93));c.width=0;if(!b)throw Error('card');if(!live||files[k])return;
   files[k]=new File([b],name+'-'+k+(png?'.png':'.jpg'),{type:b.type});urls[k]=URL.createObjectURL(b);if(kind===k)mark();
  }catch(e){console.error(e);showToast('카드를 만들지 못했어요. 사진과 기록은 그대로 있어요.');}
 }
 d.querySelector('[data-sd="kind-'+kind+'"]')?.scrollIntoView({block:'nearest',inline:'center'});await show(kind);
}
const plannerFold=(id,label,html)=>'<details class="dp-fold" data-fold="'+id+'" '+(plannerOpen.has(id)?'open':'')+'><summary>'+label+'</summary>'+html+'</details>';
/* 공부 시작 알람 (v20261224-R). 이 기기에만 켜진다. 앞으로 7일의 시작 시각을 서버에 맡기고, 서버가 그 시각에 푸시로 알린다.
   공책마다 따로 모아 두었다가 합쳐 보내서, 다른 공책을 열어도 먼저 정한 알람이 사라지지 않는다. */
const ALARM_KEY='noah-note-alarm',alarmLeads={0:'정각에',5:'5분 전',10:'10분 전',30:'30분 전'};
/* 일정 하나만 따로 맞춘 알람 (v20261230-H). 일정의 ring 이 숫자면 그만큼 전에 울리고, false 면 울리지 않고, 없으면 공부 알람을 따른다.
   기기의 only 는 공부 알람은 꺼 두고 따로 맞춘 것만 울리는 상태다. */
const ringLeads={...alarmLeads,60:'1시간 전',1440:'하루 전'},ringOwn=e=>Number.isInteger(e?.ring),rings=(e,s)=>e?.ring!==false&&(!s.only||ringOwn(e)),alarmAll=(s=alarmState())=>!!s.on&&!s.only;
let alarmNote='',alarmBusy=false,alarmAgain=false;
function alarmState(){try{const s=JSON.parse(localStorage.getItem(ALARM_KEY)||'null');return s&&typeof s==='object'?{lead:0,books:{},...s}:{on:false,lead:0,books:{}};}catch(_){return {on:false,lead:0,books:{}};}}
function alarmStore(s){try{localStorage.setItem(ALARM_KEY,JSON.stringify(s));}catch(_){}}
/* 앞으로 7일은 루틴까지, 그 뒤는 적어 둔 일정만 맡긴다. 몇 주 뒤 일정도 앱을 다시 열지 않고 울리게 하려는 것이다 (v20261230-H) */
function alarmItems(now=Date.now(),s=alarmState()){
 const near=new Map(),far=new Map(),end=shift(todayStr(),7);
 const add=(out,d,v,list)=>{const tasks=array(v.tasks),done=new Set(tasks.filter(t=>t.done).map(t=>t.title));
  for(const e of list){const m=timeMins(e.time);if(!Number.isFinite(m)||done.has(e.title)||(e.routineId&&e.kind!=='study')||!rings(e,s))continue;
   const at=date(d).setHours(0,m,0,0);if(at<=now)continue;const lead=ringOwn(e)?e.ring:undefined,k=at+'|'+(lead??''),x=out.get(k)||{start:at,titles:[],...(lead===undefined?{}:{lead}),meet:true};
   x.titles.push(text(String(e.title??''),40));if(e.routineId||tasks.some(t=>t.title===e.title))x.meet=false;out.set(k,x);}};
 for(let i=0;i<7;i++){const d=shift(todayStr(),i),v=record('day',d);add(near,d,v,effectiveEvents(d,v));}
 for(const k of Object.keys(data.studyDiary||{})){const d=/^day:(\d{4}-\d{2}-\d{2})$/.exec(k)?.[1];if(d>=end){const v=record('day',d);add(far,d,v,array(v.events).filter(e=>!e.routineId));}}
 const pick=(m,n)=>[...m.values()].sort((a,b)=>(a.lead===undefined)-(b.lead===undefined)||a.start-b.start).slice(0,n);
 return [...pick(near,40),...pick(far,20)].sort((a,b)=>a.start-b.start).map(({meet,...x})=>meet?{...x,meet}:x);
}
/* 시작 시각에서 15분이 지나도 그대로면 한 번 더 알린다. 이미 시작했거나 끝낸 것은 뺀다. (v20261224-T) */
function lateItems(now=Date.now()){
 const out=[],run=globalThis.Ark?.timer?.get(),busy=run?.running?now+window.Ark.timer.left():0,s=alarmState();
 for(let i=0;i<7;i++){const d=shift(todayStr(),i),v=record('day',d);for(const t of plannerTasks(v,d)){if(t.done||!Number.isFinite(t.start)||begun(t,d)||!rings(effectiveEvents(d,v).find(e=>e.title===t.title&&timeMins(e.time)===t.start),s))continue;const at=date(d).setHours(0,t.start+15,0,0);if(at>now&&at>busy)out.push({at,text:clock(t.start)+' '+text(goalText(t.title),60)});}}
 return out.sort((a,b)=>a.at-b.at).slice(0,20);
}
function timerEnd(){const t=globalThis.Ark?.timer?.get();return t?.running&&!t.open?[{at:Date.now()+window.Ark.timer.left(),text:t.task?.title?text(goalText(t.task.title),60)+', 이제 끝내고 기록해요':'이제 끝내고 기록해요',kind:'end',n:Math.round(t.duration/60000),book:t.subject}]:[];}
/* 오늘 이 일을 이미 타이머로 시작했는지 */
function begun(t,d=todayStr()){const run=globalThis.Ark?.timer?.get();return (run?.subject===currentSubject&&run.task?.id===t.id)||Object.values(data.arkFocus||{}).some(r=>r?.day===d&&(r.title===t.title||(r.app&&Number.isFinite(t.start)&&studyRuns(d).some(x=>x.app&&Math.min(x.b,t.end)-Math.max(x.a,t.start)>=5))));}
/* 울릴 때(by)를 정한다. 5분 전으로 맞췄는데 벌써 3분 남았으면 시작하는 시각에 울리고, 미리 알림이 이미 울린 일은 다시 울리지 않는다 (v20261228-U) */
function alarmTimes(list,before,lead,now=Date.now()){
 return array(list).map(x=>{const want=x.start-(x.lead??lead)*60000,was=array(before).find(y=>y.start===x.start&&y.lead===x.lead),rang=was?was.by??want:Infinity;return {...x,by:want>now?want:rang<=now?rang:x.start};});
}
async function alarmSync(){
 const s=alarmState();if(!s.on||!currentSubject)return;if(alarmBusy){alarmAgain=true;return;}
 alarmBusy=true;
 try{
  const known=typeof allSubjects==='object'&&allSubjects?new Set([...Object.keys(allSubjects),currentSubject]):null;
  const lead=Number(s.lead)||0,old=s.books;s.late={...s.late};s.books={...old,[currentSubject]:alarmItems()};for(const k of Object.keys(s.books))s.books[k]=alarmTimes(s.only?array(s.books[k]).filter(x=>x.lead!==undefined):s.books[k],old[k],lead);s.late[currentSubject]=lateItems();for(const m of [s.books,s.late])for(const k of Object.keys(m))if(known&&!known.has(k))delete m[k];
  const now=Date.now(),of=(m,f)=>Object.entries(m).flatMap(([book,a])=>a.map(x=>({...f(x),book}))),items=of(s.books,x=>({at:x.by,text:clock(new Date(x.start).getHours()*60+new Date(x.start).getMinutes())+' '+x.titles.join(', '),n:Math.round((x.start-x.by)/60000),...(x.meet?{kind:'event'}:{}),own:x.lead!==undefined})).concat(of(s.late,x=>({...x,kind:'late'})),s.only?[]:timerEnd().map(x=>({...x,own:true})),alarmTry?[{at:alarmTry,text:'공부',n:0,own:true}]:[]).filter(x=>x.at>now).sort((a,b)=>!!b.own-!!a.own||a.at-b.at).slice(0,60).sort((a,b)=>a.at-b.at).map(({own:_,...x})=>x);
  const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
  if(!sub||Notification.permission!=='granted'){alarmStore({...s,on:false,sent:''});alarmNote='폰에서 알림이 꺼져 있어서 알람도 꺼졌어요.';return;}
  const sent=JSON.stringify([sub.endpoint,items]);if(sent===s.sent)return;
  const r=await fetch('/api/alarm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'set',id:pushId(),sub:sub.toJSON(),items})});
  if(!r.ok)throw new Error();
  if(alarmState().on)alarmStore({...s,lead:alarmState().lead,sent});alarmNote='';
 }catch(_){alarmNote='알람을 아직 맡기지 못했어요. 인터넷에 연결되면 다시 시도해요.';}
 finally{alarmBusy=false;globalThis.document?.dispatchEvent(new Event('noah-alarm'));const el=host?.querySelector('.dp-alarm small');if(el)el.textContent=alarmText();const sw=host?.querySelector('[data-sd=alarm]');if(sw)sw.setAttribute('aria-checked',String(alarmAll()));if(alarmAgain){alarmAgain=false;void alarmSync();}}
}
async function alarmToggle(){
 const s=alarmState();alarmNote='';
 /* 공부 알람을 꺼도 일정에 따로 맞춘 알람은 남긴다 */
 if(alarmAll(s)&&Object.values(s.books).flat().some(x=>x?.lead!==undefined&&x.by>Date.now())){alarmStore({...s,only:true,off:true,late:{},sent:''});render();await alarmSync();return;}
 if(alarmAll(s)){alarmStore({...s,on:false,off:true,books:{},late:{},sent:''});render();try{const r=await fetch('/api/alarm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'off',id:pushId()})});if(!r.ok)throw new Error();}catch(_){alarmStore({...alarmState(),on:true,off:false});alarmNote='알람을 끄지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';render();}return;}
 try{await pushSubscribe();alarmStore({...s,on:true,only:false,off:false,sent:''});render();await alarmSync();}
 catch(e){alarmNote=e?.message||'알람을 켜지 못했어요.';render();}
}
/* 계획을 세우면 알람도 함께 (v20261228-U). 계획 화면의 스위치는 처음부터 켜져 있고, 직접 끈 기기(off)에서만 꺼진 채로 나온다.
   한 번 켜면 그 뒤로는 저장할 때마다 alarmSync 가 새 시각으로 통째로 다시 맡기므로, 옮기거나 지운 계획의 알람이 남지 않는다. */
const alarmAble=()=>typeof pushSupported==='function'&&pushSupported();
const alarmWant=()=>{const s=alarmState();return alarmAble()&&Notification.permission!=='denied'&&(alarmAll(s)||!s.off);};
const alarmWhy=()=>!alarmAble()?(/iP(hone|ad|od)/.test(navigator.userAgent)?'아이폰은 홈 화면에 넣은 앱에서 알람을 쓸 수 있어요.':'이 브라우저에서는 알람을 쓸 수 없어요.'):Notification.permission==='denied'?'폰 설정에서 이 앱의 알림을 허용해 주세요.':'';
/* 서버에 정말 맡겨진 시작 알람의 시각. 속지의 종 표시가 이것을 본다 */
const alarmHas=(at,title)=>{const s=alarmState();return !!s.on&&array(s.books?.[currentSubject]).some(x=>x.start===at&&x.by>Date.now()&&(title===undefined||x.titles.includes(text(title,40))));};
const alarmSelect=(lead,extra,leads=alarmLeads)=>'<select '+extra+' aria-label="언제 울릴까요">'+Object.entries(leads).map(([k,n])=>'<option value="'+k+'"'+(Number(k)===Number(lead)?' selected':'')+'>'+n+'</option>').join('')+'</select>';
/* 저장이 끝난 계획의 알람을 켜고 맡긴 뒤, 몇 개가 맞춰졌는지 한 줄로 돌려준다. asked 는 누른 그 순간에 시작한 허용 물음이다 */
async function alarmAfterPlan(day,asked,lead){
 try{await asked;}catch(e){return '계획은 채웠어요. '+(alarmWhy()||e?.message||'알람은 켜지 못했어요.');}
 alarmNote='';alarmStore({...alarmState(),on:true,only:false,off:false,lead,sent:''});while(alarmBusy)await new Promise(r=>setTimeout(r,50));await alarmSync();if(alarmNote)return '계획은 채웠어요. '+alarmNote;
 const mine=array(alarmState().books?.[currentSubject]).filter(x=>dstr(new Date(x.start))===day&&x.by>Date.now());return mine.length?'알람 '+mine.length+'개도 맞췄어요. 첫 알람 '+hm(mine[0].by):'일지에 채웠어요. 앞으로 울릴 알람은 없어요.';
}
/* 공부 알람 한 장: 켜고 끄기, 언제 울릴지, 맞춰진 알람, 10초 뒤 한 번 울려 보기 */
let alarmTry=0;
function alarmSheet(){
 const body=()=>{const s=alarmState(),lead=Number(s.lead)||0,list=s.on?array(s.books?.[currentSubject]).filter(x=>x.by>Date.now()):[],why=alarmWhy();
  const on=d=>d===todayStr()?'오늘':d===shift(todayStr(),1)?'내일':d<shift(todayStr(),7)?dayNames[(date(d).getDay()+6)%7]+'요일':dayText(d);
  return '<h3>공부 알람</h3><button type="button" class="al-on" role="switch" aria-checked="'+alarmAll(s)+'" data-sd="al-on"><span>계획한 시각에 알려 주기</span><i></i></button>'+
   (s.on?(s.only?'<p>일정에 따로 맞춘 알람만 울려요.</p>':'<div class="al-lead" role="group" aria-label="언제 울릴까요">'+Object.entries(alarmLeads).map(([k,n])=>'<button type="button" data-sd="al-lead" data-id="'+k+'" aria-pressed="'+(+k===lead)+'">'+n+'</button>').join('')+'</div>')+
   (list.length?'<ul>'+list.slice(0,6).map(x=>'<li><time>'+hm(x.by)+'</time><b>'+E(x.titles.map(goalText).join(', '))+'</b><span>'+on(dstr(new Date(x.by)))+'</span></li>').join('')+'</ul>'+(list.length>6?'<p>그 뒤로 '+(list.length-6)+'개 더 있어요.</p>':''):'<p>아직 맞춰진 알람이 없어요. 계획을 세우면 여기에 나와요.</p>'):'<p>'+(why||'켜 두면 계획을 세울 때마다 알람도 함께 맞춰요.')+'</p>')+
   '<p class="al-say" role="status">'+E(alarmNote)+'</p>'+(s.on?dpBtn('al-try','10초 뒤에 울려 보기','later'):'')+'<button type="button" class="dp-quiet" data-sd="close">닫기</button>';};
 const d=sheet(body(),'공부 알람',(a,id)=>{
  const draw=()=>{if(d.isConnected)d.firstElementChild.innerHTML=body();};
  if(a==='al-on'){const why=alarmWhy();if(!alarmAll()&&why){alarmNote=why;draw();alarmNote='';return false;}void alarmToggle().then(draw);return false;}
  if(a==='al-lead'){alarmStore({...alarmState(),lead:Number(id)});draw();void alarmSync().then(draw);return false;}
  if(a==='al-try'){alarmTry=Date.now()+10000;void alarmSync().then(()=>{draw();if(!alarmNote){const e=d.querySelector('.al-say');if(e)e.textContent='10초 뒤에 울려요. 화면을 잠그고 기다려 보세요.';}});return false;}
  return true;},'alarm');
}
function alarmText(){
 if(alarmNote)return alarmNote;const s=alarmState();if(!s.on)return '정한 시각이 되면 폰으로 알려 드려요.';if(s.only)return '일정에 따로 맞춘 알람만 울려요.';
 const next=alarmItems().map(x=>({...x,by:x.start-(x.lead??(Number(s.lead)||0))*60000})).filter(x=>x.by>Date.now()).sort((a,b)=>a.by-b.by)[0];if(!next)return '할 일에 시각을 정하면 알려 드려요.';
 const at=new Date(next.by),d=dstr(at);return '다음 알람 '+(d===todayStr()?'오늘':d===shift(todayStr(),1)?'내일':(at.getMonth()+1)+'월 '+at.getDate()+'일')+' '+clock(at.getHours()*60+at.getMinutes());
}
function alarmRow(v){
 if(!array(v.tasks).length)return '';const s=alarmState();
 return '<section class="dp-alarm"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20a2 2 0 0 0 4 0"/></svg><div><b>공부 시작 알람</b><small role="status">'+E(alarmText())+'</small>'+(alarmAll(s)?alarmSelect(s.lead,'data-alarm-lead'):'')+'</div><button type="button" role="switch" class="dp-switch" data-sd="alarm" aria-checked="'+alarmAll(s)+'" aria-label="공부 시작 알람"></button></section>';
}
/* 할 일에 시작 시각을 정하면 같은 이름의 일정으로 적는다. 시간표·10분 표·알람이 모두 그 일정을 본다. */
/* 걸리는 시간 (v20261225-Z): 할 일에 직접 적은 분(mins)이 먼저고, 없으면 이름에 적힌 'NN분'을 읽는다. 둘 다 없으면 0 */
const taskMins=t=>{const n=Number(t?.mins)||Number(/(\d+)\s*분/.exec(t?.title||'')?.[1])||0;return Math.max(0,Math.min(1440,n));};
/* 시간과 분을 숫자로 바로 적는 칸. 분에 90을 적으면 1시간 30분으로 바꿔 보여 준다 */
const lenHtml='<div class="dp-len" role="group" aria-label="걸리는 시간"><button type="button" data-len="-10" aria-label="10분 줄이기">−10</button><label><input inputmode="numeric" maxlength="2" autocomplete="off" aria-label="시간" placeholder="0">시간</label><label><input inputmode="numeric" maxlength="3" autocomplete="off" aria-label="분" placeholder="0">분</label><button type="button" data-len="10" aria-label="10분 늘리기">+10</button></div>';
function lenBox(root,n,set=()=>{}){
 const box=root.querySelector('.dp-len'),[h,m]=box.querySelectorAll('input'),get=()=>Math.min(1440,(Number(h.value)||0)*60+(Number(m.value)||0)),show=n=>{h.value=Math.floor(n/60)||'';m.value=n%60||(n?'0':'');};
 box.addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'');set(get());});box.addEventListener('change',()=>show(get()));box.addEventListener('focusin',e=>e.target.select?.());
 box.addEventListener('click',e=>{const b=e.target.closest('[data-len]');if(!b)return;show(Math.max(0,Math.min(1440,get()+Number(b.dataset.len))));set(get());});
 show(n);return {get,show};
}
/* 하루 시계 (v20261228-R): 0시부터 24시까지가 시계 한 바퀴다. 블록을 끌면 시작이, 끝의 손잡이를 당기면 걸리는 시간이 바뀐다.
   빈 곳을 누르면 블록이 그리로 온다. 양옆 단추로 조금씩 옮긴다. 손가락으로는 10분씩, 단추로는 step 분씩 움직인다. */
const DW=360,dwAt=(m,r)=>{const a=m/1440*2*Math.PI;return (DW/2+r*Math.sin(a)).toFixed(1)+' '+(DW/2-r*Math.cos(a)).toFixed(1);};
const dwArc=(a,b,r)=>'M'+dwAt(a,r)+'A'+r+' '+r+' 0 '+(b-a>720?1:0)+' 1 '+dwAt(b,r);
const wheelHtml=(step=5)=>'<div class="dp-wheel"><svg viewBox="0 0 '+DW+' '+DW+'" role="group" aria-label="하루 시계"><circle class="track" cx="180" cy="180" r="146"/><path class="night" d="'+dwArc(1080,1800,146)+'"/>'
 +Array.from({length:24},(_,h)=>'<path class="tick'+(h%6?'':' q')+'" d="M'+dwAt(h*60,120)+'L'+dwAt(h*60,h%6?115:112)+'"/>'+(h%3?'':'<text class="'+(h%6?'':'q')+'" x="'+dwAt(h*60,98).split(' ')[0]+'" y="'+dwAt(h*60,98).split(' ')[1]+'">'+h+'</text>')).join('')
 +'<g class="blk" tabindex="0" role="slider" aria-label="시작 시각" aria-valuemin="0" aria-valuemax="1439"><path class="base"/><path class="top"/></g><g class="end" tabindex="0" role="slider" aria-label="끝 시각" aria-valuemin="0" aria-valuemax="2879"><path class="hold"/><path class="grip"/></g></svg>'
 +'<div class="mid"><b></b><span></span></div><button type="button" data-w="-'+step+'" aria-label="'+step+'분 당기기">−'+step+'분</button><button type="button" data-w="'+step+'" aria-label="'+step+'분 미루기">+'+step+'분</button></div>';
/* get 은 [시작, 걸리는 시간], set(시작, 걸리는 시간) 은 고른 값을 받는다. one 이면 시작만 고르고, day 면 블록이 자정을 넘지 않는다 */
function dayWheel(root,{get,set,one=false,day=false,min=10,pen=''}){
 const box=root.querySelector('.dp-wheel'),svg=box.querySelector('svg'),$=q=>box.querySelector(q),blk=$('.blk'),end=$('.end'),mod=n=>(n%1440+1440)%1440,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const hit=e=>{const b=svg.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;return {m:mod(Math.atan2(x,-y)/2/Math.PI*1440),r:Math.hypot(x,y)/b.width*DW};};
 const paint=(a,n)=>{const w=one?56:Math.max(n,12),s=one?a-28:a,d=dwArc(s,Math.min(s+w,s+1438),146);for(const p of blk.children)p.setAttribute('d',d);end.style.display=one?'none':'';if(!one){end.children[0].setAttribute('d',dwArc(a+n-Math.min(26,n/2),a+n,146));end.children[1].setAttribute('d','M'+dwAt(a+n-9,137)+'L'+dwAt(a+n-9,155)+(n>=40?'M'+dwAt(a+n-17,137)+'L'+dwAt(a+n-17,155):''));}};
 const show=()=>{const [a,n]=get();if(!Number.isFinite(a))return;if(!G&&!tween)paint(a,n);const z=a+n;$('.mid b').textContent=clock(a);$('.mid span').innerHTML=one?'':clock(day&&z===1440?1440:z%1440)+'까지<br>'+spanText(n);
  blk.setAttribute('aria-valuenow',a);blk.setAttribute('aria-valuetext',clock(a));end.setAttribute('aria-valuenow',z);end.setAttribute('aria-valuetext',clock(z%1440)+', '+spanText(n));};
 let G=null,tween=0;if(pen)box.style.setProperty('--pen',pen);
 const put=(a,n)=>{a=mod(a);n=Math.max(min,Math.min(day?1440-a:1430,n));const [x,y]=get();if(x===a&&y===n)return;set(a,n);if(G)try{navigator.vibrate?.(4);}catch(_){}};
 const move=a=>{a=mod(a);const n=get()[1];put(day&&!one?Math.min(a,1440-n):a,n);show();};
 const slide=from=>{cancelAnimationFrame(tween);tween=0;const [a,n]=get();if(still||!Number.isFinite(from)){show();return;}const d=((a-from+720)%1440+1440)%1440-720,t0=performance.now(),go=t=>{const k=Math.min(1,(t-t0)/180),e=1-(1-k)**3;paint(from+d*e,n);tween=k<1?requestAnimationFrame(go):0;if(!tween)show();};tween=requestAnimationFrame(go);};
 svg.addEventListener('pointerdown',e=>{
  if(e.button||G)return;const h=hit(e);if(h.r<112)return;const [a,n]=get(),off=mod(h.m-a);e.preventDefault();cancelAnimationFrame(tween);tween=0;
  const pull=!one&&off>=n-Math.min(30,n/2)&&off<=n+16,on=one?off<45||off>1395:off<=n||off>1415;
  svg.setPointerCapture(e.pointerId);
  if(!pull&&!on){G=null;const from=a;move(Math.round(h.m/10)*10-(one?0:Math.min(30,Math.floor(n/20)*10)));slide(from);const b=get()[0];G={id:e.pointerId,kind:'a',m:h.m,raw:b,n};box.classList.add('up');return;}
  G={id:e.pointerId,kind:pull?'b':'a',m:h.m,raw:pull?n:a,n};box.classList.add('up',pull?'pull':'move');try{navigator.vibrate?.(8);}catch(_){}
 });
 svg.addEventListener('pointermove',e=>{
  if(!G||e.pointerId!==G.id)return;const m=hit(e).m;let d=m-G.m;if(!d)return;if(d>720)d-=1440;if(d<-720)d+=1440;G.m=m;G.raw+=d;cancelAnimationFrame(tween);tween=0;
  if(G.kind==='b'){const a=get()[0],top=day?1440-a:1430,v=Math.max(min,Math.min(top,G.raw));put(a,Math.round(v/10)*10);paint(a,v);}
  else{const [,n]=get();let v=mod(G.raw);if(day&&!one)v=Math.min(v,1440-n);move(Math.round(v/10)*10);paint(v,n);}
  show();
 });
 const up=e=>{if(!G||e.pointerId!==G.id)return;const free=G.kind==='a'?G.raw:NaN;G=null;box.classList.remove('up','pull','move');show();if(Number.isFinite(free)&&!tween)show();};
 svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
 svg.addEventListener('keydown',e=>{const k={ArrowRight:10,ArrowUp:10,ArrowLeft:-10,ArrowDown:-10,PageUp:60,PageDown:-60}[e.key];if(!k)return;e.preventDefault();const [a,n]=get();if(e.target.closest('.end')){put(a,n+k);show();}else move(a+k);});
 box.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(b)move(get()[0]+ +b.dataset.w);});
 show();return {show};
}
/* 처음 여는 시계가 가리킬 때: 오늘이면 곧 다가올 정각, 다른 날이면 저녁 7시 */
const wheelStart=day=>day===todayStr()&&nowMins()<1320?Math.ceil((nowMins()+1)/60)*60:1140;
/* 일지 안의 시각 칸(.t24)을 누르면 같은 시계가 종이 한 장으로 열린다 */
function timeSheet(input){
 const label=input.getAttribute('aria-label')||'시각',id=input.dataset.taskTime,was=input.value;let t=timeMins(was);if(!Number.isFinite(t))t=wheelStart(selected);
 const put=v=>{const el=input.isConnected?input:id&&host?.querySelector('[data-task-time="'+CSS.escape(id)+'"]');if(!el){showToast('화면이 바뀌어서 넣지 못했어요. 다시 골라 주세요.');return;}el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));};
 const d=sheet(wheelHtml()+'<div class="t24-end">'+dpBtn('t-put','이대로 정하기','check','main')+(id&&was?'<button type="button" class="dp-quiet" data-sd="t-off">시각 지우기</button>':'')+'<button type="button" class="dp-quiet" data-sd="close">닫기</button></div>',label,a=>{if(a==='t-put')put(clock(t));else if(a==='t-off')put('');return true;});
 dayWheel(d,{get:()=>[t,0],set:a=>{t=a;},one:true});
}
function setTaskTime(id,time){change(v=>{
 const t=array(v.tasks).find(x=>x.id===id);if(!t)return;const e=effectiveEvents(selected,v).find(x=>x.title===t.title&&Number.isFinite(timeMins(x.time)));
 if(!time){if(e&&!e.routineId)v.events=array(v.events).filter(x=>x.id!==e.id);return;}
 if(e){v.events=[...array(v.events).filter(x=>x.id!==e.id),{...e,time}];return;}
 v.events=[...array(v.events),{id:uid(),title:t.title,time,duration:Math.max(10,Math.min(1440-timeMins(time),taskMins(t)||60))}];
});}
let timeSave=0;const timeLater=ms=>{clearTimeout(timeSave);timeSave=setTimeout(()=>{if(!dirty||!host?.isConnected)return;if(saving){timeLater(400);return;}void save();},ms);};
function plannerView(v,s,time,extra){
 const today=selected===todayStr(),past=selected<todayStr(),ask=today&&!routineEdit&&!wizard?missedAsk(v,plannerEmpty(v,s))||weakAsk(v):'';
 if(ask&&plannerEmpty(v,s)&&plannerWrite!==selected)return ask;
 if(plannerEmpty(v,s)&&plannerWrite!==selected&&!routineEdit){if(wizard)return '';const again=planAgain(selected);if(again)return planAsk(again);let intro=true;try{intro=!localStorage.getItem("nn-plan-intro-seen")}catch{}if(intro)return '<section class="dp-ask"><strong>'+(past?'이날은 적어 둔 게 없어요':(today?'오늘':'이날')+' 뭐 할지<br>제가 짜 볼까요?')+'</strong><p>'+(past?'그날 한 것을 지금 적어 둘 수도 있어요.':'몇 가지만 고르면 할 일과 시간을 채워 드려요.')+'</p><div>'+(past?'':dpBtn('wizard','좋아요, 짜 주세요','plan','main'))+dpBtn('planner-write',past?'적어 두기':'직접 적을게요','pen')+'</div></section>';}
 const list=array(v.tasks),finished=list.length>0&&list.every(t=>t.done),memo=String(v.memo||'');
 const head=finished?'<section class="dp-finish"><strong>'+(today?'오늘':'이날')+' 할 일, <span>다 했어요</span></strong><p><span>할 일 '+list.length+'개</span>'+(s.minutes?'<span>공부 '+spanText(s.minutes)+'</span>':'')+(s.done?'<span>복습 '+s.done+'문제</span>':'')+'</p></section>':plannerNow(v);
 const links=linkedEvents(selected);
 return ask+(links.length?'<p class="dp-links">'+links.map(x=>'<button type="button" data-sd="quick-edit" data-id="'+E(x.id)+'" aria-label="'+E(x.title)+' 고치기">'+E(x.title)+'</button>').join('')+'</p>':'')+head+plannerGrid(v,s)+plannerList(v)+plannerShots(v)+(past?'':alarmRow(v))+plannerFilm()+
 '<label class="dp-line"><span>'+(today?'오늘':'이날')+' 한 줄 <small>안 써도 돼요</small></span><textarea data-field="memo" maxlength="2000" rows="'+Math.min(8,Math.max(1,memo.split('\n').length,Math.ceil(memo.length/26)))+'">'+E(memo)+'</textarea></label>'+
 plannerFold('time','시간표 · 루틴 고치기',time)+plannerFold('more','우선순위 · 목표 시간 · 만족도',extra);
}
/* 화면을 열어 둔 채 시간이 지나면 '지금 할 것'만 바꾼다. 쓰던 글은 건드리지 않는다. */
function plannerTick(){if(!host?.isConnected||mode!=='day'||selected!==todayStr()||saving)return;const el=host.querySelector('.dp-now');if(!el||el.contains(document.activeElement))return;const box=document.createElement('div');box.innerHTML=plannerNow(page().value);if(box.firstElementChild&&box.innerHTML!==el.outerHTML)el.replaceWith(box.firstElementChild);}
function dayView(v,l){
 const s=stats(selected),planned=Math.max(0,Number(v.minutes)||0);const time=timeline(v);
 const goals=textarea('오늘의 우선순위',v.goal,'data-field="goal"');
 const study='<section class="sd-study"><h3>공부 시간</h3>'+row('목표 (분)',v.minutes??'','type="number" min="0" max="1440" data-field="minutes"')+'<strong>'+s.minutes+'분</strong><small>집중 타이머 기록 · '+s.done+'문제 복습</small>'+(planned?'<progress value="'+Math.min(s.minutes,planned)+'" max="'+planned+'"></progress>':'')+'</section>';
 const memo=cards(l==='C'?'오늘의 메모':'메모',textarea('하루 회고',v.memo,'data-field="memo"'),v,'sd-memo');
 const mood='<div class="sd-mood"><h3>오늘의 만족도</h3>'+Array.from({length:5},(_,i)=>btn('mood',i<Number(v.mood)?'★':'☆','', 'data-id="'+(i+1)+'" aria-label="'+(i+1)+'점" aria-pressed="'+(i+1===Number(v.mood))+'"')).join('')+'</div>';
 const linked=linkedEvents(selected).length?'<div class="sd-linked"><h3>월간 · 주간 일정</h3>'+linkedEvents(selected).map(x=>'<p>'+E(x.title)+'</p>').join('')+'</div>':'';
 if(l==='A')return plannerView(v,s,time,goals+study+mood);
 if(l==='B')return linked+tasks(v)+ '<div class="sd-pair">'+cards('학습 집중 영역',goals+study,v)+time+'</div>'+mood+memo;
 return linked+'<div class="sd-pair">'+cards('오늘의 우선순위',goals,v)+memo+'</div><div class="sd-pair">'+time+'<div>'+tasks(v,'오늘의 학습 성과')+study+mood+'</div></div>';
}
/* ── 주간 · 형광펜 한 줄 (v20261225-W) ──
   맨 위에 이번 주 목표, 그 아래로 하루가 형광펜 한 줄. 연한 색은 계획, 그 위를 덮은 색은 공부한 시간이고 길이가 곧 시간이다.
   요일을 누르면 그날 할 일이 펼쳐진다. 적는 칸은 '+ 적기'를 눌러야 나온다. 새로 저장하는 것은 없고 있던 기록만 읽는다. */
const weekly=()=>mode==='week'&&layout()==='A';
const weekName=d=>{const t=date(shift(week(d),3));return (t.getMonth()+1)+'월 '+['첫째','둘째','셋째','넷째','다섯째'][Math.ceil(t.getDate()/7)-1]+' 주';};
let weekWrite=null,weekOpen=null,weekDrawn='';
/* 하루치 형광펜: 할 일과 공부 루틴에 타이머·앱 공부 기록을 붙인다. 짝이 없는 기록은 따로 한 자루가 된다 */
function weekItems(d,map){
 const v=record('day',d),list=plannerTasks(v,d).map(t=>({id:t.id,title:t.title,study:t.study,done:!!t.done,pen:t.pen,start:t.start,end:t.end,plan:Number.isFinite(t.start)?t.end-t.start:taskMins(t),real:0}));
 for(const e of effectiveEvents(d,v))if(e.routineId&&e.kind==='study'&&!list.some(x=>x.title===e.title)){const a=timeMins(e.time);list.push({title:e.title,pen:penOf(e.title,map),start:a,end:a+rDuration(e),plan:rDuration(e),real:0});}
 const runs=studyRuns(d);
 for(const [id,r] of Object.entries(data.arkFocus||{})){
  const min=Number(r?.minutes)||0;if(r?.day!==d||min<=0)continue;const mine=runs.filter(x=>x.id===id),title=text(r.title,180),meet=x=>mine.reduce((n,y)=>n+Math.max(0,Math.min(x.end,y.b)-Math.max(x.start,y.a)),0);
  const to=(title&&!r.app&&list.find(x=>x.title===title))||((!title||r.app)&&list.filter(x=>Number.isFinite(x.start)&&meet(x)>0).sort((a,b)=>meet(b)-meet(a))[0])||list.find(x=>x.extra&&x.title===(title||'공부'));
  if(to)to.real+=min;else list.push({extra:true,title:title||'공부',pen:title?penOf(title,map):pens[3],start:mine[0]?.a??NaN,end:NaN,plan:0,real:min});
 }
 const at=x=>Number.isFinite(x.start)?x.start:1e4;return list.map(x=>({...x,real:Math.round(x.real)})).sort((a,b)=>at(a)-at(b));
}
/* 형광펜 위에 적을 이름. 자리가 좁으면 앞말만, 그것도 안 들어가면 비운다. room 은 글자 수 */
function weekLabel(title,room){const n=planBase(String(title).split(' · ').pop().replace(/\s*\d+\s*분$/,'').trim());return n.length<=room?n:(n=>n.length<=room?n:'')(n.split(' ')[0]);}
/* 목표가 얼마나 됐는지는 이번 주 할 일에서 센다. 셀 것이 없는 목표는 눌러서 끝낸 표시만 한다 */
function weekGoal(t,ds){
 const title=String(t.title??''),made=/^(.*) · ([^·]+) \(\d+일, \d+분\)$/.exec(title),focus=made&&Object.keys(focusNames).find(k=>focusNames[k]===made[2]);
 const hit=n=>focus?planTopics[focus].some(p=>n.startsWith(made[1]+' · '+p+' ')):n===title||planBase(n)===title,days=ds.map(d=>array(record('day',d).tasks).filter(x=>hit(String(x.title??'')))).filter(x=>x.length);
 return {hit,name:goalText(focus?made[1]+' · '+made[2]:title),all:days.length,ok:days.filter(x=>x.every(y=>y.done)).length};
}
function weekHead(){
 const now=week(selected)===week(todayStr());
 return '<div class="dp-top dw-top"><div class="sd-pagehead">'+btn('prev','‹','','aria-label="이전 기간"')+'<label class="dp-date'+(weekName(selected).length>8?' long':'')+'"><strong>'+weekName(selected)+'</strong><input type="date" aria-label="날짜 이동" data-date-select value="'+selected+'"></label>'+btn('next','›','','aria-label="다음 기간"')+'</div>'+diaryNav()+'</div>'+(now?'':'<p class="dp-back dw-back">'+btn('today','이번 주로 돌아가기')+'</p>');
}
function weekPaper(v){
 const first=week(selected),ds=Array.from({length:7},(_,i)=>shift(first,i)),today=todayStr(),map=subjectPens(),writing=weekWrite===first,goals=array(v.tasks);
 const open=weekOpen?.week===first?weekOpen.day:ds.includes(today)?today:'',fresh=weekDrawn!==book+first;weekDrawn=book+first;
 const days=ds.map(d=>{const items=weekItems(d,map),plain=[...linkedEvents(d),...effectiveEvents(d).filter(e=>!e.routineId&&!items.some(x=>x.title===e.title))];return {d,items,plain,sum:stats(d).minutes};});
 const total=Math.round(days.reduce((n,x)=>n+x.sum,0)),aim=ds.reduce((n,d)=>n+Math.max(0,Number(record('day',d).minutes)||0),0);
 const ended=ds[6]<today,thisWeek=ds.includes(today);
 /* 가장 긴 날이 줄 끝에 닿게 맞추고, 짧은 주에도 세 시간을 한 줄로 잡아 조금 한 날이 길어 보이지 않게 한다.
    여섯 시간이 넘는 날은 그 줄만 좁혀 담아서 다른 날의 이름이 사라지지 않게 한다 */
 const wide=x=>Math.max(x.plan,x.real,18),long=x=>x.items.reduce((n,y)=>n+wide(y),0),scale=Math.min(360,Math.max(190,...days.map(long)));
 const goal='<section class="dw-goal"><div class="dp-head"><h3>'+vowWhen(first)+' 목표</h3><button type="button" class="dp-btn" data-sd="week-write" aria-expanded="'+writing+'">'+(writing?'다 적었어요':'<b aria-hidden="true">+</b> 적기')+'</button></div>'+
  goals.map(t=>{const g=weekGoal(t,ds),part=t.done?100:g.all?Math.round(g.ok/g.all*100):0;return '<div class="dw-g" style="--pen:'+penOf(String(t.title??''),map)+';--part:'+part+'%"><label><input type="checkbox" data-task="'+E(t.id)+'"'+(t.done?' checked':'')+'><span>'+E(g.name)+'</span></label>'+(writing?btn('task-remove','×','sd-remove','aria-label="'+E(g.name)+' 삭제" data-id="'+E(t.id)+'"'):t.done||g.all?'<small>'+(t.done?'다 했어요':g.all+'일 중 '+g.ok+'일')+'</small>':'')+'</div>';}).join('')+
  (goals.length||writing?'':'<p class="dw-none">꼭 해낼 일을 적어 보세요.</p>')+
  (writing?'<form class="sd-add" data-form="task"><input aria-label="목표 추가" name="title" maxlength="180" placeholder="목표" required enterkeyhint="done"><button type="submit" aria-label="목표 추가">+</button></form><p class="dw-sub">날짜가 있는 일정</p>'+eventRows(v)+'<form class="sd-add sd-add-event" data-form="event"><input name="when" type="date" aria-label="날짜" value="'+(ds.includes(today)?today:first)+'" min="'+first+'" max="'+ds[6]+'" required><input name="title" aria-label="일정 내용" placeholder="일정" maxlength="120" required enterkeyhint="done"><button type="submit" aria-label="일정 추가">+</button></form>'+(v.vow?'':'<p class="dw-sub">'+btn('vow-edit','+ 다짐 적기','dp-btn')+'</p>'):'')+'</section>';
 /* 요일과 시간 칸을 뺀 형광펜 자리의 너비. 이름이 들어갈지 이걸로 잰다 */
 const room=Math.max(120,(host.clientWidth||330)-92);
 const line=(x,i)=>{const all=long(x),full=Math.max(scale,all);return '<span class="dw-b" style="width:'+(all/full*100).toFixed(2)+'%">'+x.items.map((y,j)=>{const w=wide(y),label=weekLabel(y.title,Math.floor((w/full*room-11)/15.2));return '<span class="dw-s'+(x.items[j-1]?.pen===y.pen?' same':'')+'" style="--pen:'+y.pen+';width:'+(w/all*100).toFixed(2)+'%">'+(y.real?'<i style="width:'+(y.real/w*100).toFixed(1)+'%;animation-delay:'+(i*90+j*130)+'ms"></i>':'')+(label?'<b>'+E(label)+'</b>':'')+'</span>';}).join('')+'</span>';};
 const row=(x,i)=>{
  const {d,items,plain,sum}=x,on=d===open,past=d<today,now=d===today,n=new Date().getHours()*60+new Date().getMinutes();
  /* 오늘은 지금 할 것 하나에만 시작 단추를 단다 */
  const left=now?items.filter(y=>y.id&&!y.done):[],go=left.find(y=>y.start<=n&&n<y.end)||left.find(y=>y.start>n)||left[0];
  const say='<span class="dw-d">'+dayNames[i]+'<small'+(plain.length?' class="has"':'')+'>'+date(d).getDate()+'</small></span>';
  const told=(date(d).getMonth()+1)+'월 '+date(d).getDate()+'일 '+dayNames[i]+'요일, '+(sum?'공부 '+spanText(Math.round(sum)):'공부 기록 없음')+(items.length?', 할 일 '+items.map(y=>goalText(y.title)).join(', '):'')+(plain.length?', 일정 '+plain.map(y=>y.title).join(', '):'');
  return '<div class="dw-day'+(now?' now':'')+'"><button type="button" class="dw-row" data-sd="week-day" data-date="'+d+'" aria-expanded="'+on+'" aria-controls="dw-'+d+'" aria-label="'+E(told)+'">'+say+'<span class="dw-l">'+(items.length?line(x,i):plain.length?'<em>'+E(plain[0].title)+'</em>':'')+'</span><span class="dw-t">'+(sum?Math.floor(Math.round(sum)/60)+':'+String(Math.round(sum)%60).padStart(2,'0'):'')+'</span></button>'+
   '<div class="dw-in" id="dw-'+d+'"'+(on?'':' hidden')+'>'+plain.map(y=>'<div class="dw-i"><span>'+E(y.title)+'</span><time>'+E(y.time||'일정')+'</time></div>').join('')+
   items.map(y=>'<div class="dw-i"><span'+(y.done?' class="done" style="--pen:'+y.pen+'"':'')+'>'+E(goalText(y.title))+'</span>'+(y===go?dpBtn('planner-timer',y.real?'이어서 하기':'시작하기','play','main','data-id="'+E(y.id)+'"'):'<time>'+(y.real?spanText(y.real):y.done?'다 했어요':Number.isFinite(y.start)?clock(y.start)+(past?'':' 예정'):y.plan?spanText(y.plan):'')+'</time>')+'</div>').join('')+
   '<div class="dw-more">'+btn('quick','+ 추가','dp-btn','data-date="'+d+'" aria-label="'+dayNames[i]+'요일에 할 일이나 일정 추가"')+btn('date',(now?'오늘':'이날')+' 일지 열기','dp-btn','data-date="'+d+'"')+'</div></div></div>';
 };
 const memo=String(v.memo||'');
 const seen=!!v.rvAt,tags=array(v.rvTags).filter(k=>rvTags[k]),again=first<=today&&reviewDay()&&reviewDue()!==first,look=again||tags.length?'<section class="dw-look">'+(tags.length?'<p>'+tags.map(k=>'<span style="--pen:'+penShow(pens[rvTags[k][1]])+'">'+rvTags[k][0]+'</span>').join(' ')+'</p>':'')+(again?dpBtn('review',seen?'돌아본 것 다시 보기':(thisWeek?'이번 주':'이 주')+' 돌아보기',seen?'check':'pen','','data-date="'+first+'"'):'')+'</section>':'';
 return vowSign(v,first)+goal+'<section class="dw-week'+(fresh?' fresh':'')+'"><div class="dw-sum">'+(total||!ended?'<small>'+(thisWeek?'이번 주':'이 주에')+' 공부한 시간</small>':'')+'<strong>'+(total?spanText(total):ended?'기록이 없어요':'아직 0분')+'</strong>'+(aim?'<span>목표 '+spanText(aim)+'</span>':'')+'</div>'+days.map(row).join('')+'</section>'+
  '<label class="dp-line"><span>주간 회고 <small>안 써도 돼요</small></span><textarea data-field="memo" maxlength="2000" rows="'+Math.min(8,Math.max(1,memo.split('\n').length,Math.ceil(memo.length/26)))+'">'+E(memo)+'</textarea></label>'+look+
  '<div class="sd-icon-tools dw-tools" role="group" aria-label="일지 도구">'+dpBtn('wizard','계획 짜기','plan','','aria-expanded="'+!!wizard+'"')+dpBtn('layout','속지 바꾸기','pen','','aria-expanded="'+layoutPicker+'"')+'</div>';
}
const focusNames={review:'복습',vocab:'단어 암기',questions:'문제 풀이',notes:'개념 정리',mixed:'균형 학습'};
/* 질문으로 짠 계획이 하루에 넣는 할 일 이름. 주간 목표가 며칠이나 됐는지 셀 때도 이 이름으로 찾는다 */
const planTopics={review:['밀린 복습','오답 다시 풀기'],vocab:['단어 암기','뜻 가리고 확인'],questions:['문제 풀이','오답 원인 정리'],notes:['핵심 개념 정리','개념 예제 확인'],mixed:['단어 · 개념 복습','문제 풀이 · 오답 정리']};
const rhythmNames={light:'여유롭게',balanced:'균형 있게',focus:'집중해서'};
const timeMins=s=>/^\d{2}:\d{2}$/.test(s||'')?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const eventInHour=(t,h)=>{const n=timeMins(t.time),start=Number(h)*60;return Number.isFinite(n)&&n<start+60&&n+Math.max(1,Number(t.duration)||1)>start;};
function wizardQuestions(w){
 const topics=[...new Set([...array(data.questions).map(x=>x.part),...array(data.notes).map(x=>x.part)].filter(x=>typeof x==='string'&&x.trim()))].sort((a,b)=>a.localeCompare(b,'ko'));
 return [
  {id:'scope',q:'어느 기간의 계획을 세울까요?',opt:[['day','하루'],['week','일주일'],['month','한 달']]},
  {id:'focus',q:'어떤 공부부터 할까요?',opt:Object.entries(focusNames)},
  {id:'topic',q:'어느 단원을 공부할까요?',opt:[['all','공책 전체'],...topics.slice(0,16).map((t,i)=>['t'+i,t])],topics,custom:'직접 입력'},
  {id:'mins',q:'하루에 얼마나 공부할 수 있어요?',opt:[['30','30분'],['60','1시간'],['90','1시간 30분'],['120','2시간'],['180','3시간'],['240','4시간']]},
  {id:'start',q:'몇 시부터 공부할까요?',opt:[...['08:00','10:00','14:00','18:00','20:00'].map(t=>[t,t]),['flex','시간은 유동적으로']]},
  ...(w.scope==='day'?[]:[{id:'days',q:'어느 날에 공부할까요?',opt:[['weekdays','평일만'],['daily','매일'],['weekends','주말만'],['alternate','하루 걸러']] }]),
  {id:'pace',q:'어떤 리듬으로 공부하고 싶어요?',opt:Object.entries(rhythmNames)},
  {id:'exam',q:'다가오는 시험이나 중요한 마감이 있나요?',opt:[['none','없어요 / 건너뛰기']],exam:true}
 ];
}
function wizardHtml(){
 if(!wizard)return '';const w=wizard,qs=wizardQuestions(w),q=qs[w.step],progress=Math.min(w.step+1,qs.length);
 const top='<section class="sd-wizard" aria-label="질문형 계획 도우미"><div class="sd-wiz-head"><b>다이어리 채우기</b>'+btn('wizard-close','닫기')+'</div><progress max="'+qs.length+'" value="'+progress+'"></progress>';
 if(q){const custom=q.custom?'<form data-form="wizard-topic" class="sd-wiz-custom"><label>원하는 단원 직접 입력<input name="topic" maxlength="80" required placeholder="예: RC5 동사"></label><button type="submit">다음</button></form>':'';
 const exam=q.exam?'<form data-form="wizard-exam" class="sd-wiz-custom"><label>시험 또는 마감 이름<input name="title" maxlength="80" required placeholder="예: 토익 시험"></label><label>날짜<input name="day" type="date" min="'+todayStr()+'" required></label><button type="submit">다음</button></form>':'';
 return top+'<small>'+progress+' / '+qs.length+' · '+E(w.day)+' 기준</small><h3>'+E(q.q)+'</h3><div class="sd-wiz-options">'+q.opt.map(([id,l])=>btn('wizard-answer',l,'','data-id="'+E(id)+'"')).join('')+'</div>'+custom+exam+(w.step?btn('wizard-back','이전'):'')+'</section>';}
 const plan=makePlan(w),first=plan.days[0];
 return top+'<h3>이대로 다이어리를 채울까요?</h3><div class="sd-plan-summary"><b>'+E(plan.topic)+'</b><span>'+plan.days.length+'일 · 총 '+Math.floor(plan.total/60)+'시간 '+plan.total%60+'분</span></div>'+
 (first?'<div class="sd-plan-preview"><b>'+E(first.day)+' · 첫날 계획</b>'+first.tasks.map(t=>'<div><span>'+E(t.time||'시간 자유')+'</span> '+E(t.title)+'</div>').join('')+'</div>':'<p>선택한 기간에 해당하는 앞으로의 날짜가 없어요. 날짜나 요일을 다시 선택해 주세요.</p>')+
 (plan.days.length>1?'<details><summary>날짜별 전체 계획 확인</summary>'+plan.days.map(d=>'<p>'+E(d.day)+' · '+d.mins+'분'+(d.adjusted?' · 시간 조정 필요':'')+'</p>').join('')+'</details>':'')+
 (plan.exam?'<p>시험 일정: '+E(plan.exam.day)+' '+E(plan.exam.title)+'</p>':'')+
 (plan.adjusted?'<p class="sd-plan-notice">기존 일정과 겹치는 날은 시간을 옮기거나 자유 시간으로 남겼어요. 기존 일정은 수정하지 않아요.</p>':'')+
 '<small>월간·주간·일간 속지에 연결해서 채워요. 실제 공부 기록이나 회고는 건드리지 않으며, AI 이용권을 사용하지 않아요.</small><div class="sd-controls">'+btn('wizard-back','이전')+btn('wizard-apply','다이어리 채우고 저장','sd-primary',plan.days.length?'':'disabled')+'</div></section>';
}
// Split selected study time into focused work, with rest gaps between blocks.
function makePlan(w){
 const a=w.answers,topic=a.topic==='all'?book:(a.topic||book),focus=focusNames[a.focus]?a.focus:'mixed',mins=[30,60,90,120,180,240].includes(+a.mins)?+a.mins:60;
 const scope=w.scope,startDay=w.day,first=scope==='month'?month(startDay):scope==='week'?week(startDay):startDay;
 const end=scope==='month'?dstr(new Date(date(first).getFullYear(),date(first).getMonth()+1,0,12)):scope==='week'?shift(first,6):first;
 const ratio=a.pace==='light'?.55:a.pace==='focus'?.75:.65,main=Math.max(5,Math.round(mins*ratio/5)*5),rest=mins-main;
 const exam=a.exam&&typeof a.exam==='object'?a.exam:null,days=[];
 const begin=scope==='day'?first:(first<todayStr()?todayStr():first);
 const cutoff=scope!=='day'&&exam&&exam.day<=end?shift(exam.day,-1):end;
 for(let d=begin,i=0;d<=cutoff&&i<32;d=shift(d,1),i++){
  const wd=date(d).getDay(),rule=a.days||'daily';if(scope!=='day'&&((rule==='weekdays'&&(wd===0||wd===6))||(rule==='weekends'&&wd!==0&&wd!==6)||(rule==='alternate'&&i%2)))continue;
  const existing=record('day',d),titles=planTopics[focus].map((n,j)=>topic+' · '+n+' '+(j?rest:main)+'분'),dur=[main,rest];
  // Respect manual and generated events. An event without duration reserves one hour.
  const busy=effectiveEvents(d,existing).map(x=>{const start=timeMins(x.time);return [start,start+Math.max(5,Number(x.duration)||60)]}).filter(x=>Number.isFinite(x[0]));
  let cursor=timeMins(a.start),adjusted=false;const tasks=[];
  for(let j=0;j<2;j++){
   const title=titles[j],prior=array(existing.tasks).find(t=>t.title===title),priorEvent=array(existing.events).find(t=>t.title===title);
   if(prior||priorEvent){tasks.push({title,duration:dur[j],time:priorEvent?.time||'',existing:true});continue;}
   let t=cursor;
   if(Number.isFinite(t)){
    for(let attempt=0;attempt<100;attempt++){const collision=busy.filter(x=>t<x[1]&&t+dur[j]>x[0]);if(!collision.length)break;t=Math.ceil(Math.max(...collision.map(x=>x[1]))/5)*5;}
    if(t+dur[j]>23*60){t=NaN;adjusted=true;}else{if(t!==cursor)adjusted=true;busy.push([t,t+dur[j]]);cursor=t+dur[j]+(a.pace==='light'?10:5);}
   }
   tasks.push({title,duration:dur[j],time:Number.isFinite(t)?clock(t):''});
  }
  days.push({day:d,mins,tasks,adjusted,goal:topic+' · '+focusNames[focus]});
 }
 return {topic,focus,mins,days,total:days.length*mins,exam,adjusted:days.some(d=>d.adjusted)};
}
function planChange(k,fn){const d=draftFor(k);const before=JSON.stringify(d.value);fn(d.value);if(before===JSON.stringify(d.value))return;d.dirty=true;dirty=true;unsavedBooks.add(owner);status='저장 대기 중';}
function pushTask(v,title,study){if(!array(v.tasks).some(t=>t.title===title))v.tasks=[...array(v.tasks),{id:uid(),title,done:false,...(study?{study}:{})}];}
function applyPlan(plan){
 for(const d of plan.days)planChange(key('day',d.day),v=>{
  const old=Number(v.minutes)||0;let added=0;
  for(const t of d.tasks){if(!array(v.tasks).some(x=>x.title===t.title)){pushTask(v,t.title);added+=t.duration;}
   if(t.time&&!array(v.events).some(x=>x.title===t.title))v.events=[...array(v.events),{id:uid(),title:t.title,time:t.time,duration:t.duration,guided:true}];}
  if(added)v.minutes=Math.min(1440,old+added);
  if(!String(v.goal||'').includes(d.goal))v.goal=[v.goal,d.goal].filter(Boolean).join('\n').slice(0,2000);
 });
 for(const scope of ['week','month']){
  const groups=new Map();for(const d of plan.days){const k=key(scope,d.day);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(d);}
  for(const [k,ds] of groups)planChange(k,v=>{pushTask(v,plan.topic+' · '+focusNames[plan.focus]+' ('+ds.length+'일, '+ds.reduce((a,d)=>a+d.mins,0)+'분)');});
 }
 if(plan.exam)planChange(key('month',plan.exam.day),v=>{if(!array(v.events).some(x=>x.day===plan.exam.day&&x.title===plan.exam.title))v.events=[...array(v.events),{id:uid(),day:plan.exam.day,title:plan.exam.title,guided:true}];});
}
/* ── 하루 계획: 루틴 먼저, 시간대는 내가 (v20261225-O) ──
   1 매번 같은 일(루틴)을 적고 2 남는 시간에 할 일 블록을 끌어다 놓는다 (v20261225-Q).
   새 저장 자리는 만들지 않는다. 루틴은 pref:routines, 공부는 그날 쪽의 tasks·events(band 표시), 다음에 또 쓸 시간대는 pref:bands.
   잠은 repeat:'none' 이라 시간표에 나오지 않고, 하루의 처음과 끝만 정한다. */
/* 할 일을 만들 때 고르는 예시와 그 색 */
const planJobs=[['단어 외우기','#f8dd90',60],['문제 풀기','#b2ccf1',60],['오답 다시 보기','#ccbef0',40],['개념 정리','#f4c0d3',40]];
/* 블록 하나의 길이. 블록을 만들거나 고칠 때 정한 시간으로 다음에도 나온다 (v20261225-Z) */
const jobMins=m=>(m=Number(m))>=20&&m<=1440?m:60;
/* 할 일 블록은 직접 만든다. pref:jobs 의 events 에 {id,title,duration,color} 로 남고, 위의 네 가지는 만들 때 고르는 예시일 뿐이다 (v20261226-D).
   전에 시간을 직접 정해 둔 블록(mins)은 쓰던 것이므로 만든 블록으로 본다 */
const jobsOf=v=>Array.isArray(v?.events)?v.events.filter(j=>j&&typeof j.id==='string'&&typeof j.title==='string'&&j.title):Object.keys(v?.mins||{}).map(n=>({id:'mins:'+n,title:n,duration:v.mins[n],color:planJobs.find(([x])=>x===n)?.[1]}));
const planJobList=()=>jobsOf(record('pref','jobs'));
const planBase=t=>String(t||'').replace(/ \d+$/,'');
const planSleep=()=>routineList().find(r=>r.sleep&&Number.isFinite(timeMins(r.time)));
const nowMins=()=>{const d=new Date();return d.getHours()*60+d.getMinutes();};
/* 그날 비어 있는 시간. skip 은 지금 고치는 중이라 비켜 볼 일정의 id */
/* 하루는 늘 0시부터 24시까지다. 잠은 정한 시간만 막는다. past 면 오늘 지난 시간에도 놓을 수 있다 (v20261228-T) */
function planSlots(d,skip=[],past=false){
 const s=planSleep(),fixed=effectiveEvents(d).filter(e=>Number.isFinite(timeMins(e.time))&&!skip.includes(e.id)).map(e=>({a:timeMins(e.time),b:Math.min(1440,timeMins(e.time)+Math.max(10,Number(e.duration)||60)),name:goalText(e.title)}));
 const from=0,to=24;
 if(s){const a=timeMins(s.time),n=rDuration(s),b=(a+n)%1440,quiet=a>=b||a<240;if(a<b)fixed.push({a,b,name:s.title,quiet});else{fixed.push({a,b:1440,name:s.title,quiet});if(b)fixed.push({a:0,b,name:s.title,quiet});}}
 const gone=d<todayStr()?1440:d===todayStr()?Math.min(to*60,Math.ceil(nowMins()/10)*10):0;
 fixed.sort((x,y)=>x.a-y.a);
 const why=m=>{const x=fixed.find(x=>m<x.b&&m+10>x.a);return x?x.name+' 시간이에요.':!past&&m<gone?'이미 지난 시간이에요.':m<from*60||m+10>to*60?'하루를 벗어난 시간이에요.':'';};
 const cut=(lo,hi)=>{const out=[];let a=null;for(let m=lo;m<=hi;m+=10){const ok=m<hi&&!why(m);if(ok&&a===null)a=m;if(!ok&&a!==null){out.push({a,b:m});a=null;}}return out;};
 return {from,to,fixed,gone,why,cut,free:cut(from*60,to*60).reduce((n,x)=>n+x.b-x.a,0)};
}
/* 지난번에 '다음에도 이 시간에'로 남긴 시간대를 이날의 빈 시간에 맞춘다. 20분도 안 남은 토막은 버린다 */
function planAgain(d){
 const p=record('pref','bands');if(!p.on||d<todayStr())return null;const s=planSlots(d);
 let bands=array(p.bands).filter(x=>Number.isFinite(timeMins(x?.time))).flatMap(x=>{const a=timeMins(x.time);return s.cut(a,Math.min(1440,a+(Number(x.duration)||60))).filter(y=>y.b-y.a>=20).slice(0,1).map(y=>({...y,title:text(x.title,120)||planJobs[0][0],...(x.study?.kind?{study:{kind:x.study.kind}}:{})}));});
 if(bands.some(x=>x.study))bands=shareInto(bands,d);
 return bands.length?{s,bands,last:p.day===shift(d,-1)?'어제처럼':'지난번처럼'}:null;
}
/* ── 시험까지 나눈 하루 몫 (v20261228-V) ──
   시험일이 있으면 아직 안 본 단어와 문제, 요점을 시험 전날까지 똑같이 나눠 '단어 13개' 같은 블록으로 권한다. 날마다 남은 것으로 다시 나누므로 못 한 날이 있어도 밀리지 않는다.
   할 일에는 study:{kind,n,ids} 가 붙는다. ids 는 처음 시작할 때 정해져서 다시 열어도 같은 것이 나온다. 시험에 안 나오는 단원(off)과 지난번 몫은 pref:share 에 적는다. */
const shareNames={memo:'단어',quiz:'문제',note:'요점',weak:'다시 볼 것'},shareKinds=['memo','quiz','note'],shareTitle=(k,n)=>shareNames[k]+' '+n+(k==='note'?'장':'개'),shareZero=()=>({memo:0,quiz:0,note:0});
/* 요점은 떠올리기나 빈칸학습을 한 번이라도 했으면(n.kp) 본 것으로 센다 */
const shareNotes=()=>typeof kpParse==='function'?array(data.notes).filter(n=>n?.id!=null&&kpParse(n.content)):[];
const shareBank=()=>[...courseUniqueBank(data.questions),...shareNotes().map(n=>({id:n.id,type:'note',part:n.part||'기타',question:n.title||'요점',answer:n.content,kp:n.kp}))];
const shareNew=(q,t)=>q.type==='note'?!q.kp:courseNew(q,t);
const shareExam=(exam='')=>{const e=data.goal?.examDate>=todayStr()?data.goal.examDate:exam;return e>todayStr()?e:'';},shareWeek=()=>Array.isArray(data.goal?.week)&&data.goal.week.length?data.goal.week:[0,1,2,3,4,5,6];
const shareOff=()=>new Set(array(record('pref','share').off)),studyOf=t=>t?.study&&shareNames[t.study.kind]&&Number(t.study.n)>0?t.study:null;
/* 그날 할 일에 이미 잡아 둔 개수. open 이면 아직 안 끝낸 것만 */
const shareHeld=(d,skip=[],open=false)=>array(record('day',d).tasks).reduce((o,t)=>{const x=studyOf(t);if(x&&x.kind in o&&!skip.includes(t.title)&&!(open&&t.done))o[x.kind]+=Number(x.n);return o;},shareZero());
function shareOf(d,{planned=shareHeld(d),exam='',extra,off=shareOff()}={}){
 const C=globalThis.NoahPlannerCore,t=todayStr(),end=shareExam(exam);if(!C?.shares||!end||d<t||d>=end)return null;
 const bank=shareBank(),held=shareZero();for(let x=t;x<d;x=shift(x,1)){const h=shareHeld(x,[],true);for(const k of shareKinds)held[k]+=h[k];}
 const all=C.shares(bank,{today:t,day:d,exam:end,week:shareWeek(),off,planned,held,extra,isNew:q=>shareNew(q,t),startedToday:q=>q.type==='note'?q.kp?.t===t&&(q.kp.m|0)+(q.kp.s|0)<=1:q.studyStart?q.studyStart===t:courseLast(q,t)===t&&(q.correctCount||0)+(q.wrongCount||0)<=1&&!q.mastered});
 for(const k of shareKinds)all[k].min=C.minutes(all[k].n,C.pace(bank,k));
 return {all,exam:end,left:Math.round((Date.parse(end)-Date.parse(d))/86400000),list:shareKinds.filter(k=>all[k].n>0).map(k=>({id:'share:'+k,title:shareTitle(k,all[k].n),duration:all[k].min,study:{kind:k,n:all[k].n}}))};
}
/* 지난번 시간대에 그날의 새 몫을 넣는다. 남은 몫이 없으면 그 자리는 비운다 */
function shareInto(bands,d){const list=[...shareOf(d)?.list||[],weakJob(d)].filter(Boolean),used=new Set();return bands.flatMap(b=>{if(!b.study)return [b];const x=list.find(x=>x.study.kind===b.study.kind);if(!x||used.has(x.id))return [];used.add(x.id);return [{...b,title:x.title,study:x.study}];});}
/* ── 두 번 이상 틀린 것을 다음 계획으로 (v20261231-B) ──
   시험일이 없어도 나온다. 단어와 문제를 한 블록에 담고, 많아도 한 번에 열 개만 권한다. 어떤 것을 볼지는 놓을 때 정해져서 study.ids 에 적힌다. */
const WEAK_MAX=10;
function weakList(d,mine=[]){
 const t=todayStr(),C=globalThis.NoahPlannerCore;if(!C?.weak||d<t)return [];
 const skip=new Set();for(let x=t;x<=d;x=shift(x,1))for(const y of array(record('day',x).tasks))if(!y.done&&studyOf(y)?.kind==='weak'&&!(x===d&&mine.includes(y.title)))for(const id of array(y.study.ids))skip.add(String(id));
 return C.weak(courseUniqueBank(data.questions),{today:t,day:d,off:shareOff(),skip,last:q=>courseLast(q,t),score:q=>coachRisk(q,t).score});
}
function weakJob(d,{mine=[],ids}={}){
 if(array(record('day',d).tasks).some(t=>!t.done&&studyOf(t)?.kind==='weak'&&!mine.includes(t.title)))return null;
 const all=weakList(d,mine),list=ids?all.filter(q=>ids.has(String(q.id))):all.slice(0,WEAK_MAX);if(!list.length)return null;
 const C=globalThis.NoahPlannerCore,bank=courseUniqueBank(data.questions),n=list.length,sec=['memo','quiz'].reduce((s,k)=>s+list.filter(q=>(q.type==='memo')===(k==='memo')).length*C.pace(bank,k),0);
 return {id:'weak',title:shareTitle('weak',n),duration:C.minutes(n,sec/n),study:{kind:'weak',n,ids:list.map(q=>q.id)},all};
}
/* 오늘 할 일을 다 끝낸 뒤, 오늘 또 틀린 것이 있으면 내일 계획에 넣을지 한 번 묻는다 */
function weakAsk(v){
 const t=todayStr(),list=array(v.tasks);if(!list.length||list.some(x=>!x.done)||record('pref','weak').hide===t)return '';
 const x=weakJob(shift(t,1));if(!x||!x.all.some(q=>q.lastWrong===t))return '';
 const some=[...x.all].sort((a,b)=>(a.type!=='memo')-(b.type!=='memo')).slice(0,3).map(q=>text(q.question,16)+(String(q.question).length>16?'…':''));
 return '<section class="dp-ask missed weak"><strong>두 번 이상 틀린 것 '+x.all.length+'개</strong><p>'+E(some.join(', '))+(x.all.length>3?' 외 '+(x.all.length-3)+'개예요. ':'예요. ')+(x.all.length>x.study.n?'헷갈리는 것부터 '+x.study.n+'개를 ':'')+'내일 계획에 넣어 둘까요?</p><div>'+dpBtn('plan-weak','내일 계획에 넣기','plan','main')+btn('weak-hide','괜찮아요','dp-quiet')+'</div></section>';
}
/* 계획을 채울 때 그날의 몫을 적어 둔다. 다음에 열었을 때 얼마나 못 했는지는 이것과 견준다 */
function shareNote(d){
 const x=shareOf(d,{planned:shareZero()});if(!x)return;const put=shareHeld(d),ahead=d>todayStr()?shareHeld(todayStr(),[],true):shareZero(),per={},seen={};
 if(!shareKinds.some(k=>put[k])&&!record('pref','share').day)return;
 for(const k of shareKinds){const a=x.all[k];per[k]=put[k]||a.started?a.quota:0;seen[k]=a.seen-a.started+(d>todayStr()?a.started+ahead[k]:0);}
 planChange('pref:share',v=>{v.day=d;v.per=per;v.put=put;v.seen=seen;});
}
/* 못 하고 지나간 날이 있으면 오늘 몫을 새로 알려 준다. 오늘 몫을 이미 놓았으면 묻지 않는다 */
function missedAsk(v,empty){
 if(array(v.tasks).some(t=>shareKinds.includes(studyOf(t)?.kind)))return '';const base=record('pref','share');if(!base.day||base.day>=todayStr())return '';
 const x=shareOf(todayStr());if(!x?.list.length)return '';const gone=globalThis.NoahPlannerCore.missed(base,x.all,todayStr(),shareWeek()),kinds=shareKinds.filter(k=>gone[k]>0),sum=kinds.reduce((n,k)=>n+gone[k],0);if(!sum)return '';
 const more=kinds.reduce((n,k)=>n+Math.max(0,x.all[k].quota-(Number(base.per?.[k])||0)),0),days=x.all[kinds[0]].days,top=Math.max(1,...days.map((_,i)=>shareKinds.reduce((n,k)=>n+(x.all[k].days[i]?.n||0),0)));
 const bars='<div class="ex-bars" aria-hidden="true">'+days.slice(0,7).map((y,i)=>{const n=shareKinds.reduce((n,k)=>n+(x.all[k].days[i]?.n||0),0);return '<span><b>'+n+'</b><i style="height:'+Math.round(6+n/top*22)+'px"></i>'+(i?dayNames[(date(y.day).getDay()+6)%7]:'오늘')+'</span>';}).join('')+'</div>';
 return '<section class="dp-ask missed"><strong>오늘은 '+x.list.map(y=>y.title).join(', ')+'면 돼요</strong><p>못 한 '+sum+'개는 시험 전날까지 '+days.length+'일에 나눠 뒀어요. '+(more?'하루에 '+more+'개만 늘어요.':'하루 몫은 그대로예요.')+'</p>'+bars+'<div>'+dpBtn('plan-share','이대로 계획 짜기','check','main')+btn('plan-extra','오늘 더 할래요','dp-quiet')+(empty?btn('planner-write','직접 적을게요','dp-quiet'):'')+'</div></section>';
}
/* 타이머를 시작하면 그 몫의 단어와 문제가 바로 열린다. 처음 열 때 고른 것을 할 일에 적어 두어, 나갔다 와도 이어진다 */
const shareTask=id=>array(record('day',todayStr()).tasks).find(t=>t.id===id);
function shareIds(task){
 const x=studyOf(task);if(!x)return [];const bank=shareBank().filter(q=>(q.type==='note')===(x.kind==='note')),t=todayStr(),have=new Map(bank.map(q=>[String(q.id),q]));
 if(array(x.ids).length)return x.ids.filter(id=>have.has(String(id)));
  if(x.kind==='weak')return array(weakJob(t,{mine:[task.title]})?.study.ids);
 const off=shareOff(),taken=new Set(array(record('day',t).tasks).filter(y=>y.id!==task.id&&!y.done).flatMap(y=>[x.kind,x.kind!=='note'&&'weak'].includes(studyOf(y)?.kind)?array(y.study.ids):[]).map(String));
 return bank.filter(q=>(x.kind==='note'||(q.type==='memo')===(x.kind==='memo'))&&!off.has(q.part||'기타')&&!taken.has(String(q.id))&&shareNew(q,t)).slice(0,x.n).map(q=>q.id);
}
const shareDone=task=>{const ids=array(studyOf(task)?.ids);if(!ids.length)return 0;const set=new Set(ids.map(String)),t=todayStr();if(task.study.kind==='note')return shareNotes().filter(n=>set.has(String(n.id))&&n.kp?.t===t).length;return array(data.questions).filter(q=>set.has(String(q?.id))&&courseLast(q,t)===t).length;};
function shareOpen(id){
 const task=shareTask(id),x=studyOf(task);if(!x)return false;const ids=shareIds(task);
 if(!ids.length){showToast('이 몫은 이미 다 봤어요.');return false;}
 if(!array(x.ids).length)void planCommit(book,()=>planChange(key('day',todayStr()),v=>v.tasks=array(v.tasks).map(t=>t.id===id?{...t,study:{...t.study,ids}}:t)));
 if(x.kind==='note'){
  const set=new Set(ids.map(String)),t=todayStr(),left=shareNotes().filter(n=>set.has(String(n.id))&&n.kp?.t!==t);
  if(!left.length){showToast('이 몫은 다 했어요. 시계를 눌러 끝내 주세요.');return false;}
  kpRecall(left,()=>{if(timing)timerDraw(true);});return true;
 }
 if(!csOpenBlock(ids,x.kind,shareTitle(x.kind,ids.length),()=>{if(timing)timerDraw(true);})){showToast('이 몫은 다 했어요. 시계를 눌러 끝내 주세요.');return false;}
 return true;
}
/* 놓은 블록을 그날 쪽에 적는다. was 는 고치기 전에 있던 일정의 id. 끝낸 할 일과 직접 적은 일정은 건드리지 않는다.
   again 이 null 이면 지난번 시간대를 그대로 쓴 날이라, 잘린 시간이 원래 시간대를 덮어쓰지 않게 날짜만 남긴다. */
function planApply(d,bands,was=[],again=true){
 const out=[];
 planChange(key('day',d),v=>{
  const keep=new Set(bands.map(b=>b.eid).filter(Boolean)),old=array(v.events).filter(e=>was.includes(e.id)),sum=old.reduce((n,e)=>n+(Number(e.duration)||0),0),gone=old.filter(e=>!keep.has(e.id));
  v.events=array(v.events).filter(e=>!gone.includes(e));
  v.tasks=array(v.tasks).filter(t=>t.done||!gone.some(e=>e.title===t.title)||v.events.some(e=>e.title===t.title));
  /* 할 일과 일정은 이름으로 이어져서 한 날에 같은 이름이 둘 있으면 안 된다. 두 번째부터 숫자를 붙인다 */
  const mine=new Map(bands.filter(b=>b.eid).map(b=>[b.eid,v.events.find(e=>e.id===b.eid)?.title])),used=new Set([...v.events.filter(e=>!keep.has(e.id)).map(e=>e.title),...v.tasks.filter(t=>t.done).map(t=>t.title)]);
  const names=bands.map(b=>{let t=b.title,n=2;while(used.has(t))t=planBase(b.title)+' '+n++;used.add(t);return t;});
  const hold=bands.map(b=>b.eid&&v.tasks.find(t=>!t.done&&t.title===mine.get(b.eid)));
  bands.forEach((b,i)=>{
   const title=names[i],time=clock(b.a),duration=b.b-b.a,e=v.events.find(x=>x.id===b.eid),t=hold[i]||v.tasks.find(x=>!x.done&&x.title===title&&!hold.includes(x));
   if(e)v.events=v.events.map(x=>x===e?{...x,title,time,duration}:x);else v.events=[...v.events,{id:uid(),title,time,duration,band:true}];
   if(t)v.tasks=v.tasks.map(x=>x.id===t.id?{...x,title}:x);else v.tasks=[...v.tasks,{id:uid(),title,done:false,...(b.study?{study:b.study}:{})}];
   out.push({time,duration,title,...(b.study?{study:{kind:b.study.kind}}:{})});
  });
  v.minutes=Math.min(1440,Math.max(0,(Number(v.minutes)||0)-sum)+bands.reduce((n,b)=>n+b.b-b.a,0));
 });
 planChange('pref:bands',v=>{v.day=d;if(again!==null){v.on=!!again;v.bands=out;}});
 shareNote(d);
}
/* 블록을 놓을 수 있는 빈칸. 20분이 안 되는 틈은 접어 둔다 */
const PLAN_MIN=20,planGaps=s=>s.cut(s.from*60,s.to*60).filter(g=>g.b-g.a>=PLAN_MIN);
const planNear=(gaps,m)=>[...gaps].sort((x,y)=>Math.max(x.a-m,m-x.b,0)-Math.max(y.a-m,m-y.b,0))[0];
/* 빈칸 g 안에 me 를 놓고 다른 블록을 위아래로 밀어 자리를 만든다. 모자라면 me 를 줄이고, 20분도 안 남으면 null */
function planRoom(others,me,g){
 const len=x=>x.b-x.a,put=(x,a)=>{const n=len(x);x.a=a;x.b=a+n;},isIn=x=>x.a>=g.a&&x.b<=g.b,inn=others.filter(isIn).map(x=>({...x})),room=g.b-g.a-inn.reduce((n,x)=>n+len(x),0);
 if(room<PLAN_MIN)return null;
 me={...me};if(len(me)>room)me.b=me.a+room;put(me,Math.max(g.a,Math.min(g.b-len(me),me.a)));
 const mid=(me.a+me.b)/2,by=(x,y)=>x.a-y.a,up=inn.filter(x=>(x.a+x.b)/2<mid).sort(by),all=[...up,me,...inn.filter(x=>!up.includes(x)).sort(by)];
 for(let i=up.length+1;i<all.length;i++)if(all[i].a<all[i-1].b)put(all[i],all[i-1].b);
 for(let i=all.length-1,end=g.b;i>=0;i--){if(all[i].b>end)put(all[i],end-len(all[i]));end=all[i].a;}
 let top=g.a;for(const x of all){if(x.a<top)put(x,top);top=x.b;}
 return {list:[...others.filter(x=>!isIn(x)),...all].sort(by),me};
}
/* 아래 끝을 b 로. 아래 블록들은 밀려나고, 빈칸 끝에 닿으면 더 늘어나지 않는다 */
function planStretch(list,x,b,g){
 const down=list.filter(y=>y!==x&&y.a>=x.b&&y.b<=g.b).sort((p,q)=>p.a-q.a),me={...x,b:Math.max(x.a+PLAN_MIN,Math.min(g.b-down.reduce((n,y)=>n+y.b-y.a,0),b))};let t=me.b;
 const moved=new Map(down.map(y=>{const a=Math.max(y.a,t);t=a+y.b-y.a;return [y,{...y,a,b:t}];}));let end=g.b;
 for(const y of [...moved.values()].reverse()){const n=y.b-y.a;if(y.b>end){y.b=end;y.a=end-n;}end=y.a;}
 return {list:list.map(y=>y===x?me:moved.get(y)||y),me};
}
/* 루틴이 바뀌거나 시간이 지나 자리가 없어진 블록을 가까운 빈칸으로 옮긴다. 들어갈 곳이 없으면 뺀다 */
function planFit(bands,gaps){
 let out=[];for(const x of [...bands].sort((p,q)=>p.a-q.a)){const m=(x.a+x.b)/2,near=[...gaps].sort((p,q)=>Math.max(p.a-m,m-p.b,0)-Math.max(q.a-m,m-q.b,0));for(const g of near){const r=planRoom(out,x,g);if(r){out=r.list;break;}}}
 return out;
}
/* 루틴과 공부 시간을 한 표에 그린 미리보기 */
function planGrid(s,bands){
 const life=s.fixed.filter(x=>!x.quiet);
 return '<div class="pl-grid" role="img" aria-label="'+E([...life.map(x=>x.name+' '+clock(x.a)+'부터 '+clock(x.b%1440)),...bands.map(x=>'공부 '+clock(x.a)+'부터 '+clock(x.b%1440))].join(', ')||'빈 시간표')+'">'+dayRows([...life.map(x=>({title:x.name,rt:true,a:x.a,b:x.b,at:x.a})),...bands.map(x=>({title:x.title,a:x.a,b:x.b,at:x.a,pen:penOf(x.title)}))])+'</div>';
}
function decorateHtml(v){return !decorate?'':'<section class="sd-custom"><h3>꾸미기</h3><label>테이프 무늬 <select data-custom="pattern">'+Object.entries(patterns).map(([k,n])=>'<option value="'+k+'" '+((v.pattern||'gingham')===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label><div class="sd-swatches">'+Object.entries(colors).map(([k,c])=>btn('color','', 'sd-swatch', 'data-id="'+k+'" style="--swatch:'+c+'" aria-label="'+k+' 색상" aria-pressed="'+((v.color||'sage')===k)+'"')).join('')+'</div><div class="sd-sticker-palette">'+Object.entries(stamps).map(([k,s])=>btn('sticker',s.join(' '),'','data-id="'+k+'"')).join('')+'</div><small>붙인 스티커는 ↕로 위·아래를 이동하고 ×로 지울 수 있어요.</small></section>'}
function diaryTools(){
 const icon=(action,label,expanded,shape)=>'<button type="button" class="sd-icon-tool" data-sd="'+action+'" aria-label="'+label+'" title="'+label+'" aria-expanded="'+expanded+'"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shape+'</svg></button>';
 return '<div class="sd-icon-tools" role="group" aria-label="일지 도구">'+icon('layout','속지 선택 · 꾸미기',layoutPicker,'<path d="M4 4h11a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM7 4v16M10 9h4M10 13h3"/><path d="m20 3 .7 2.3L23 6l-2.3.7L20 9l-.7-2.3L17 6l2.3-.7z"/>')+icon('wizard','계획 함께 만들기',!!wizard,'<rect x="4" y="5" width="15" height="16" rx="2"/><path d="M8 3v4m7-4v4M4 10h15m-11 5 2 2 4-4m4-10 1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>')+'</div>';
}
function diaryCustomizer(v,l){return !layoutPicker?'':'<section class="sd-customizer" aria-label="속지 선택 및 꾸미기"><div class="sd-wiz-head"><b>속지 선택 · 꾸미기</b>'+btn('layout','닫기')+'</div><h3>속지 선택</h3><div class="sd-layouts">'+['A','B','C'].map((x,i)=>btn('layout-select',modes[mode][i+1],'sd-layout-card '+x,'data-id="'+x+'" aria-pressed="'+(l===x)+'"')).join('')+'</div>'+decorateHtml(v)+'</section>';}
/* 제목은 펜글씨(나눔손글씨 펜), 본문은 고운돋움. 일간 플래너를 처음 열 때만 받는다. 못 받으면 원래 글씨로 보인다. */
function plannerFonts(){if(document.getElementById('dp-fonts'))return;const l=document.createElement('link');l.id='dp-fonts';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Nanum+Pen+Script&display=swap';document.head.append(l);}
const diaryNav=()=>'<div class="sd-nav" role="group" aria-label="일지 속지">'+['day','week','month'].map(k=>btn('mode',modes[k][0][0],mode===k?'active':'','data-id="'+k+'" aria-label="'+modes[k][0]+'" aria-pressed="'+(mode===k)+'"')).join('')+'</div>';
function render(){
 if(!host||!host.isConnected||landing)return;
 if(timing){timerView();return;}
 if(planner()||weekly())plannerFonts();
 legacy.hidden=true;legacy.style.display='none';
 const plan=planner(),wk=weekly();let header=wk?weekHead():(plan?'<div class="dp-top">'+diaryTools():'')+diaryNav()+(plan?'</div>':'');
 const v=page().value,l=layout(),title=mode==='month'?date(selected).getFullYear()+'년 '+(date(selected).getMonth()+1)+'월':mode==='week'?week(selected).slice(5).replace('-','.')+' – '+shift(week(selected),6).slice(5).replace('-','.'):(date(selected).getMonth()+1)+'월 '+date(selected).getDate()+'일 '+dayNames[(date(selected).getDay()+6)%7];
 host.innerHTML=header+
 '<article class="sd-paper '+mode+' layout-'+l+'" style="--diary-accent:'+ (colors[v.color]||colors.sage)+'">'+(wk?'':'<div class="sd-pagehead">'+btn('prev','‹','','aria-label="이전 기간"')+(plan?'<label class="dp-date"><strong>'+title+'</strong><input type="date" aria-label="날짜 이동" data-date-select value="'+selected+'"></label>':'<strong>'+title+'</strong>')+btn('next','›','','aria-label="다음 기간"')+'</div>'+(plan?(selected===todayStr()?'':'<p class="dp-back">'+btn('today','오늘로 돌아가기')+'</p>'):'<div class="sd-date-tools">'+btn('today','오늘')+'<input type="date" aria-label="날짜 이동" data-date-select value="'+selected+'">'+diaryTools()+'</div>'))+diaryCustomizer(v,l)+wizardHtml()+reviewAsk()+(plan?vowLine():'')+decorations(v,'top')+(mode==='month'?monthView(v,l):mode==='week'?weekView(v,l):dayView(v,l))+(mode==='day'&&l!=='A'?oldJournal():'')+decorations(v,'bottom')+'</article><div class="sd-savebar"><span id="sd-status" role="status"></span>'+btn('save','저장하기','sd-primary')+'</div>'+quickFab();typing();if(plan)window.NoahKind?.day(host);
 if(mode==='day'){hydrateNV(host);host.querySelectorAll('.sd-old-journal .nv[data-jd]').forEach(el=>el.addEventListener('click',()=>zvOpen('jr:'+selected)));}if(mode==='month')void cardFonts();hydrateCards(host);updateStatus();if(saving)host.querySelectorAll('button,input,textarea,select').forEach(el=>el.disabled=true);
}
const planner=()=>mode==='day'&&layout()==='A';
function setMode(next){if(next!==mode)weekDrawn='';weekWrite=null;mode=next;routineEdit=routineSelected=null;layoutPicker=decorate=false;wizard=null;render();}
async function save(){
 if(saving||!dirty)return;const ow=owner,b=book,workingDrafts=drafts;const fresh=()=>data===ow&&currentSubject===b&&dataReady&&!loadFailed&&!storageBlocked&&!syncApplying&&!Rescue.lock();
 if(!fresh()){status='저장 상태를 확인해 주세요.';updateStatus();return;}
 // Keep detached drafts and refuse to replace a page changed by another source.
 const edits=[...workingDrafts].filter(([,x])=>x.dirty);
 if(edits.some(([k,x])=>JSON.stringify(ow.studyDiary?.[k]||{})!==x.base)){status='다른 화면에서 변경된 계획이 있어 저장을 멈췄어요.';updateStatus();return;}
 saving=true;status='저장 중…';render();
 // Build from the exact live graph. Only the new diary namespace is modified.
 try{const expected=livePersistState(),candidate=JSON.parse(expected);const next={...(candidate.subjects[b].studyDiary||{})};for(const [k,x] of edits)next[k]=clone(x.value);candidate.subjects[b].studyDiary=next;
 const ok=await persistCandidate(candidate,expected,()=>{ow.studyDiary=next;},fresh,'bulk-append');
 if(!ok){status='저장하지 못했어요. 입력 내용은 이 화면에 유지됩니다.';return;}
 for(const [k,x] of edits){x.base=JSON.stringify(next[k]);x.dirty=false;}if(![...workingDrafts.values()].some(x=>x.dirty))unsavedBooks.delete(ow);if(owner===ow){dirty=[...workingDrafts.values()].some(x=>x.dirty);status='저장했어요';void alarmSync();}try{Voyage.saved(true);Voyage.onSave(true);syncMarkDirty();}catch(_){}
 }catch(_){status='저장하지 못했어요. 다시 시도해 주세요.';}finally{saving=false;render();}
}
function setLayout(l){change(v=>v.layout=l);const k='pref:'+mode;if(!drafts.has(k)){const r=data.studyDiary?.[k]||{};drafts.set(k,{base:JSON.stringify(r),value:clone(r),dirty:false});}const p=drafts.get(k);p.value.layout=l;p.dirty=true;}
function click(e){const at=e.target.closest('.t24');if(at){if(!saving&&!at.disabled)timeSheet(at);return;}const pick=e.target.closest('.dp-date input');if(pick){try{pick.showPicker();}catch(_){}return;}const b=e.target.closest('[data-sd]');if(!b||saving)return;const a=b.dataset.sd,id=b.dataset.id;
 if(a==='legacy-edit'){if(selected<=todayStr()&&!NEJ.on){jrDate=selected;jrMonth=selected.slice(0,7);jrOpenEditor();}return;}
 if(a.startsWith('routine-')){routineClick(a,id);return;}
 if(a==='mode'){setMode(id);return;}
 if(a==='save'){void save();return;}
 if(a==='planner-timer'){window.Ark?.focus(taskOf(id));return;}
 if(a==='planner-late'){const t=plannerTasks(record('day',selected)).find(x=>x.id===id);if(t)lateSheet(t,0);return;}
  if(a==='card'){cardSheet(id);return;}
 if(a.startsWith('tm-')){timerClick(a);return;}
 if(a==='alarm'){void alarmToggle();return;}
 /* 요일을 펴고 접을 때는 다시 그리지 않는다. 쓰던 회고와 누른 자리가 그대로 남는다 */
 if(a==='week-day'){const d=b.dataset.date,on=b.getAttribute('aria-expanded')!=='true';weekOpen={week:week(selected),day:on?d:''};host.querySelectorAll('.dw-row').forEach(x=>{const y=on&&x===b;x.setAttribute('aria-expanded',String(y));x.nextElementSibling.hidden=!y;});return;}
 const planDay=a==='plan-weak'?shift(todayStr(),1):a==='wizard'&&!wizard?(mode==='month'?shift(todayStr(),1):selected<todayStr()?todayStr():selected):['plan-paint','plan-same','plan-share','plan-extra','planner-write'].includes(a)||(a==='week-write'&&weekWrite!==week(selected))?selected:'';
 if(planDay&&holdPlan(planDay,()=>click({target:b})))return;
 if(a==='week-write'){weekWrite=weekWrite===week(selected)?null:week(selected);render();host.querySelector(weekWrite?'.dw-goal form[data-form=task] input':'[data-sd=week-write]')?.focus();return;}
 if(a==='review'){if(!reviewDay()&&b.dataset.date!==reviewDue()){render();return;}reviewOpen(b.dataset.date);return;}
 if(a==='vow-edit'){vowSheet(week(selected));return;}
 if(a==='quick'){quickSheet(b.dataset.date||quickDay());return;}
 if(a==='quick-more'){quickSheet(selected,'',b.form?.elements.title.value.trim());return;}
 if(a==='quick-edit'){quickSheet(selected,id);return;}
 if(a==='planner-write'){plannerWrite=selected;render();host.querySelector('.dp-list input[name=title]')?.focus();return;}
 if(a==='planner-done'){change(v=>v.tasks=array(v.tasks).map(x=>x.id===id?{...x,done:true}:x));render();void save();return;}
 if(a==='layout'){layoutPicker=!layoutPicker;decorate=layoutPicker;if(layoutPicker)wizard=null;}
 else if(a==='layout-select'){setLayout(id);layoutPicker=decorate=false;}
 else if(a==='wizard'&&mode==='day'){layoutPicker=decorate=false;wizard=null;render();planOpen(selected<todayStr()?todayStr():selected);return;}
 else if(a==='plan-paint'){planOpen(selected,2,planAgain(selected)?.bands);return;}
 else if(a==='plan-share'||a==='plan-extra'){planOpen(selected,2,planAgain(selected)?.bands,a==='plan-extra');return;}
 else if(a==='plan-weak'){const d=shift(todayStr(),1);planOpen(d,2,planAgain(d)?.bands,false,true);return;}
 else if(a==='weak-hide'){const t=todayStr();void planCommit(book,()=>planChange('pref:weak',v=>{v.hide=t;}));return;}
 else if(a==='plan-same'){const x=planAgain(selected),d=selected;if(!x){render();return;}void planCommit(book,()=>{planApply(d,x.bands,[],null);planFresh=Date.now();}).then(ok=>{if(!ok)showToast('저장하지 못했어요. 저장하기를 다시 눌러 주세요.');});window.scrollTo(0,0);return;}
 else if(a==='wizard'){layoutPicker=decorate=false;wizard=wizard?null:{step:0,answers:{},scope:mode,day:selected};}
 else if(a==='wizard-close'){wizard=null;}
 else if(a==='wizard-back'){wizard.step=Math.max(0,wizard.step-1);}
 else if(a==='wizard-answer'){const q=wizardQuestions(wizard)[wizard.step];if(q.id==='scope')wizard.scope=id;wizard.answers[q.id]=q.id==='topic'&&id!=='all'?q.topics[Number(id.slice(1))]:q.id==='exam'?null:id;wizard.step++;}
 else if(a==='wizard-apply'){const p=makePlan(wizard);if(!p.days.length||holdPlan(p.days.at(-1).day,()=>click({target:b})))return;applyPlan(p);if(p.exam)takeExam(p.exam.day,p.exam.title);mode=wizard.scope;selected=p.days[0].day;wizard=null;render();void save();return;}
 else if(a==='today'){selected=todayStr();}
 else if(a==='date'){const d=b.dataset.date;if(mode==='month'&&daySheet(d)){selected=d;host.querySelectorAll('.sd-cell.selected').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');return;}selected=d;setMode('day');return;}
 else if(a==='prev'||a==='next'){const n=a==='prev'?-1:1;if(mode==='month'){const d=date(month(selected));d.setMonth(d.getMonth()+n);selected=dstr(d);}else selected=shift(selected,n*(mode==='week'?7:1));}
 else if(a==='color'){change(v=>v.color=id);}
 else if(a==='sticker'){if(array(page().value.stickers).length>=16){status='한 페이지에 스티커는 최대 16개예요.';updateStatus();return;}change(v=>{v.stickers=[...array(v.stickers),{id:uid(),kind:id,slot:'top',color:v.color||'sage'}]});}
 else if(a==='sticker-remove'){change(v=>v.stickers=array(v.stickers).filter(x=>x.id!==id));}
 else if(a==='sticker-move'){change(v=>v.stickers=array(v.stickers).map(x=>x.id===id?{...x,slot:x.slot==='top'?'bottom':'top'}:x));}
 else if(a==='task-remove'){change(v=>v.tasks=array(v.tasks).filter(x=>x.id!==id));if(planner()||weekly()){render();void save();return;}}
 else if(a==='event-remove'){change(v=>v.events=array(v.events).filter(x=>x.id!==id));if(weekly()){render();void save();return;}}
 else if(a==='mood'){change(v=>v.mood=Number(id));}
 render();
 /* 주간에서는 도구가 맨 아래에 있어서, 위에 펼쳐진 칸이 보이게 올려 준다 */
 if(weekly()&&(a==='layout'||a==='wizard'))host.querySelector('.sd-customizer,.sd-wizard')?.scrollIntoView({block:'center'});
}
function input(e){if(saving)return;const el=e.target;if(el.dataset.field){const k=el.dataset.field;change(v=>v[k]=k==='minutes'?Math.min(1440,Math.max(0,Number(el.value)||0)):el.value);}}
function changed(e){if(saving)return;const el=e.target;if(el.dataset.dateSelect!==undefined){if(/^\d{4}-\d{2}-\d{2}$/.test(el.value)){selected=el.value;render();}}else if(el.dataset.taskTime){if(el.value&&!Number.isFinite(timeMins(el.value)))return;setTaskTime(el.dataset.taskTime,el.value);const s=el.parentElement.querySelector('span');s.textContent=el.value||'시각';s.parentElement.classList.toggle('none',!el.value);timeLater(0);}else if(el.dataset.alarmLead!==undefined){alarmNote='';alarmStore({...alarmState(),lead:Number(el.value)||0});render();void alarmSync();}else if(el.dataset.custom){change(v=>v[el.dataset.custom]=el.value);render();}else if(el.dataset.task){change(v=>v.tasks=array(v.tasks).map(x=>x.id===el.dataset.task?{...x,done:el.checked}:x));justDone=el.checked?{id:el.dataset.task,at:Date.now()}:null;render();if(planner()||weekly())void save();}}
function submit(e){const f=e.target;if(!f.dataset.form)return;e.preventDefault();if(saving)return;const fd=new FormData(f);if(f.dataset.form.startsWith('routine')){routineSubmit(f,fd);return;}if(f.dataset.form==='wizard-topic'){const topic=text(fd.get('topic'),80).trim();if(topic&&wizard){wizard.answers.topic=topic;wizard.step++;render();}return;}if(f.dataset.form==='wizard-exam'){const title=text(fd.get('title'),80).trim(),day=text(fd.get('day'),10);if(title&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&day>=todayStr()&&wizard){wizard.answers.exam={title,day};wizard.step++;render();}return;}const title=text(fd.get('title'),180).trim();if(!title)return;
 if(f.dataset.form==='task'&&mode!=='month'&&holdPlan(selected,()=>submit({target:f,preventDefault(){}})))return;
 if(f.dataset.form==='task')change(v=>v.tasks=[...array(v.tasks),{id:uid(),title,done:false}]);
 else {const when=text(fd.get('when'),20);if(!when)return;change(v=>v.events=[...array(v.events),{id:uid(),title,...(mode==='day'?{time:when}:{day:when})}]);}render();if(weekly())void save().then(()=>{if(weekly()&&weekWrite)host.querySelector('.dw-goal form[data-form='+f.dataset.form+'] input[name=title]')?.focus();});else if(planner())void save();
}
/* 지금 펴 놓은 공책의 초안을 잡는다. 일지 탭을 열지 않아도 계획을 읽고 고칠 수 있게 따로 둔다. */
function own(){if(owner===data&&book===currentSubject)return;timing=timing&&book===currentSubject;owner=data;book=currentSubject;selected=todayStr();routineEdit=routineSelected=null;mode='day';plannerWrite=weekWrite=weekOpen=null;layoutPicker=decorate=false;wizard=null;drafts=bookDrafts.get(owner)||new Map();bookDrafts.set(owner,drafts);dirty=[...drafts.values()].some(x=>x.dirty);status=dirty?'저장 대기 중':'';}
function mount(box){
 if(!box||!currentSubject)return;
 own();
 legacy=document.createElement('div');legacy.className='sd-legacy';while(box.firstChild)legacy.append(box.firstChild);
 host=document.createElement('div');host.id='study-diary';box.append(host,legacy);
 landing=false;host.addEventListener('pointerdown',routinePointer);host.addEventListener('click',click);host.addEventListener('input',input);host.addEventListener('change',changed);host.addEventListener('submit',submit);host.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.t24')){e.preventDefault();e.target.click();}});host.addEventListener('focusin',e=>{if(e.target.matches('textarea,input:not([type=checkbox],.t24)'))typing();});host.addEventListener('focusout',()=>setTimeout(typing,400));host.addEventListener('toggle',e=>{const id=e.target.dataset?.fold;if(id&&e.target.isConnected)plannerOpen[e.target.open?'add':'delete'](id);},true);render();void alarmSync();
}
/* 작은 물음 종이. 누른 버튼의 이름을 done 에 넘기고, 참이 돌아오면 닫는다. */
function sheet(html,label,done,cls=''){
 plannerFonts();document.getElementById('dp-sheet')?.remove();const d=document.createElement('dialog');d.id='dp-sheet';d.className=cls;d.setAttribute('aria-label',label);d.innerHTML=cls==='late'?html:'<div>'+html+'</div>';document.body.append(d);
 d.addEventListener('click',e=>{const b=e.target.closest('[data-sd]');if(e.target===d||(b&&done(b.dataset.sd,b.dataset.id,d)))d.close();});d.addEventListener('close',()=>d.remove());d.tabIndex=-1;d.showModal();d.focus();return d;
}
/* ── 하루 계획 짜는 화면 (v20261225-Q) ── 화면 전체를 덮는 종이 두 장: 루틴 적기, 블록 놓기. 계산과 저장은 위의 planSlots·planRoom·planApply 가 한다. */
const planPresets=[['잠',0,420,'0123456'],['학교',540,930,'12345'],['출근',540,1080,'12345'],['학원',1020,1140,'12345'],['알바',1080,1320,'06'],['점심',720,780,'0123456'],['저녁',1110,1170,'0123456'],['운동',1260,1320,'135']];
const planDays=r=>r.repeat==='daily'?'0123456':r.repeat==='weekdays'?'12345':r.repeat==='weekends'?'06':r.repeat==='custom'?[...array(r.days)].sort().join(''):'';
const planDayText=r=>{const k=planDays(r);return r.sleep||k==='0123456'?'매일':k==='12345'?'평일':k==='06'?'주말':[...'1234560'].filter(n=>k.includes(n)).map(n=>dayNames[(+n+6)%7]).join(' ')||'반복 안 함';};
const planIcon=(p,w=20)=>'<svg viewBox="0 0 24 24" width="'+w+'" height="'+w+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const planBtn=(a,label,cls='',extra='')=>'<button type="button" class="pl-b '+cls+'" data-pl="'+a+'" '+extra+'>'+label+'</button>';
/* 저장이 도는 동안 고치면 그 변경이 저장된 것으로 잘못 표시된다. 앞의 저장이 끝난 뒤 차례로 적는다 */
let planQueue=Promise.resolve();
function planCommit(name,fn){return planQueue=planQueue.then(async()=>{while(saving)await new Promise(r=>setTimeout(r,50));own();if(book!==name)return false;fn();render();await save();return !dirty;}).catch(e=>{console.error(e);return false;});}
/* 블록을 끌어다 놓는 시간판 (v20261225-Q). 0시부터 24시까지 하루가 다 보이게 왼쪽에 0~12시, 오른쪽에 12~24시를 둔다 (v20261228-T).
   정오를 지나는 블록은 두 쪽으로 나뉘어 보이고, 뒤쪽 조각(.twin)을 잡아도 같은 블록이 움직인다. */
function planBoard(d,o){
 const $=q=>d.querySelector(q),board=$('.pl-board'),info=$('.pl-info'),GUT=28;let sel=null,G=null,W=null,flat=false,dragged=false,K=1,CW=1,gaps=[],fixed=[],now=0;
 const buzz=n=>{try{navigator.vibrate?.(n);}catch(_){}},time=m=>clock(m%1440),range=x=>time(x.a)+' – '+time(x.b),snap=m=>Math.round(m/10)*10;
 const measure=()=>{
  const s=o.slots();gaps=planGaps(s);now=s.gone;K=board.clientHeight/720;CW=(board.clientWidth-GUT)/2;fixed=[];
  for(const x of [...s.fixed].sort((x,y)=>x.a-y.a)){const l=fixed.at(-1);if(l&&x.a<l.b){l.b=Math.max(l.b,x.b);if(!l.name.split(' · ').includes(x.name))l.name+=' · '+x.name;}else fixed.push({a:x.a,b:x.b,name:x.name});}
 };
 /* 시각과 자리: 정오에서 끊어 두 줄에 나눠 놓는다 */
 const parts=x=>[[0,Math.max(0,x.a),Math.min(720,x.b)],[1,Math.max(720,x.a),Math.min(1440,x.b)]].filter(([,a,b])=>b>a),half=x=>x<board.clientWidth/2?0:1;
 const box=([c,a,b],pad=0)=>({left:c*(CW+GUT)+pad+'px',top:(a-c*720)*K+(pad?1:0)+'px',width:CW-pad*2-(pad?2:0)+'px',height:Math.max(pad?10:0,(b-a)*K-(pad?5:0))+'px'}),css=o=>'left:'+o.left+';top:'+o.top+';width:'+o.width+';height:'+o.height;
 const chosen=()=>o.list.find(x=>x.k===sel);
 const make=(x,twin)=>{const e=document.createElement(twin?'div':'button');if(!twin)e.type='button';e.className='pl-bk'+(twin?' twin':'');e.dataset.k=x.k;if(twin)e.setAttribute('aria-hidden','true');e.innerHTML='<span></span><time></time><i class="grip"></i>';board.append(e);return e;};
 const twinOf=k=>board.querySelector('.twin[data-k="'+k+'"]');
 const dress=(e,x,i,h)=>{e.style.setProperty('--pen',penOf(x.title));e.style.setProperty('--i',i);e.children[0].textContent=x.title;e.children[1].textContent=range(x);e.classList.toggle('slim',h<56);e.classList.toggle('tiny',h<34);e.classList.toggle('thin',h<20);e.classList.toggle('sel',sel===x.k&&!flat);};
 const el=(x,i=0)=>{const e=board.querySelector('[data-k="'+x.k+'"]:not(.twin)')||make(x);dress(e,x,i,(x.b-x.a)*K);e.setAttribute('aria-label',x.title+' '+time(x.a)+'부터 '+time(x.b)+'까지. 화살표로 옮기고, 시프트와 화살표로 늘려요');e.setAttribute('aria-pressed',String(sel===x.k));return e;};
 function show(list=o.list,skip){
  [...list].sort((x,y)=>x.a-y.a).forEach((x,i)=>{
   if(x.k===skip)return;const e=el(x,i),[p,q]=parts(x);Object.assign(e.style,box(p,4));e.classList.toggle('cut',!!q);let t=twinOf(x.k);
   if(q){t=t||make(x,true);dress(t,x,i,(q[2]-q[1])*K);Object.assign(t.style,box(q,4));dress(e,x,i,(p[2]-p[1])*K);}else t?.remove();
  });
  for(const e of board.querySelectorAll('.pl-bk'))if(+e.dataset.k!==skip&&!list.some(x=>x.k===+e.dataset.k))e.remove();
  $('.pl-title b').textContent=list.length?spanText(list.reduce((n,x)=>n+x.b-x.a,0)):'';
 }
 function tell(x,say){
  info.innerHTML=say?'<div>'+say+'</div>':x?(G?'<div><strong>'+range(x)+'</strong>'+spanText(x.b-x.a)+'</div>':'<button type="button" class="pl-span" data-pl="len" aria-label="'+spanText(x.b-x.a)+', 시간 직접 정하기"><strong>'+range(x)+'</strong><u>'+spanText(x.b-x.a)+'</u></button>')+(G?'':'<nav>'+planBtn('size','−10분','','data-id="-10" aria-label="10분 줄이기"')+planBtn('size','+10분','','data-id="10" aria-label="10분 늘리기"')+planBtn('pull','빼기')+'</nav>')
   :'<div>'+(flat?'일지에 채우고 있어요.':!gaps.length?o.empty:o.list.length?'끌어서 옮기고, 아래 끝을 당기면 늘어나요.':o.hint())+'</div>';
 }
 const all=()=>{show();tell(chosen());};
 function frame(){
  measure();board.querySelectorAll('.pl-well,.pl-tick,.pl-fold').forEach(e=>e.remove());const f=document.createElement('template'),gap=K*60<19?2:1;
  f.innerHTML=[0,1].map(c=>'<div class="pl-well" style="'+css(box([c,c*720,c*720+720]))+'"></div>').join('')+parts({a:0,b:now}).map(p=>'<div class="pl-well past" style="'+css(box(p))+'"></div>').join('')
   +Array.from({length:24},(_,h)=>'<div class="pl-tick'+(h%12?'':' first')+'" style="left:'+(h<12?0:CW+GUT)+'px;width:'+CW+'px;top:'+h%12*60*K+'px">'+(h%gap?'':'<span>'+h+'</span>')+'</div>').join('')
   +fixed.flatMap(x=>parts(x).map(p=>{const h=(p[2]-p[1])*K;return '<div class="pl-fold'+(h<17?' thin':'')+'" style="'+css(box(p))+'"><span>'+E(x.name)+'</span>'+(h<40?'':'<span>'+range(x)+'</span>')+'</div>';})).join('')+(board.querySelector('.pl-hole')?'':'<div class="pl-hole"></div><div class="pl-hole"></div>');
  board.prepend(f.content);all();
 }
 const land=e=>{e.classList.add('land');setTimeout(()=>e.classList.remove('land'),400);};
 /* 옆으로 움직이면 살짝 기울고, 멈추면 수평으로 돌아온다 */
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches,pose=()=>{G.n.style.transform='translate3d('+G.at[0]+'px,'+G.at[1]+'px,0)'+(still?'':' rotateX(7deg) rotateZ('+Math.max(-4,Math.min(4,G.vx*.6)).toFixed(2)+'deg) scale(1.045)');};
 const settle=()=>{if(!G||G.pull)return;G.vx*=.88;pose();requestAnimationFrame(settle);};
 function lift(e,x,src,fresh){
  const w=CW-10,h=Math.max(14,(x.b-x.a)*K-5),b=src.getBoundingClientRect(),n=el(x),tail=src.classList.contains('twin')?Math.max(0,720-x.a)*K:0;twinOf(x.k)?.remove();n.classList.remove('cut');
  G={x:{...x},base:o.list.filter(y=>y.k!==x.k),fresh,n,h,gx:fresh?w/2:W.x-b.left,gy:fresh?h/2+16:W.y-b.top+tail,px:e.clientX,vx:0,at:[0,0],now:null,a:null};
  sel=null;n.classList.remove('land','sel');n.classList.add('up');n.style.top=n.style.left='0';n.style.width=w+'px';n.style.height=h+'px';buzz(12);drag(e);requestAnimationFrame(settle);
 }
 function drag(e){
  const r=board.getBoundingClientRect(),x=e.clientX-r.left-G.gx,y=e.clientY-r.top-G.gy,len=G.x.b-G.x.a,cx=x+CW/2,mid=y+Math.min(G.h/2,G.gy),on=gaps.length>0&&mid>-24&&mid<r.height+18&&cx>-CW*.35&&cx<r.width+CW*.35,holes=board.querySelectorAll('.pl-hole');
  G.vx=G.vx*.8+(e.clientX-G.px)*.2;G.px=e.clientX;G.at=[x,y];pose();let s=null;
  if(on){const a=Math.max(0,Math.min(1440-len,snap(half(cx)*720+y/K)));s=planRoom(G.base,{...G.x,a,b:a+len},planNear(gaps,a+len/2));}
  G.now=s;G.on=on;G.n.classList.toggle('out',!s);const at=s?parts(s.me):[];holes.forEach((h,i)=>{h.classList.toggle('on',!!at[i]);if(at[i]){h.style.setProperty('--pen',penOf(G.x.title));Object.assign(h.style,box(at[i],4));}});show(s?s.list:G.base,G.x.k);
  if(s){G.n.children[1].textContent=range(s.me);if(G.a!==s.me.a){G.a=s.me.a;buzz(4);}tell(s.me);}
  else{G.n.children[1].textContent=on?'자리가 모자라요':G.fresh?'':'놓으면 빠져요';tell(null,on?'이 빈칸은 가득 찼어요.':G.fresh?'시간판 위에 놓아 주세요.':'여기에 놓으면 블록이 빠져요.');}
 }
 function drop(cancel){
  const g=G,n=g.n;G=null;board.querySelectorAll('.pl-hole').forEach(h=>h.classList.remove('on'));
  if(g.pull){if(g.now&&!cancel)o.list=g.now;sel=g.k;n.classList.remove('pull');all();return;}
  const r=board.getBoundingClientRect(),from=n.getBoundingClientRect();n.classList.remove('up','out');n.style.transform=n.style.width='';
  if(g.now&&!cancel){o.list=g.now.list;sel=g.x.k;window.NoahSfx?.play('drop');buzz(18);}
  else if(g.fresh||(!g.on&&!cancel)){o.list=g.base;n.remove();if(!g.fresh)o.say('블록을 뺐어요.');else if(g.on)o.say('자리가 모자라요. 다른 곳에 놓아 주세요.');all();return;}
  else if(g.on&&!cancel)o.say('자리가 모자라서 제자리로 돌아왔어요.');
  all();if(still)return;n.style.transition='none';
  n.animate([{transform:'translate('+(from.left-r.left-parseFloat(n.style.left))+'px,'+(from.top-r.top-parseFloat(n.style.top))+'px) scale(1.045)'},{transform:'none'}],{duration:120,easing:'ease-in'}).finished.then(()=>{n.style.transition='';land(n);}).catch(()=>{});
 }
 /* 톡 누르면 비어 있는 자리에 저절로 놓인다. 아침보다 루틴 뒤의 빈칸을 먼저 본다 */
 function quick(title,len,study){
  if(flat)return;const from=Math.max(420,now),later=gaps.map(g=>({a:Math.max(g.a,from),b:g.b})).filter(g=>g.b-g.a>=PLAN_MIN),order=later.length>1&&later[0].b<=720?[...later.slice(1),later[0]]:later;if(!now)order.push(...gaps.map(g=>({a:g.a,b:Math.min(g.b,from)})).filter(g=>g.b-g.a>=PLAN_MIN));
  for(const want of [len,PLAN_MIN])for(const g of order){let a=g.a;for(const x of [...o.list.filter(x=>x.b>g.a&&x.a<g.b).sort((x,y)=>x.a-y.a),{a:g.b,b:g.b}]){if(Math.min(x.a,g.b)-a>=want){const n={k:o.id(),title,a,b:Math.min(x.a,a+len),...(study?{study}:{})};o.list=[...o.list,n];sel=n.k;all();land(el(n));window.NoahSfx?.play('drop');buzz(14);return;}a=Math.max(a,x.b);}}
  o.say('빈자리가 없어요. 블록을 줄여 보세요.');
 }
 function size(n){const x=chosen();if(!x)return;const s=planStretch(o.list,x,x.b+n,planNear(gaps,(x.a+x.b)/2));if(s.me.b===x.b)o.say(n>0?'더 늘릴 자리가 없어요.':'20분보다 짧게는 안 돼요.');o.list=s.list;all();}
 function resize(n){const x=chosen();if(!x)return;const s=planStretch(o.list,x,x.a+n,planNear(gaps,(x.a+x.b)/2)),got=s.me.b-s.me.a;if(got<n)o.say('자리가 모자라서 '+spanText(got)+'까지만 넣었어요.');o.list=s.list;all();}
 function remove(){if(!chosen())return;o.list=o.list.filter(x=>x.k!==sel);sel=null;all();}
 const ac=new AbortController(),on=(t,f)=>d.addEventListener(t,f,{signal:ac.signal,passive:false});
 on('pointerdown',e=>{dragged=false;if(flat||e.button||W)return;const n=e.target.closest('.pl-bk');if(n)W={n,id:e.pointerId,x:e.clientX,y:e.clientY,grip:!!e.target.closest('.grip')};});
 on('pointermove',e=>{
  if(!W||e.pointerId!==W.id)return;
  if(!G&&Math.hypot(e.clientX-W.x,e.clientY-W.y)>5){
   /* 블록이 많으면 옆으로 넘겨 본다. 옆으로 미는 손가락은 넘기기에 맡기고 위로 끌 때만 든다 */
   if(W.n.dataset.job&&W.n.closest('.many')&&e.pointerType!=='mouse'&&Math.abs(e.clientX-W.x)>Math.abs(e.clientY-W.y)){if(Math.abs(e.clientX-W.x)>14)dragged=true;return;}
   const job=o.job(W.n.dataset.job),x=o.list.find(x=>x.k===+W.n.dataset.k);dragged=true;try{d.setPointerCapture(e.pointerId);}catch(_){}
   if(job)lift(e,{k:o.id(),title:job.title,a:0,b:jobMins(job.duration),...(job.study?{study:job.study}:{})},W.n,true);else if(!x){W=null;return;}
   else if(W.grip){{const [c,,b]=parts(x).at(-1);G={pull:true,k:x.k,x,n:W.n,off:W.y-board.getBoundingClientRect().top-(b-c*720)*K,now:null};}sel=x.k;W.n.classList.add('pull');buzz(8);}else lift(e,x,W.n,false);
  }
  if(!G)return;e.preventDefault();if(!G.pull){drag(e);return;}
  const g=planNear(gaps,(G.x.a+G.x.b)/2),r=board.getBoundingClientRect(),s=planStretch(o.list,G.x,snap(Math.min(g.b,half(e.clientX-r.left)*720+(e.clientY-r.top-G.off)/K)),g);G.now=s.list;show(s.list);tell(s.me);if(G.last!==s.me.b){G.last=s.me.b;buzz(4);}
 });
 const end=cancel=>e=>{if(!W||e.pointerId!==W.id)return;W=null;if(!G)return;drop(cancel);if(K!==board.clientHeight/720)frame();};on('pointerup',end(false));on('pointercancel',end(true));
 on('click',e=>{if(flat||dragged||G)return;const n=e.target.closest('.pl-bk');if(n?.dataset.job){const j=o.job(n.dataset.job);if(j)quick(j.title,jobMins(j.duration),j.study);}else if(n){sel=sel===+n.dataset.k?null:+n.dataset.k;all();}else if(e.target.closest('.pl-board')){sel=null;all();}});
 on('keydown',e=>{
  const x=o.list.find(x=>x.k===+e.target.dataset?.k),m={ArrowUp:-10,ArrowDown:10}[e.key];if(!x||flat||G)return;
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();sel=x.k;remove();}else if(m){e.preventDefault();sel=x.k;if(e.shiftKey){size(m);return;}
   const len=x.b-x.a,i=gaps.findIndex(g=>x.a>=g.a&&x.b<=g.b);let g=gaps[i],a=x.a+m;if(!g)return;if(a<g.a&&gaps[i-1]){g=gaps[i-1];a=g.b-len;}else if(a+len>g.b&&gaps[i+1]){g=gaps[i+1];a=g.a;}
   const s=planRoom(o.list.filter(y=>y!==x),{...x,a,b:a+len},g);if(s)o.list=s.list;all();}
 });
 const seen=new ResizeObserver(()=>{if(!G&&!flat)frame();});seen.observe(board);
 return {show:frame,quick,size,resize,chosen,remove,flat(v){flat=v;sel=null;board.classList.toggle('flat',v);$('.pl-page').classList.toggle('done',v);all();},stop(){ac.abort();seen.disconnect();G=W=null;}};
}
function planOpen(day,step=1,from=[],eager=false,put=false){
 own();plannerFonts();if(document.getElementById('dp-plan'))return;
 const name=book,v=record('day',day),open=new Set(array(v.tasks).filter(t=>!t.done).map(t=>t.title)),mine=array(v.events).filter(e=>e.band&&open.has(e.title)&&Number.isFinite(timeMins(e.time))),was=mine.map(e=>e.id);
 let nid=1,bands=(mine.length?mine.map(e=>({a:timeMins(e.time),b:Math.min(1440,timeMins(e.time)+(Number(e.duration)||60)),title:e.title,eid:e.id,study:studyOf(array(v.tasks).find(t=>!t.done&&t.title===e.title))||undefined})):from).map(x=>({...x,k:nid++})),again=record('pref','bands').on!==false,ring=alarmWant(),lead=Number(alarmState().lead)||0,exam='',B=null,tt=0,busy=false;
 const d=document.createElement('dialog');d.id='dp-plan';d.setAttribute('aria-label','하루 계획 짜기');d.innerHTML='<div class="pl-page"></div><dialog class="pl-sheet" aria-label="루틴 적기"></dialog><p class="pl-toast" role="status"></p>';document.body.append(d);
 const $=q=>d.querySelector(q),pageEl=$('.pl-page'),paper=$('.pl-sheet'),slots=()=>planSlots(day,was,true),when=day===todayStr()?'오늘':'이날';
 const say=t=>{const e=$('.pl-toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2200);};
 const list=()=>routineList();
 /* 요일이 달라 이날 시간판에 안 나오는 루틴. 말없이 비워 두지 않고 이름을 보여 주고, 누르면 이날만 넣는다 (v20261226-D) */
 const wday=dayNames[(date(day).getDay()+6)%7]+'요일',isOff=r=>!r.sleep&&!routineOccurs(r,day),hasOn=r=>effectiveEvents(day).some(e=>e.id==='routine:'+r.id+':'+day);
 const offHtml=()=>{const off=list().filter(isOff);return off.length?'<div class="pl-off" role="group" aria-label="'+wday+'에 쉬는 루틴"><span>'+wday+'이라<br>쉬는 루틴</span>'+off.map(r=>planBtn('today',(hasOn(r)?planIcon(dpIcons.check,15):'+ ')+E(r.title),hasOn(r)?'on':'','data-id="'+E(r.id)+'" aria-pressed="'+hasOn(r)+'" aria-label="'+E(r.title)+', '+when+'만 넣기"')).join('')+'</div>':'';};
 /* 만든 할 일 블록. 하나도 없으면 만들기 버튼과 작은 예시를 보여 준다 */
 const egHtml=()=>{const had=new Set(planJobList().map(j=>j.title));return planJobs.map(([n],i)=>had.has(n)?'':'<button type="button" data-pl="eg" data-id="'+i+'">'+n+'</button>').join('');};
 const trayHtml=()=>{const js=planJobList();return js.length?'<div class="pl-tray'+(js.length>4?' many':'')+'" role="group" aria-label="할 일 블록">'+js.map(j=>'<div class="pl-job"><button type="button" class="pl-bk" data-job="'+E(j.id)+'" style="--pen:'+penOf(j.title)+'" aria-label="'+E(j.title)+' 블록 놓기"><span>'+E(j.title)+'</span><time aria-hidden="true">'+spanText(jobMins(j.duration))+'</time></button><button type="button" class="pl-len" data-pl="job" data-id="'+E(j.id)+'" aria-label="'+E(j.title)+' 고치기">'+spanText(jobMins(j.duration))+'</button></div>').join('')+'</div>'
  :'<button type="button" class="pl-new" data-pl="own"><b>+</b> 할 일 만들기</button><div class="pl-eg"><span>예시</span>'+egHtml()+'</div>';};
 const moreHtml=()=>(planJobList().length?planBtn('own','+ 할 일 만들기'):'')+'<button type="button" class="pl-again" role="switch" aria-checked="'+again+'" data-pl="again"><span>다음에도<br>이 시간에</span><i></i></button><div class="pl-ring">'+planIcon('<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20a2 2 0 0 0 4 0"/>',22)+'<span>알람도 같이</span>'+(ring?alarmSelect(lead,'data-ring'):'')+'<button type="button" class="pl-again" role="switch" aria-checked="'+ring+'" aria-label="알람도 같이 맞추기" data-pl="ring"><i></i></button></div>';
 /* 시험까지 나눈 몫: 먼저 놓아 두지 않고 점선 블록으로 권한다. 놓으면 사라지고, 빼면 다시 나온다 */
 let extra;const share=()=>{const planned=shareHeld(day,mine.map(e=>e.title));for(const b of bands)if(b.study)planned[b.study.kind]+=b.study.n;return shareOf(day,{planned,exam,extra});};
 let picks=null;const weak=()=>bands.some(b=>b.study?.kind==='weak')?null:weakJob(day,{mine:mine.map(e=>e.title),ids:picks});
 if(eager){const x=shareOf(day,{planned:shareZero()}),gone=x&&globalThis.NoahPlannerCore.missed(record('pref','share'),x.all,todayStr(),shareWeek());if(gone)extra=Object.fromEntries(shareKinds.map(k=>[k,Math.min(gone[k],x.all[k].quota)]));if(extra)bands=bands.filter(b=>!b.study||b.eid);}
 const jobHtml=y=>'<div class="pl-job"><button type="button" class="pl-bk" data-job="'+y.id+'" style="--pen:'+penOf(y.title)+'" aria-label="'+y.title+', '+spanText(y.duration)+' 블록 놓기"><span>'+y.title+'</span><b aria-hidden="true">'+spanText(y.duration)+'</b></button></div>';
 const weakHtml=()=>{const x=weak();return x?'<div class="pl-head2"><span>두 번 이상 틀린 것</span><button type="button" data-pl="weak">무엇인지 보기</button></div><div class="pl-tray share" role="group" aria-label="두 번 이상 틀린 것">'+jobHtml(x)+'</div>':'';};
 const shareHtml=()=>examHtml()+weakHtml(),examHtml=()=>{const x=share();if(!x?.list.length)return '';const heavy=x.list.reduce((n,y)=>n+y.duration,0)>120;return '<div class="pl-head2"><span>시험까지 '+x.left+'일, '+when+' 몫</span><button type="button" data-pl="range">'+(heavy?'많으면 범위 줄이기':'시험 범위')+'</button></div><div class="pl-tray share" role="group" aria-label="시험까지 나눈 '+when+' 몫">'+x.list.map(jobHtml).join('')+'</div>';};
 const shareDraw=()=>{const e=$('.pl-share'),h=step===2?shareHtml():'';if(e&&e.innerHTML!==h)e.innerHTML=h;};
 const trayDraw=()=>{if(step!==2||!$('.pl-jobs'))return;const x=$('.pl-tray')?.scrollLeft||0;$('.pl-jobs').innerHTML=trayHtml();$('.pl-more').innerHTML=moreHtml();if($('.pl-tray'))$('.pl-tray').scrollLeft=x;B?.show();};
 const fit=()=>{bands=planFit(bands,planGaps(slots()));};
 const bar=n=>'<div class="pl-bar">'+planBtn(n===1?'close':'back',planIcon(n===1?'<path d="M6 6l12 12M18 6L6 18"/>':dpIcons.back),'','aria-label="'+(n===1?'닫기':'이전')+'"')+'<div class="pl-steps" role="img" aria-label="2단계 중 '+n+'단계">'+[1,2].map(i=>'<i class="'+(i<=n?'on':'')+'"></i>').join('')+'</div></div>';
 function draw(top){
  const all=list();B?.stop();B=null;pageEl.classList.toggle('blocks',step===2);if(step>2){step===3?rangeDraw():weakDraw();if(top)d.scrollTo(0,0);return;}
  pageEl.innerHTML=step===1?bar(1)+'<h2>매번 똑같은 일부터<br>적어 둘까요?</h2><p>정해진 시간을 먼저 빼고, 남는 시간에 공부를 넣어요.</p><div class="pl-chips">'+planPresets.map(([n],i)=>planBtn('preset',n,all.some(r=>r.title===n)?'on':'','data-id="'+i+'"')).join('')+planBtn('custom',planIcon(dpIcons.pen,18)+'직접 적기')+'</div><div class="pl-head"><h3>내 루틴</h3>'+(all.length?'<span>'+when+' 비는 시간 <b>'+spanText(planSlots(day,was).free)+'</b></span>':'')+'</div>'+
   (all.length?'<div>'+all.map(r=>{const a=timeMins(r.time);return '<div class="pl-rt"><button type="button" class="name" data-pl="edit" data-id="'+E(r.id)+'">'+E(r.title)+'<small>'+planDayText(r)+(isOff(r)?' · '+when+'은 '+wday+'이라 쉬어요':'')+'</small></button>'+planBtn('edit',clock(a)+' – '+clock((a+rDuration(r))%1440),'','data-id="'+E(r.id)+'" aria-label="'+E(r.title)+' 시간 고치기"')+'<button type="button" class="x" data-pl="drop" data-id="'+E(r.id)+'" aria-label="'+E(r.title)+' 지우기">×</button></div>';}).join('')+'</div>':'<p class="pl-empty">위에서 하나만 눌러 보세요.</p>')+
   (typeof takeExam==='function'&&!(data.goal?.examDate>=todayStr())?'<label class="pl-exam"><span>시험 보는 날 <small>있으면</small></span><b class="pl-b">'+(exam?+exam.slice(5,7)+'월 '+ +exam.slice(8)+'일':'날짜 고르기')+'</b><input type="date" data-exam min="'+todayStr()+'" value="'+exam+'" aria-label="시험 보는 날"></label>':'')+
   '<div class="pl-foot">'+(all.length?planBtn('go','이제 공부 시간 정하기','main','data-id="2"'):planBtn('go','<span>루틴 없이 할게요</span>','quiet','data-id="2"'))+'</div>'
  :bar(2)+'<div class="pl-title"><h2>언제 무엇을 할까요?</h2><b></b></div>'+offHtml()+'<div class="pl-board" role="group" aria-label="하루 시간판"></div><div class="pl-info" aria-live="polite"></div><div class="pl-share">'+shareHtml()+'</div><div class="pl-jobs">'+trayHtml()+'</div><div class="pl-more">'+moreHtml()+'</div><div class="pl-foot">'+planBtn('fill',planIcon(dpIcons.check)+'일지에 채우기','main')+'</div>';
  if(step===2)B=planBoard(d,{slots,get list(){return bands;},set list(x){const n=l=>l.filter(b=>b.study).map(b=>b.k).join(),was=n(bands);bands=x;if(n(x)!==was)shareDraw();},job:id=>(id==='weak'?weak():share()?.list.find(j=>j.id===id))||planJobList().find(j=>j.id===id),id:()=>nid++,say,hint:()=>planJobList().length?'아래 블록을 끌어다 시간판에 놓아 보세요.':'할 일을 만들어서 시간판에 놓아 보세요.',empty:when+'은 남은 시간이 없어요. 다음 날 쪽에서 짜 보세요.'});
  if(top)d.scrollTo(0,0);
 }
 /* 시험 범위: 안 나오는 단원을 빼면 남은 것만 다시 나눈다 */
 let off=null;
 const rangeRows=()=>{const m=new Map();for(const q of shareBank()){const c=q.part||'기타',x=m.get(c)||{n:0,left:0};x.n++;if(shareNew(q,todayStr()))x.left++;m.set(c,x);}return [...m].sort(([a],[b])=>naturalCompare(a,b));};
 function rangeDraw(){
  const rows=rangeRows(),x=shareOf(day,{planned:shareZero(),exam,off}),q=shareKinds.filter(k=>x?.all[k].quota).map(k=>shareTitle(k,x.all[k].quota)),all=!off.size,y=d.scrollTop;
  pageEl.innerHTML='<div class="pl-bar">'+planBtn('unrange',planIcon(dpIcons.back),'','aria-label="이전"')+'</div><h2>시험에 나오는 곳만<br>남겨 주세요</h2><p>고른 단원에서 아직 안 본 것을 시험 전날까지 똑같이 나눠요.</p><div class="pl-head"><h3>단원</h3><button type="button" class="pl-all" data-pl="offall">'+(all?'모두 빼기':'모두 고르기')+'</button></div><div class="pl-range">'+rows.map(([c,r],i)=>'<button type="button" data-pl="off" data-id="'+i+'" aria-pressed="'+!off.has(c)+'"><i>'+planIcon(dpIcons.check,17)+'</i><span>'+E(typeof unitTitle==='function'?unitTitle(c,unitOrgRead(data.unitOrg)):c)+'</span><small>'+(r.left?'안 본 것 '+r.left+'개':'다 봤어요')+'</small></button>').join('')+'</div><div class="pl-foot"><p class="pl-sum" role="status">'+(q.length?'하루에 <b>'+q.join(', ')+'</b>':'나눌 것이 없어요.')+'</p>'+planBtn('putrange','이 범위로 나누기','main',rows.some(([c])=>!off.has(c))?'':'disabled')+'</div>';d.scrollTop=y;
 }
 /* 두 번 이상 틀린 것: 무엇이 들어 있는지 보고, 빼거나 더한다 (v20261231-B) */
 let wl=[],on=null;
 function weakDraw(){
  const y=d.scrollTop,n=on.size;pageEl.innerHTML='<div class="pl-bar">'+planBtn('unrange',planIcon(dpIcons.back),'','aria-label="이전"')+'</div><h2>두 번 이상<br>틀린 것이에요</h2><p>고른 것만 블록에 담겨요. 두 날을 맞히면 여기서 빠져요.</p><div class="pl-range weak">'+wl.map((q,i)=>'<button type="button" data-pl="pick" data-id="'+i+'" aria-pressed="'+on.has(String(q.id))+'"><i>'+planIcon(dpIcons.check,17)+'</i><span>'+E(text(q.question,90))+(String(q.question).length>90?'…':'')+'</span><small>'+Math.max(q.wrongCount||0,q.studyMisses||0)+'번</small></button>').join('')+'</div><div class="pl-foot"><p class="pl-sum" role="status">'+(n?'<b>'+n+'개</b>를 골랐어요.':'하나 이상 골라 주세요.')+'</p>'+planBtn('putweak','이대로 담기','main',n?'':'disabled')+'</div>';d.scrollTop=y;
 }
 /* 루틴 한 장 */
 let R=null;
 const paperDraw=()=>{for(const b of paper.querySelectorAll('[data-pl=wd]')){const on=R.days.includes(b.dataset.id);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));}const no=paper.querySelector('.pl-no');if(no)no.textContent=R.days&&!R.days.includes(String(date(day).getDay()))?when+'은 '+wday+'이라 시간판에 안 나와요.':'';};
 function openPaper(r){
  R=r;paper.setAttribute('aria-label','루틴 적기');paper.innerHTML='<div class="dp-sign"><svg viewBox="0 0 100 47" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M0 47L50 1L100 47"/></svg><i></i><span>매번 똑같은 일</span><input class="nm" maxlength="40" aria-label="루틴 이름" placeholder="이름 적기" value="'+E(r.title)+'"></div>'+wheelHtml(10)+
   (r.sleep?'<p>자는 시간은 시간표에서 빼 둘게요.</p>':'<div class="pl-days">'+[...'1234560'].map(n=>planBtn('wd',dayNames[(+n+6)%7],'','data-id="'+n+'"')).join('')+'</div><div class="pl-quick">'+[['평일','12345'],['주말','06'],['매일','0123456']].map(([t,k])=>'<button type="button" data-pl="wds" data-id="'+k+'">'+t+'</button>').join('')+'</div><p class="pl-no" role="status"></p>')+'<p class="pl-err" role="status"></p>'+planBtn('put',r.id?'이대로 고치기':'루틴에 넣기','main')+planBtn('shut','<span>닫기</span>','quiet');
  dayWheel(paper,{get:()=>[R.a,(R.b-R.a+1440)%1440],set:(a,n)=>{R.a=a;R.b=(a+n)%1440;paper.querySelector('.pl-err').textContent='';},min:20,pen:'#dccff5'});
  paperDraw();paper.showModal();paper.querySelector(r.title?'[data-pl=put]':'.nm').focus();
 }
 let L=null,lenDone=null;
 function openLen(title,n,note,done){R=null;lenDone=done;paper.setAttribute('aria-label',title+' 시간 정하기');paper.innerHTML='<h3>'+E(title)+'<br>얼마나 할까요?</h3>'+lenHtml+'<p class="pl-err" role="status">'+'</p>'+(note?'<p>'+note+'</p>':'')+planBtn('putlen','이대로 정하기','main')+planBtn('shut','<span>닫기</span>','quiet');L=lenBox(paper,n,()=>{paper.querySelector('.pl-err').textContent='';});paper.showModal();paper.querySelector('[data-pl=putlen]').focus();}
 /* 할 일 블록 한 장 */
 let J=null;
 const penDraw=()=>{for(const b of paper.querySelectorAll('[data-pl=pen]'))b.setAttribute('aria-pressed',String(pens[b.dataset.id]===J.color));};
 function openJob(j){
  R=null;J=j;const eg=j.id||j.title?'':egHtml();paper.setAttribute('aria-label',j.id?'할 일 고치기':'할 일 만들기');
  paper.innerHTML='<h3>'+(j.id?'할 일 고치기':'어떤 일을 할까요?')+'</h3><input class="nm" maxlength="60" enterkeyhint="done" aria-label="할 일 이름" placeholder="이름 적기" value="'+E(j.title)+'">'+(eg?'<div class="pl-eg"><span>예시</span>'+eg+'</div>':'')+lenHtml+'<div class="pl-pens" role="group" aria-label="색">'+pens.map((c,i)=>'<button type="button" data-pl="pen" data-id="'+i+'" style="--pen:'+penShow(c)+'" aria-label="'+(i+1)+'번 색"></button>').join('')+'</div><p class="pl-err" role="status"></p>'+planBtn('make',j.id?'이대로 고치기':'블록 만들기','main')+(j.id?planBtn('unjob','<span>이 블록 지우기</span>','quiet'):'')+planBtn('shut','<span>닫기</span>','quiet');
  L=lenBox(paper,j.duration,()=>{paper.querySelector('.pl-err').textContent='';});penDraw();paper.showModal();paper.querySelector(j.title?'[data-pl=make]':'.nm').focus();
 }
 const saveJobs=(fn,then)=>{void planCommit(name,()=>planChange('pref:jobs',v=>{v.events=fn(jobsOf(v));})).then(ok=>{if(!d.isConnected)return;trayDraw();then?.();if(!ok)say('저장하지 못했어요. 다시 시도해 주세요.');});};
 const paperOf=r=>{const a=timeMins(r.time);return {id:r.id,title:r.title,sleep:!!r.sleep,a,b:(a+rDuration(r))%1440,days:planDays(r)};};
 const save1=fn=>{const go=planCommit(name,fn);void go.then(ok=>{if(!d.isConnected)return;fit();draw();if(!ok)say('저장하지 못했어요. 다시 시도해 주세요.');});};
 /* 그날에만 옮겨 둔 같은 루틴이 남아 있으면 고친 시간이 안 보이므로 그날 것은 걷는다 */
 const clearDay=id=>planChange(key('day',day),v=>{const n=array(v.events).filter(e=>e.id!=='routine:'+id+':'+day);if(n.length!==array(v.events).length)v.events=n;});
 const acts={
  range(){off=shareOff();step=3;draw(true);},unrange(){step=2;draw(true);},off(id){const c=rangeRows()[id][0];off.has(c)?off.delete(c):off.add(c);rangeDraw();$('.pl-range [data-id="'+id+'"]')?.focus({preventScroll:true});},offall(){off=off.size?new Set():new Set(rangeRows().map(([c])=>c));rangeDraw();},
  putrange(){const next=[...off];extra=undefined;step=2;void planCommit(name,()=>planChange('pref:share',v=>{if(next.join('|')===array(v.off).join('|'))return;v.off=next;for(const k of ['day','per','put','seen'])delete v[k];})).then(ok=>{if(!d.isConnected)return;bands=bands.filter(b=>!b.study||b.eid);draw(true);if(!ok)say('저장하지 못했어요. 다시 시도해 주세요.');});},
  weak(){const x=weak();if(!x)return;wl=x.all;on=new Set(x.study.ids.map(String));step=4;draw(true);},pick(id){const k=String(wl[id].id);on.has(k)?on.delete(k):on.add(k);weakDraw();$('.pl-range [data-id="'+id+'"]')?.focus({preventScroll:true});},putweak(){picks=on;step=2;draw(true);},
  close(){d.close();},back(){step--;draw(true);},
  go(id){step=+id;if(step===2)fit();draw(true);},
  preset(id){const [t,a,b,days]=planPresets[id],r=list().find(r=>r.title===t);openPaper(r?paperOf(r):{title:t,sleep:t==='잠',a,b,days});},
  custom(){openPaper({title:'',a:960,b:1020,days:'12345'.includes(String(date(day).getDay()))?'12345':'0123456'});},edit(id){const r=list().find(r=>r.id===id);if(r)openPaper(paperOf(r));},
  drop(id){save1(()=>{planChange('pref:routines',v=>v.events=array(v.events).filter(r=>r.id!==id));clearDay(id);});},
  wd(id){R.days=R.days.includes(id)?R.days.replace(id,''):[...R.days+id].sort().join('');paperDraw();},wds(id){R.days=id;paperDraw();},shut(){paper.close();},
  put(){
   const title=text(paper.querySelector('.nm').value,40).trim(),err=paper.querySelector('.pl-err'),len=(R.b-R.a+1440)%1440;
   err.textContent=!title?'이름을 적어 주세요.':!R.sleep&&!R.days?'요일을 하나 이상 골라 주세요.':len<20?'20분보다 길게 정해 주세요.':'';if(err.textContent){if(!title)paper.querySelector('.nm').focus();return;}
   const r={...R},id=r.id||uid(),repeat=r.sleep?'none':r.days==='0123456'?'daily':r.days==='12345'?'weekdays':r.days==='06'?'weekends':'custom';paper.close();
   save1(()=>{planChange('pref:routines',v=>{const old=array(v.events).find(x=>x.id===id),x={since:todayStr(),kind:'life',color:'#dce4ec',pattern:'gingham',preset:'',locked:false,...old,id,title,time:clock(r.a),duration:len,repeat,days:repeat==='custom'?[...r.days].map(Number):[],...(r.sleep?{sleep:true}:{})};v.events=old?array(v.events).map(y=>y.id===id?x:y):[...array(v.events),x];});clearDay(id);});
  },
  today(id){const r=list().find(r=>r.id===id);if(!r)return;const on=hasOn(r);save1(()=>planChange(key('day',day),v=>{v.events=array(v.events).filter(e=>e.id!=='routine:'+id+':'+day);if(!on)v.events.push(instance(r,day));}));},
  again(id,b){again=!again;b.setAttribute('aria-checked',String(again));},
  ring(){const why=alarmWhy();if(!ring&&why){say(why);return;}ring=!ring;$('.pl-more').innerHTML=moreHtml();$('.pl-ring .pl-again').focus();},
  len(){const x=B?.chosen();if(x)openLen(x.title,x.b-x.a,'',n=>B?.resize(n));},
  putlen(){const n=L.get();if(n<20){paper.querySelector('.pl-err').textContent='20분보다 길게 정해 주세요.';return;}paper.close();lenDone(n);},
  size(id){B?.size(+id);},pull(){B?.remove();},
  /* 할 일도 루틴처럼 직접 만든다. 이름, 걸리는 시간, 색을 정하면 아래에 블록으로 남아 다음에도 쓴다 (v20261226-D) */
  own(){const used=new Set(planJobList().map(j=>j.color));openJob({title:'',duration:60,color:pens.find(c=>!used.has(c))||pens[0]});},
  job(id){const j=planJobList().find(j=>j.id===id);if(j)openJob({...j,duration:jobMins(j.duration),color:pens.includes(j.color)?j.color:pens[0]});},
  eg(id){const [title,color,duration]=planJobs[id];if(!paper.open){openJob({title,color,duration});return;}J.color=color;paper.querySelector('.nm').value=title;L.show(duration);penDraw();},
  pen(id){J.color=pens[id];penDraw();},
  make(){
   const err=paper.querySelector('.pl-err'),title=text(paper.querySelector('.nm').value,60).trim(),duration=L.get(),{id,color}=J,was=planJobList().find(j=>j.id===id)?.title;
   err.textContent=!title?'이름을 적어 주세요.':planJobList().some(j=>j.id!==id&&j.title===title)?'같은 이름의 할 일이 있어요.':duration<20?'20분보다 길게 정해 주세요.':'';if(err.textContent){if(duration>=20)paper.querySelector('.nm').focus();return;}
   paper.close();if(was)bands=bands.map(x=>x.title===was&&!x.eid?{...x,title}:x);
   saveJobs(js=>id&&js.some(j=>j.id===id)?js.map(j=>j.id===id?{...j,title,duration,color}:j):[...js,{id:uid(),title,duration,color}],id?null:()=>{const t=$('.pl-tray');if(t)t.scrollLeft=t.scrollWidth;});
  },
  unjob(){const id=J.id;paper.close();saveJobs(js=>js.filter(j=>j.id!==id));},
  async fill(){
   if(busy)return;const at=JSON.stringify(bands.map(x=>[x.k,x.a,x.b]).sort((x,y)=>x[1]-y[1]));fit();
   if(!bands.length&&!was.length){B?.show();say('블록을 하나 이상 놓아 주세요.');return;}
   if(JSON.stringify(bands.map(x=>[x.k,x.a,x.b]))!==at){B?.show();say('시간이 지나서 블록을 옮겼어요. 한 번 더 봐 주세요.');return;}
   /* 허용 물음은 누른 그 순간에 띄워야 폰이 받아 준다. 그래서 저장을 기다리기 전에 먼저 묻는다 */
   const asked=ring&&bands.length?pushSubscribe():null;asked?.catch(()=>{});
   busy=true;B?.flat(true);const pressed=new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion:reduce)').matches?0:620+bands.length*90));
   const ok=await planCommit(name,()=>{selected=day;mode='day';wizard=null;plannerWrite=null;planApply(day,bands,was,again);if(exam)takeExam(exam);});busy=false;if(ok&&day===todayStr())lateHush();
   if(!ok){B?.flat(false);say('저장하지 못했어요. 다시 눌러 주세요.');bands=bands.map(b=>{const e=array(record('day',day).events).find(e=>e.band&&timeMins(e.time)===b.a);return e?{...b,eid:e.id,title:e.title}:b;});was.push(...bands.map(b=>b.eid).filter(x=>x&&!was.includes(x)));return;}
   await pressed;planFresh=Date.now();render();d.close();window.scrollTo(0,0);
   if(asked)showToast(await alarmAfterPlan(day,asked,lead));else if(!ring&&alarmAll()&&alarmAble())await alarmToggle();
  }
 };
 d.addEventListener('click',e=>{const b=e.target.closest('[data-pl]');if(b&&!b.disabled){void acts[b.dataset.pl](b.dataset.id,b);return;}const i=e.target.closest('label')?.querySelector('input[type=date]');if(i)try{i.showPicker();}catch(_){}});
 d.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();if(e.target.matches('.nm'))R?acts.put():acts.make();else e.target.blur();}});
 d.addEventListener('change',e=>{
  const el=e.target;if(el.dataset.ring!==undefined){lead=Number(el.value)||0;return;}if(el.dataset.exam!==undefined){exam=el.value>=todayStr()?el.value:'';draw();}
 });
 d.addEventListener('close',e=>{if(e.target===d){clearTimeout(tt);B?.stop();d.remove();}});
 if(step===2)fit();draw();d.showModal();
 /* '내일 계획에 넣기'로 열었으면 다시 볼 것 블록을 바로 놓아 준다. 옮기거나 뺄 수 있다 */
 if(put){const j=weak();if(j){B?.show();B?.quick(j.title,j.duration,j.study);}}
}
/* ── 한 주 돌아보기와 새 다짐 (v20261226-F) ── 화면을 덮는 종이 세 장: 얼마나 했나, 어땠나, 다음 주 다짐.
   모두 그 주의 쪽(week:월요일)에 적는다. rvTags(고른 말)·rvVow(다짐을 지켰는지)·rvAt(마친 때)·memo(주간 회고)는 돌아본 주에,
   vow(다짐)와 이어 가는 목표는 다음 주에 들어간다. 이어 가는 목표의 id 는 'rv-'로 시작해서 다시 돌아봐도 두 번 들어가지 않는다. */
const rvTags={steady:['꾸준히 했어요',2],deep:['집중이 잘 됐어요',1],plan:['계획대로 했어요',4],much:['계획이 많았어요',0],short:['시간이 모자랐어요',3],late:['자꾸 미뤘어요',7]};
const rvKept=['잘 지켰어요','반쯤 지켰어요','못 지켰어요'],rvKey=first=>book+'|'+first;
let rvDraft=null,vowFresh='';
/* 다짐 칸은 적은 만큼만 높아진다 */
const vowGrow=el=>{if(el){el.style.height='auto';el.style.height=el.scrollHeight+'px';}};
const weekDays=first=>Array.from({length:7},(_,i)=>shift(first,i));
/* 돌아보기는 일요일에 열린다 (v20261227-H). 마칠 때까지 남아 있고, 마치기 전에는 그다음 주의 계획을 세울 수 없다.
   RV_FROM 은 이 규칙이 시작된 주. 그전 주를 안 돌아봤다고 막지 않는다. 다짐과 고른 말은 늘 보인다 */
const RV_FROM='2026-12-21';
const reviewDay=()=>date(todayStr()).getDay()===0;
/* 아직 안 마친 돌아보기: 일요일에는 이번 주, 다른 날에는 지난주. 적은 것이 없는 주는 묻지도 막지도 않는다 */
function reviewDue(){
 const now=week(todayStr()),first=reviewDay()?now:shift(now,-7);if(first<RV_FROM||record('week',first).rvAt)return '';
 return array(record('week',first).tasks).length||weekDays(first).some(d=>stats(d).minutes>0||array(record('day',d).tasks).length)?first:'';
}
/* 돌아보기를 안 마쳤는데 그 뒤의 주에 계획을 넣으려 하면 돌아보기를 먼저 열고, 마치면 하려던 일(go)로 이어 간다 */
function holdPlan(day,go){const first=reviewDue();if(!first||week(day)<=first)return false;reviewOpen(first,go);return true;}
function reviewAsk(){
 const first=reviewDue();if(!first||mode==='month'||selected<first||(mode==='day'&&selected<todayStr()))return '';
 return '<section class="dw-ask"><strong>'+weekName(first)+', 어땠나요?</strong><p>돌아보고 나면 '+vowWhen(shift(first,7))+' 계획을 짤 수 있어요.</p>'+dpBtn('review','한 주 돌아보기','pen','main','data-date="'+first+'"')+'</section>';
}
const vowWhen=first=>{const now=week(todayStr());return first===now?'이번 주':first===shift(now,7)?'다음 주':'이 주의';};
/* 다짐은 타이머와 같은 팻말에 걸린다. 주간에서는 맨 위에, 일간에서는 한 줄로 보인다. 누르면 고친다 */
function vowSign(v,first){if(!v.vow)return '';const fresh=vowFresh===book+first;vowFresh='';return '<button type="button" class="dw-vow'+(fresh?' fresh':'')+'" data-sd="vow-edit" aria-label="'+vowWhen(first)+' 다짐, '+E(v.vow)+'. 고치기">'+dpSign(vowWhen(first)+' 다짐',v.vow)+'</button>';}
function vowLine(){const vow=record('week',selected).vow;return vow?'<p class="dw-line"><small>'+vowWhen(week(selected))+' 다짐</small><span>'+E(vow)+'</span></p>':'';}
function vowSheet(first){
 own();const name=book,was=text(record('week',first).vow,40);
 const d=sheet('<h3>'+vowWhen(first)+' 다짐</h3><textarea class="dw-vowin" maxlength="40" rows="1" aria-label="다짐" placeholder="한 줄로 적기">'+E(was)+'</textarea>'+dpBtn('put','이대로 걸어 두기','check','main')+(was?btn('drop','다짐 지우기','dp-quiet'):'')+btn('close','닫기','dp-quiet'),vowWhen(first)+' 다짐',a=>{
  if(a==='close')return true;const vow=a==='drop'?'':d.querySelector('textarea').value.replace(/\s+/g,' ').trim();if(a==='put'&&!vow){d.querySelector('textarea').focus();return false;}
  void planCommit(name,()=>{planChange(key('week',first),v=>{if(vow)v.vow=vow;else delete v.vow;});if(vow&&vow!==was)vowFresh=name+first;}).then(ok=>{if(!ok)showToast('저장하지 못했어요. 저장하기를 다시 눌러 주세요.');});return true;
 }),el=d.querySelector('textarea');vowGrow(el);el.addEventListener('input',()=>vowGrow(el));el.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();el.blur();}});
}
/* 할 일 이름에서 시간과 번호를 떼어, 같은 일을 한데 모은다 */
const rvName=t=>goalText(planBase(String(t||'').replace(/\s*\d+\s*분( \d+)?$/,'').replace(/^(단어|문제|다시 볼 것) \d+개( \d+)?$/,'$1').trim()));
function weekSum(first){
 const ds=weekDays(first),map=subjectPens(),jobs=new Map(),left=new Map(),goals=array(record('week',first).tasks).map(t=>({t,g:weekGoal(t,ds)}));let min=0,quiz=0,right=0,best=null;const on=[];
 for(const d of ds){
  const s=stats(d);min+=s.minutes;quiz+=s.done;right+=s.correct;if(s.minutes||s.done)on.push(d);if(s.minutes>(best?.min||0))best={d,min:s.minutes};
  for(const x of weekItems(d,map)){
   const n=rvName(x.title);if(x.real){const j=jobs.get(n)||{name:n,pen:x.pen,min:0};j.min+=x.real;jobs.set(n,j);}
   /* 지난 날의 못 끝낸 할 일. 뒤에 끝냈거나 거의 다 공부했으면 뺀다 */
   /* 시험까지 나눈 몫은 남은 날에 저절로 다시 나뉘므로 못 한 일로 넘기지 않는다 */
   if(x.id&&!x.study&&d<=todayStr()&&!goals.some(y=>y.g.hit(x.title)||rvName(y.g.name)===n)){if(x.done||(x.plan&&x.real>=x.plan*.8))left.delete(n);else left.set(n,{name:n,pen:x.pen});}
  }
 }
 return {min:Math.round(min),quiz,right,best,on,goals,left:[...left.values()],jobs:[...jobs.values()].sort((a,b)=>b.min-a.min)};
}
/* 다짐 예시: 고른 말에서 먼저 뽑고, 남는 자리는 이번 주 기록에서 채운다 */
function vowIdeas(tags,s,carried){
 const out=[];if(tags.includes('much'))out.push('할 일은 하루 세 개까지만');if(tags.includes('late'))out.push('정한 시각에 바로 시작하기');if(tags.includes('short'))out.push('일어나서 30분 먼저 하기');
 if(carried[0]&&carried[0].length<=18)out.push(carried[0]+'부터 하기');
 if(s.on.length&&s.on.length<7)out.push('일주일에 '+(s.on.length+1)+'일 공부하기');
 if(s.min&&s.on.length)out.push('하루 '+spanText(Math.min(600,Math.floor(s.min/s.on.length/10)*10+10))+' 채우기');
 out.push('매일 10분이라도 펴 보기','자기 전에 5분 복습하기');return out.slice(0,3);
}
function reviewOpen(first,go){
 own();plannerFonts();if(document.getElementById('dp-plan'))return;
 const name=book,next=shift(first,7),can=next>=week(todayStr()),last=can?3:2,v=record('week',first),nv=record('week',next),s=weekSum(first),before=Math.round(weekDays(shift(first,-7)).reduce((n,d)=>n+stats(d).minutes,0)),nextWord=vowWhen(next);
 const had=new Set(array(nv.tasks).map(t=>t.id)),items=[...s.goals.map(({t,g})=>({id:'rv-'+t.id,from:t.id,title:String(t.title??''),name:g.name,pen:penOf(String(t.title??'')),done:!!t.done,g})),...s.left.slice(0,5).map(x=>({id:'rv-'+x.name.slice(0,80),title:x.name,name:x.name,pen:x.pen}))];
 const st=rvDraft?.key===rvKey(first)?rvDraft:rvDraft={key:rvKey(first),step:1,tags:array(v.rvTags).filter(k=>rvTags[k]),memo:String(v.memo||''),kept:v.rvVow,vow:text(nv.vow,40),done:Object.fromEntries(items.filter(x=>x.from).map(x=>[x.id,x.done])),carry:Object.fromEntries(items.map(x=>[x.id,v.rvAt?had.has(x.id):!!x.from&&!x.done])),add:[]};
 st.step=Math.min(st.step,last);const on=x=>can&&!!st.carry[x.id],kept=()=>items.filter(on);
 const d=document.createElement('dialog');d.id='dp-plan';d.className='rv';d.setAttribute('aria-label','한 주 돌아보기');d.innerHTML='<div class="pl-page"></div><p class="pl-toast" role="status"></p>';document.body.append(d);let busy=false,tt=0;
 const $=q=>d.querySelector(q),say=t=>{const e=$('.pl-toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2200);};
 const bar=()=>'<div class="pl-bar">'+planBtn(st.step===1?'close':'back',planIcon(st.step===1?'<path d="M6 6l12 12M18 6L6 18"/>':dpIcons.back),'','aria-label="'+(st.step===1?'닫기':'이전')+'"')+'<div class="pl-steps" role="img" aria-label="'+last+'단계 중 '+st.step+'단계">'+Array.from({length:last},(_,i)=>'<i class="'+(i<st.step?'on':'')+'"></i>').join('')+'</div></div>';
 const press=(a,id,label,yes,extra='')=>planBtn(a,label,yes?'on':'','data-id="'+E(id)+'" aria-pressed="'+!!yes+'" '+extra);
 const why=go?'<p>돌아보기를 마치면 하던 계획으로 이어져요.</p>':'';
 const one=()=>{
  const gap=s.min-before,top=s.jobs.slice(0,5),most=top[0]?.min||1,fact=[s.best&&'가장 많이 한 날은 <b>'+dayNames[weekDays(first).indexOf(s.best.d)]+'요일, '+spanText(Math.round(s.best.min))+'</b>',s.on.length&&'공부한 날은 <b>'+s.on.length+'일</b>',s.quiz&&'복습은 <b>'+s.quiz+'문제</b>, 맞힌 것은 <b>'+Math.round(s.right/s.quiz*100)+'%</b>'].filter(Boolean);
  if(!s.min&&!s.quiz)return '<h2>'+weekName(first)+'에는<br>공부 기록이 없어요</h2><p>'+(can?'괜찮아요. '+nextWord+' 다짐부터 적어 봐요.':'어땠는지만 짧게 남겨 봐요.')+'</p>'+why;
  return '<h2>'+weekName(first)+',<br>이만큼 했어요</h2>'+why+'<div class="rv-sum"><strong>'+(s.min?spanText(s.min):s.quiz+'문제')+'</strong>'+(s.min&&before?'<span>지난주'+(gap?'보다 '+spanText(Math.abs(gap))+(gap>0?' 더 했어요':' 적어요'):'와 똑같아요')+'</span>':'')+'</div>'+
   '<div class="rv-jobs">'+top.map((j,i)=>'<div style="--pen:'+j.pen+';--w:'+Math.max(6,j.min/most*100).toFixed(1)+'%;--i:'+i+'"><i></i><span>'+E(j.name)+'</span><time>'+spanText(j.min)+'</time></div>').join('')+'</div>'+(fact.length?'<ul class="rv-fact">'+fact.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'');
 };
 const two=()=>'<h2>어떤 한 주였나요?</h2>'+(v.vow?'<h3>이번에 걸어 둔 다짐</h3><p class="rv-old"><span>'+E(v.vow)+'</span></p><div class="rv-three" role="group" aria-label="다짐을 지켰나요">'+rvKept.map((t,i)=>press('kept',i,t,st.kept===i)).join('')+'</div>':'')+
  (items.length?'<h3>목표 점검</h3>'+(can?'<p>못 끝낸 것은 '+nextWord+'로 가져갈 수 있어요.</p>':'')+'<div class="rv-goals">'+items.map(x=>{const done=!!st.done[x.id],part=done?100:x.g?.all?Math.round(x.g.ok/x.g.all*100):0;return '<div class="rv-goal" style="--pen:'+x.pen+';--part:'+part+'%">'+(x.from?'<button type="button" class="nm2" data-pl="done" data-id="'+E(x.id)+'" aria-pressed="'+done+'"><span>'+E(x.name)+'</span><small>'+(done?'다 했어요':x.g.all?x.g.all+'일 중 '+x.g.ok+'일':'했으면 눌러 주세요')+'</small></button>':'<div class="nm2"><span>'+E(x.name)+'</span><small>못 끝낸 할 일</small></div>')+(can&&!done?press('carry',x.id,(on(x)?planIcon(dpIcons.check,16):'')+nextWord+'로',on(x),'aria-label="'+E(x.name)+', '+nextWord+'로 가져가기"'):'')+'</div>';}).join('')+'</div>':'')+
  '<h3>한 주를 말해 보면</h3><div class="rv-tags" role="group" aria-label="맞는 말을 모두 고르기">'+Object.entries(rvTags).map(([k,[t,c]])=>press('tag',k,t,st.tags.includes(k),'style="--pen:'+penShow(pens[c])+'"')).join('')+'</div><label class="rv-memo"><span>남기고 싶은 말 <small>안 써도 돼요</small></span><textarea data-rv="memo" maxlength="2000" rows="4" placeholder="여기에 적어 보세요">'+E(st.memo)+'</textarea></label>';
 const three=()=>{const ideas=vowIdeas(st.tags,s,kept().map(x=>x.name)),others=array(nv.tasks).filter(t=>!items.some(x=>x.id===t.id));return '<h2>'+nextWord+'에는<br>어떻게 해 볼까요?</h2><div class="dp-sign"><svg viewBox="0 0 100 47" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M0 47L50 1L100 47"/></svg><i></i><small>'+nextWord+' 다짐</small><textarea class="dw-vowin" data-rv="vow" maxlength="40" rows="1" aria-label="다짐" placeholder="한 줄로 적기">'+E(st.vow)+'</textarea></div>'+
   '<div class="rv-ideas" role="group" aria-label="다짐 예시">'+ideas.map(t=>press('idea',t,E(t),st.vow===t)).join('')+'</div><h3>'+nextWord+' 목표</h3><div class="rv-goals">'+others.map(t=>'<div class="rv-goal" style="--pen:'+penOf(String(t.title??''))+'"><div class="nm2"><span>'+E(weekGoal(t,[]).name)+'</span></div></div>').join('')+[...kept(),...st.add.map(x=>({...x,name:x.title,pen:penOf(x.title)}))].map(x=>'<div class="rv-goal" style="--pen:'+x.pen+'"><div class="nm2"><span>'+E(x.name)+'</span></div><button type="button" class="x" data-pl="off" data-id="'+E(x.id)+'" aria-label="'+E(x.name)+' 빼기">×</button></div>').join('')+'</div><div class="rv-add"><input data-rv="goal" maxlength="120" enterkeyhint="done" autocomplete="off" aria-label="목표 추가" placeholder="목표 더 적기">'+planBtn('add','+','','aria-label="목표 추가"')+'</div>';};
 const foot=()=>st.step<last?planBtn('go','<span>다음</span>','main'):planBtn('finish',planIcon(dpIcons.check)+(!can?'다 봤어요':st.vow.trim()?'다짐 걸어 두기':'다짐 없이 마치기'),'main');
 const draw=top=>{const focus=!top&&document.activeElement?.closest?.('#dp-plan [data-pl]'),at=focus&&[focus.dataset.pl,focus.dataset.id];$('.pl-page').innerHTML=bar()+'<div class="rv-body'+(top?' in':'')+'">'+[one,two,three][st.step-1]()+'</div><div class="pl-foot">'+foot()+'</div>';vowGrow($('.dw-vowin'));if(top)d.scrollTo(0,0);if(at)[...d.querySelectorAll('[data-pl="'+at[0]+'"]')].find(b=>b.dataset.id===at[1])?.focus();};
 const acts={
  close(){d.close();},back(){st.step--;draw(true);},go(){st.step++;draw(true);},
  kept(id){st.kept=st.kept===+id?undefined:+id;draw();},tag(id){st.tags=st.tags.includes(id)?st.tags.filter(k=>k!==id):[...st.tags,id];draw();},
  done(id){st.done[id]=!st.done[id];st.carry[id]=!st.done[id];draw();},carry(id){st.carry[id]=!st.carry[id];draw();},
  idea(id){st.vow=st.vow===id?'':id;draw();},off(id){st.add=st.add.filter(x=>x.id!==id);if(st.carry[id])st.carry[id]=false;draw();},
  add(){const el=$('[data-rv=goal]'),title=text(el.value,120).trim();if(title)st.add.push({id:uid(),title,done:false});draw();$('[data-rv=goal]').focus();},
  async finish(){
   if(busy)return;busy=true;const extra=$('[data-rv=goal]')?.value.trim();if(extra)st.add.push({id:uid(),title:text(extra,120),done:false});const vow=st.vow.replace(/\s+/g,' ').trim();
   const ok=await planCommit(name,()=>{
    planChange(key('week',first),v=>{v.tasks=array(v.tasks).map(t=>'rv-'+t.id in st.done&&!!t.done!==st.done['rv-'+t.id]?{...t,done:st.done['rv-'+t.id]}:t);v.rvTags=st.tags;v.memo=st.memo;if(st.kept===undefined)delete v.rvVow;else v.rvVow=st.kept;v.rvAt=Date.now();});
    if(!can)return;
    planChange(key('week',next),v=>{
     if(vow)v.vow=vow;else delete v.vow;const off=new Set(items.filter(x=>!on(x)).map(x=>x.id)),list=array(v.tasks).filter(t=>!off.has(t.id)||t.done);
     for(const x of [...kept(),...st.add])if(!list.some(t=>t.id===x.id||rvName(weekGoal(t,[]).name)===rvName(x.name||x.title)))list.push({id:x.id,title:x.title,done:false});
     if(list.length||v.tasks)v.tasks=list;
    });
    if(!go){mode='week';selected=next===week(todayStr())?todayStr():next;weekWrite=weekOpen=null;layoutPicker=decorate=false;wizard=null;}
   });busy=false;
   if(!ok){say('저장하지 못했어요. 다시 눌러 주세요.');return;}
   rvDraft=null;d.close();vowFresh=can&&vow?name+next:'';render();if(go){d.remove();go();return;}window.scrollTo(0,0);if(!vow||!can)showToast('한 주 돌아보기를 마쳤어요');
  }
 };
 d.addEventListener('click',e=>{const b=e.target.closest('[data-pl]');if(b)void acts[b.dataset.pl](b.dataset.id);});
 d.addEventListener('input',e=>{const k=e.target.dataset.rv;if(k==='memo')st.memo=e.target.value;if(k==='vow'){st.vow=e.target.value;vowGrow(e.target);$('.pl-foot').innerHTML=foot();for(const b of d.querySelectorAll('[data-pl=idea]')){const y=b.dataset.id===st.vow;b.classList.toggle('on',y);b.setAttribute('aria-pressed',String(y));}}});
 d.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;const k=e.target.dataset.rv;if(k==='vow'){e.preventDefault();e.target.blur();}else if(k==='goal'){e.preventDefault();acts.add();}});
 d.addEventListener('close',()=>{clearTimeout(tt);d.remove();});
 draw(true);d.showModal();vowGrow($('.dw-vowin'));
}
/* ── 일정 넣기 (v20261225-Z) ── 일간·주간·월간 어디서나 오른쪽 아래 버튼 하나로 적는다. 이름만 적어도 들어가고, 날짜와 시각은 눌러서 고른다.
   할 일은 그날의 tasks 에, 시각이 있으면 같은 이름의 일정도 함께 넣는다. 약속은 시각이 있으면 그날의 events 에, 없으면 그달의 events 에 날짜와 함께 넣는다.
   적어 둔 약속을 누르면 같은 종이가 고치기로 열린다. */
/* 글을 쓰는 동안에는 추가 버튼을 치운다. 다른 버튼을 누르는 순간 손가락 밑에 다시 나타나 그 누름을 가로채지 않게, 조금 뒤에 돌려놓는다 */
const typing=()=>host?.classList.toggle('typing',host.contains(document.activeElement)&&document.activeElement.matches('textarea,input:not([type=checkbox])'));
/* 월간은 보는 화면이라 띄우지 않는다. 아래의 목표와 일정 칸에서 바로 적는다 (v20261227-I) */
const quickFab=()=>layoutPicker||wizard||mode==='month'?'':'<button type="button" class="dp-fab" data-sd="quick" aria-label="할 일이나 일정 추가"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>추가</button>';
const dayText=d=>(date(d).getMonth()+1)+'월 '+date(d).getDate()+'일';
/* 지금 보고 있는 날. 주간에서는 펼쳐 둔 요일이고, 펼친 요일이 없으면 이번 주는 오늘, 다른 주는 그 주의 첫날이다 */
function quickDay(){if(mode!=='week')return selected;const w=week(selected);return weekOpen?.week===w&&weekOpen.day||(w===week(todayStr())?todayStr():w);}
function quickFind(id,d){
 const own=draftFor(key('day',d)).value,task=array(own.tasks).find(t=>t.id===id);if(task)return {k:key('day',d),task,e:array(own.events).find(x=>x.title===task.title&&!x.routineId&&Number.isFinite(timeMins(x.time))),day:d};
 for(const k of [key('day',d),key('week',d),key('month',d)]){const e=array(draftFor(k).value.events).find(x=>x.id===id&&!x.routineId);if(e)return {k,e,day:e.day||d};}return null;
}
/* 한 날에 같은 이름이 둘 있으면 할 일과 일정이 잘못 이어지므로 두 번째부터 숫자를 붙인다 */
function quickName(v,title){const used=new Set([...array(v.tasks),...array(v.events)].map(x=>x.title));let t=title,n=2;while(used.has(t))t=title+' '+n++;return t;}
function quickDrop(old){planChange(old.k,v=>{if(old.e)v.events=array(v.events).filter(x=>x.id!==old.e.id);if(old.task)v.tasks=array(v.tasks).filter(x=>x.id!==old.task.id);});}
function quickPut(q,old){
 const here=key('day',q.day),stay=old?.task&&old.k===here;
 if(stay){if(old.e)planChange(here,v=>v.events=array(v.events).filter(x=>x.id!==old.e.id));}else if(old)quickDrop(old);
 const {day:_,...kept}=old?.e||{},e={...kept,id:kept.id||uid(),...(q.ring===undefined?{}:{ring:q.ring})},start=timeMins(q.time),timed=Number.isFinite(start);
 if(q.kind==='event'&&!timed){delete e.time;delete e.duration;delete e.ring;planChange(key('month',q.day),v=>v.events=[...array(v.events),{...e,title:q.title,day:q.day}]);return;}
 planChange(here,v=>{
  const rest=array(v.tasks).filter(t=>!stay||t.id!==old.task.id),title=quickName({tasks:rest,events:v.events},q.title);
  if(q.kind==='task'){const {mins:_,...was}=old?.task||{id:uid(),done:false},t={...was,title,...(q.len?{mins:q.len}:{})};v.tasks=stay?array(v.tasks).map(x=>x.id===t.id?t:x):[...rest,t];}
  if(timed)v.events=[...array(v.events),{...e,title,time:q.time,duration:Math.max(10,Math.min(1440-start,q.len))}];
 });
}
/* 저장한 일정의 알람을 맡기고, 언제 울리는지 한마디로 돌려준다. 공부 알람이 꺼진 기기에서는 따로 맞춘 것만 켠다 (v20261230-H) */
async function quickRing({at,name,asked}){
 try{await asked;}catch(_){return '. 알람은 켜지 못했어요';}
 if(!alarmState().on)alarmStore({...alarmState(),on:true,only:true,sent:''});
 while(alarmBusy)await new Promise(r=>setTimeout(r,50));if(currentSubject!==name)return '';
 alarmNote='';await alarmSync();if(alarmNote)return '. '+alarmNote;
 const x=array(alarmState().books?.[name]).filter(x=>x.start===at&&x.by>Date.now()).sort((a,b)=>(a.lead===undefined)-(b.lead===undefined))[0];if(!x)return '';
 const d=dstr(new Date(x.by));return '. 알람은 '+(d===todayStr()?'오늘':d===shift(todayStr(),1)?'내일':dayText(d))+' '+hm(x.by)+'에 울려요';
}
function quickSheet(day,id,typed=''){
 own();const old=id?quickFind(id,day):null,name=book;if(id&&!old)return;
 const q={kind:old&&!old.task?'event':'task',day:old?old.day:day,time:old?.e?.time||'',len:Number(old?.e?.duration)||taskMins(old?.task)};
 /* 이미 타이머로 공부한 할 일은 기록이 이름으로 이어져 있어서 이름은 그대로 둔다 */
 const fixed=!!old?.task&&Object.values(data.arkFocus||{}).some(r=>r?.day===old.day&&r.title===old.task.title);
 /* 알람 (v20261230-H): 손대지 않으면 공부 알람을 따르고, 켜거나 고르면 이 일정에만 따로 맞춘다. 허용 물음은 스위치를 누른 그 순간에 띄워야 폰이 받아 준다 */
 const al={on:alarmState().on&&rings(old?.e,alarmState()),lead:ringOwn(old?.e)?old.e.ring:Number(alarmState().lead)||0,set:false,asked:null,note:''};
 const ringAt=()=>date(q.day).setHours(0,timeMins(q.time),0,0),ringable=()=>!!q.time&&ringAt()>Date.now();
 let open=false;const lens=[30,60,90,120],chip=(a,t)=>'<button type="button" class="dp-btn" data-sd="'+a+'" aria-pressed="false">'+t+'</button>',pick=(type,label)=>'<label class="dp-btn pick" data-pick="'+type+'"><span></span><input type="'+type+'" aria-label="'+label+'"></label>';
 const d=sheet('<form class="dp-quick" novalidate><input class="nm" maxlength="120" enterkeyhint="done" autocomplete="off" aria-label="이름" placeholder="무엇을 하나요?" value="'+E((old?.task||old?.e)?.title||typed||'')+'"'+(fixed?' readonly':'')+'><p class="err" role="status"></p>'+
  (old?'':'<div class="set two" role="group" aria-label="종류">'+chip('q-task','할 일')+chip('q-event','약속 · 시험')+'</div>')+
  '<h3>언제</h3><div class="set three" role="group" aria-label="날짜">'+chip('q-today','오늘')+chip('q-next','내일')+pick('date','다른 날짜')+'</div>'+
  '<h3>몇 시</h3><div class="set two" role="group" aria-label="시각">'+chip('q-none','안 정할래요')+chip('q-time','시각 고르기')+'</div>'+wheelHtml()+
  '<div class="long"><h3>얼마나</h3>'+lenHtml+'<div class="set lens" role="group" aria-label="자주 쓰는 시간">'+lens.map(n=>chip('q-len-'+n,spanText(n).replace('시간 30분','시간 반'))).join('')+'</div></div>'+
  '<div class="ring"><h3>알람</h3><span></span><button type="button" class="al-sw" role="switch" aria-label="이 일정 알람" data-sd="q-ring"><i></i></button><p role="status"></p></div>'+
  dpBtn('q-put',old?'이대로 고치기':'일지에 넣기','check','main')+'<div class="more">'+(old?'<button type="button" class="dp-quiet" data-sd="q-drop">지우기</button>':'')+'<button type="button" class="dp-quiet" data-sd="close">닫기</button></div></form>',old?'고치기':'할 일이나 일정 넣기',a=>{
   if(a==='close')return true;if(a==='q-put')return put();if(a==='q-drop'){commit(()=>quickDrop(old),'지웠어요');return true;}
   if(a==='q-ring'){al.note='';if(!al.on){al.note=alarmWhy();if(!al.note){al.on=al.set=true;if(!alarmState().on){al.asked=pushSubscribe();al.asked.catch(e=>{al.on=false;al.note=alarmWhy()||e?.message||'알람을 켜지 못했어요.';if(d.isConnected)draw();});}}}else{al.on=false;al.set=true;}draw();return false;}
   if(a==='q-task'||a==='q-event')q.kind=a.slice(2);else if(a==='q-today')q.day=todayStr();else if(a==='q-next')q.day=shift(todayStr(),1);else if(a==='q-none'){q.time='';open=false;}else if(a==='q-time'){open=!open;if(open){if(!q.time)q.time=clock(wheelStart(q.day));if(q.len<10)q.len=60;q.len=Math.min(q.len,1440-timeMins(q.time));L.show(q.len);W.show();}}else if(a.startsWith('q-len-')){const n=Number(a.slice(6));q.len=q.len===n&&!q.time?0:n;L.show(q.len);}
   draw();return false;
  },'quick'),$=x=>d.querySelector(x),nm=$('.nm'),L=lenBox(d,q.len,n=>{q.len=n;draw();});
 /* 시계는 '시각 고르기'를 누르면 펴지고 다시 누르면 접힌다. 블록 길이가 곧 걸리는 시간이라 펴 있는 동안 '얼마나'는 접어 둔다 (v20261228-R) */
 const W=dayWheel(d,{get:()=>[timeMins(q.time),q.len],set:(a,n)=>{q.time=clock(a);q.len=n;L.show(n);draw();},day:true,pen:'var(--dp-yellow)'});
 const commit=(fn,say,ring)=>void planCommit(name,fn).then(async ok=>showToast(ok?say+(ring?await quickRing(ring):''):'저장하지 못했어요. 저장하기를 다시 눌러 주세요.'));
 function put(){const title=text(nm.value,120).trim();if(!title){$('.err').textContent='이름을 적어 주세요.';nm.focus();return false;}
  if(q.time&&q.len<10){$('.err').textContent='걸리는 시간을 10분 이상 적어 주세요.';d.scrollTo(0,0);return false;}
  if(!old&&q.kind==='task'&&holdPlan(q.day,()=>{if(put())d.close();}))return false;
  const ring=al.set?al.on?al.lead:false:undefined;commit(()=>quickPut({...q,title,ring},old),old?'고쳤어요':(q.day===todayStr()?'오늘':dayText(q.day))+(q.time?' '+q.time:'')+'에 넣었어요',al.on&&ringable()?{at:ringAt(),name,asked:al.asked}:null);return true;}
 function draw(){
  const t=todayStr(),other=q.day!==t&&q.day!==shift(t,1),on=(e,y)=>{e.classList.toggle('on',y);if(e.matches('button'))e.setAttribute('aria-pressed',String(y));};
  for(const b of d.querySelectorAll('button[data-sd^="q-"]:not([data-sd=q-put],[data-sd=q-drop])')){const a=b.dataset.sd;on(b,a==='q-'+q.kind||(a==='q-today'&&q.day===t)||(a==='q-next'&&q.day===shift(t,1))||(a==='q-none'&&!q.time&&!open)||(a==='q-time'&&(!!q.time||open))||a==='q-len-'+q.len);}
  const l=$('[data-pick=date]');on(l,other);l.firstChild.textContent=other?dayText(q.day):'다른 날';l.lastChild.value=q.day;
  const t24=$('[data-sd=q-time]');t24.textContent=q.time||'시각 고르기';t24.setAttribute('aria-expanded',String(open));$('.dp-wheel').hidden=!open;
  $('.long').hidden=open||(q.kind==='event'&&!q.time);
  const r=$('.ring');r.hidden=!ringable();r.querySelector('button').setAttribute('aria-checked',String(!!al.on));r.querySelector('p').textContent=al.note;
  if(!!r.querySelector('select')!==!!al.on)r.querySelector('span').innerHTML=al.on?alarmSelect(al.lead,'data-q-lead',ringLeads):'';
 }
 d.addEventListener('click',e=>{const i=e.target.closest('.pick input');if(i)try{i.showPicker();}catch(_){}});
 d.addEventListener('change',e=>{const i=e.target;if(i.dataset.qLead!==undefined){al.lead=Number(i.value)||0;al.set=true;return;}if(i.type==='date'&&/^\d{4}-\d{2}-\d{2}$/.test(i.value))q.day=i.value;else return;draw();});
 d.addEventListener('input',()=>{$('.err').textContent='';});
 /* 글 칸이 여럿이라 엔터가 저절로 넣기가 되지 않는다. 이름에서는 넣고, 시간에서는 자판만 내린다 */
 $('form').addEventListener('submit',e=>e.preventDefault());d.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing||!e.target.matches('.nm,.dp-len input'))return;e.preventDefault();if(!e.target.matches('.nm'))e.target.blur();else if(put())d.close();});
 draw();if(old)d.focus();else nm.focus();
}
/* 다음 날: 루틴은 이미 들어가 있고, 지난번 시간대로 할지만 묻는다 */
const planAsk=x=>'<section class="dp-ask again"><strong>'+x.last+'<br>이 시간에 할까요?</strong><p>'+(routineList().some(r=>!r.sleep)?'루틴은 미리 넣어 뒀어요.':'한 번만 누르면 채워져요.')+'</p>'+planGrid(x.s,x.bands)+'<div>'+dpBtn('plan-same','네, '+x.last+' 채워 주세요','check','main')+dpBtn('plan-paint','블록 다시 놓을래요','pen')+btn('planner-write','직접 적을게요','dp-quiet')+'</div></section>';
/* 미룬 계획 묻기 (v20261224-T): 계획한 시각보다 늦게 들어오면, 지금 할지 언제로 미룰지 한 번 묻는다. */
const LATE_KEY='noah-note-late',LATE_ASK=10;let lateFor=null;
const lateSkip=()=>{try{const x=JSON.parse(localStorage.getItem(LATE_KEY)||'null');return x?.day===todayStr()&&Array.isArray(x.ids)?x.ids:[];}catch(_){return [];}};
const lateId=t=>currentSubject+'|'+t.id+'|'+t.start;
/* 시간판에서 지난 시간에 일부러 놓은 블록은 '지금 할까요?'라고 되묻지 않는다 (v20261228-T) */
const lateHush=()=>{const l=lateTasks().map(lateId);if(l.length)try{localStorage.setItem(LATE_KEY,JSON.stringify({day:todayStr(),ids:[...lateSkip(),...l].slice(-60)}));}catch(_){}};
function lateTasks(now=nowMins(),skip=lateSkip()){return plannerTasks(record('day',todayStr()),todayStr()).filter(t=>!t.done&&Number.isFinite(t.start)&&t.start+LATE_ASK<=now&&!skip.includes(lateId(t))&&!begun(t)).sort((a,b)=>a.start-b.start);}
/* 공책을 펴거나 앱으로 돌아왔을 때 한 번만 본다. 문제를 풀거나 다른 창을 쓰는 중이면 끝날 때까지 기다린다. */
function lateCheck(){
 if(document.hidden||!dataReady||!currentSubject||lateFor===data||document.getElementById('app-shell')?.style.display==='none')return;
 const seen=id=>!!document.getElementById(id)?.getClientRects().length;
 if(saving||landing||timing||syncUiBusy()||document.querySelector('dialog[open],#tut,#confirm-modal.show,.na-open-animation')||(document.getElementById('panel-review')?.classList.contains('active')&&!seen('rv-home'))||document.activeElement?.matches('input,textarea,select'))return;
 lateFor=data;if(globalThis.Ark?.timer?.get())return;own();const list=lateTasks();if(!list.length)return;
 try{localStorage.setItem(LATE_KEY,JSON.stringify({day:todayStr(),ids:[...lateSkip(),lateId(list[0])].slice(-60)}));}catch(_){}
 lateSheet(list[0],list.length-1);
}
const upTo5=n=>Math.ceil(n/5)*5;
/* 늦은 계획: 타이머와 같은 탁상시계를 쓴다. 여기서는 진짜 시각을 가리키는 12시간 시계라서,
   바늘을 뒤로 돌린 만큼 미뤄진다. 왼쪽 귀는 내일, 오른쪽 귀는 지금 또는 돌려 둔 시각이다. */
function lateSheet(t,more){
 const len=t.end-t.start,now=upTo5(nowMins()),last=1440-len-(1440-len)%5,can=last>=now+10,ago=nowMins()-t.start;let at=now,raw=now,prev=0,held=false;
 const d=sheet('<section class="dp-late" data-s="set" style="--pen:'+t.pen+'">'+dpBtn('keep','','back','tm-back','aria-label="그대로 두고 닫기"')+dpSign(clock(t.start)+'에 하려던 것',goalText(t.title))+tmFace(m=>m/5||12,'언제 할지')+'<div class="tm-read">'+dpBtn('sooner','−10','later','tm-step','aria-label="10분 당기기"')+'<div><span>언제 할까요?</span><b></b></div>'+dpBtn('later','+10','later','tm-step','aria-label="10분 미루기"')+'</div><p class="tm-sub"></p><p class="tm-note" role="status"></p><button type="button" class="dp-quiet" data-sd="keep">그대로 둘게요</button></section>','시간이 지난 계획',k=>{
  if(k==='sooner'||k==='later'){turn(at+(k==='later'?10:-10));return false;}
  return k==='keep';
 },'late');
 const $=q=>d.querySelector(q),dial=$('.tm-dial'),face=$('.tm-dial .face'),later=()=>at>now;
 const turn=m=>{at=can?Math.max(now,Math.min(last,m)):now;if(!held)raw=at;draw();};
 const draw=()=>{
  const p=held?Math.max(now,Math.min(last,raw)):at,clash=later()&&plannerTasks(record('day',todayStr()),todayStr()).some(x=>x.id!==t.id&&!x.done&&Number.isFinite(x.start)&&x.start>=t.start&&x.start<at+len&&x.end>at);
  $('.tm-hand').setAttribute('transform','rotate('+(p/2%360)+' 180 235)');const w=$('.tm-plan');w.setAttribute('d',tmWedge((p-now)/12));w.setAttribute('transform','rotate('+(now/2%360)+' 180 235)');
  $('.tm-read b').textContent=later()?clock(at):'지금';$('.tm-sub').textContent=later()?spanText(at-now)+' 뒤에 시작해요':'정한 시각에서 '+spanText(ago)+' 지났어요';
  $('.tm-note').textContent=clash?'겹치는 다음 계획은 뒤로 밀어 둘게요.':!later()&&can?'시계를 돌리면 오늘 안에서 미룰 수 있어요.':more?'시간이 지난 계획이 '+more+'개 더 있어요.':'';
  [['next','내일 하기'],later()?['check',clock(at)+'에 하기']:['play','지금 하기']].forEach(([i,l],k)=>{const g=$('.e'+k);g.querySelector('.ic').setAttribute('d',tmIcons[i]);g.querySelector('text').textContent=l;g.setAttribute('aria-label',l);});
  dial.setAttribute('aria-valuemin',now);dial.setAttribute('aria-valuemax',Math.max(now,last));dial.setAttribute('aria-valuenow',at);dial.setAttribute('aria-valuetext',later()?clock(at):'지금');
  $('[data-sd=sooner]').disabled=!later();$('[data-sd=later]').disabled=!can||at>=last;
 };
 presses(d,g=>{if(g.dataset.ear===undefined)return;d.close();if(g.dataset.ear==='0')postpone(t,null);else if(later())postpone(t,at);else window.Ark?.focus(taskOf(t.id));});
 const where=dialAt(face),drop=()=>{if(held){held=false;raw=at;draw();}};
 dial.addEventListener('pointerdown',e=>{if(!can)return;held=true;dial.setPointerCapture(e.pointerId);prev=where(e);const k=(prev-at/12%60+60)%60;if(k>2.5&&k<57.5&&now<=at+k*12&&at+k*12<=last){raw=at+k*12;turn(Math.round(raw/10)*10);}else raw=at;draw();});
 dial.addEventListener('pointermove',e=>{if(!held)return;const a=where(e);let k=a-prev;if(k>30)k-=60;if(k<-30)k+=60;prev=a;raw=Math.max(now-20,Math.min(last+20,raw+k*12));turn(Math.round(raw/10)*10);});
 dial.addEventListener('pointerup',drop);dial.addEventListener('pointercancel',drop);
 dial.addEventListener('keydown',e=>{const n={ArrowRight:10,ArrowUp:10,ArrowLeft:-10,ArrowDown:-10,PageUp:60,PageDown:-60}[e.key];if(n){e.preventDefault();turn(at+n);}});
 draw();signFit(d);
}
/* 계획 옮기기. 뒤에 겹치게 된 할 일은 같은 순서로 조금씩 밀고, 자정을 넘기면 그대로 둔다. at 이 없으면 내일 같은 시각. */
function moveTask(t,at){
 const today=todayStr(),k=key('day',today),v=draftFor(k).value,put=(x,m)=>{const e=effectiveEvents(today,v).find(y=>y.title===x.title&&timeMins(y.time)===x.start);if(e)planChange(k,w=>w.events=[...array(w.events).filter(y=>y.id!==e.id),{...e,time:clock(m)}]);};
 if(at===null){
  const e=effectiveEvents(today,v).find(y=>y.title===t.title&&timeMins(y.time)===t.start);
  planChange(k,w=>{w.tasks=array(w.tasks).filter(x=>x.id!==t.id);if(e)w.events=[...array(w.events).filter(y=>y.id!==e.id),...(e.routineId?[{...e,routineSkip:true}]:[])];});
  planChange(key('day',shift(today,1)),w=>{pushTask(w,t.title,t.study);if(!effectiveEvents(shift(today,1),w).some(y=>y.title===t.title))w.events=[...array(w.events),{id:uid(),title:t.title,time:clock(t.start),duration:t.end-t.start,...(e&&'ring' in e?{ring:e.ring}:{})}];});
  return [];
 }
 const rest=plannerTasks(v,today).filter(x=>x.id!==t.id&&!x.done&&Number.isFinite(x.start)&&x.start>=t.start&&x.start+LATE_ASK>nowMins()).sort((a,b)=>a.start-b.start),moved=[];
 let end=at+t.end-t.start;put(t,at);
 for(const x of rest){const len=x.end-x.start;if(x.end<=at)continue;if(x.start>=end)break;const m=upTo5(end+5);if(m+len>1440)break;put(x,m);moved.push({title:x.title,at:m});end=m+len;}
 return moved;
}
function postpone(t,at){
 own();const moved=moveTask(t,at);render();void save();
 showToast(at===null?'내일 할 일로 옮겼어요.':clock(at)+'에 하기로 옮겼어요.'+(moved.length?' 겹치는 '+moved.length+'개도 뒤로 밀었어요.':''));
}
/* ── 탁상시계 타이머 (v20261224-T) ──
   일지 한 쪽에 걸린 시계다. 다이얼을 돌려 목표 시간을 정하고(한 바퀴 1시간), 양쪽 귀로 시작하고 끝낸다.
   시간은 ark.js 의 Ark.timer 가 재고, 여기서는 그리기만 한다. */
const taskOf=id=>{const t=array(record('day',todayStr()).tasks).find(x=>x.id===id);return t?{id:t.id,title:String(t.title??''),day:todayStr()}:null;};
const TM={goal:25,pos:25,task:null,ring:false,rung:null,tick:0,busy:false};
function openTimer(task){
 own();const run=window.Ark.timer.get(),day=todayStr();
 if(!run){
  const list=plannerTasks(record('day',day),day).filter(t=>!t.done),n=nowMins(),timed=list.filter(t=>Number.isFinite(t.start)).sort((a,b)=>a.start-b.start);
  const t=list.find(x=>x.id===task?.id)||timed.find(x=>x.start<=n&&n<x.end)||timed.find(x=>x.start>n)||list[0];
  TM.task=t?{id:t.id,title:t.title,day}:null;
  TM.goal=TM.pos=Math.max(5,Math.min(window.Ark.timer.max,Math.round((t&&Number.isFinite(t.start)?t.end-t.start:taskMins(t)||25)/5)*5));
 }
 lateFor=data;timing=true;mode='day';selected=day;wizard=null;layoutPicker=decorate=false;
 document.querySelector('#na-tabs [data-na-tab=journal]')?.click();if(!host?.isConnected)renderJournal();
 window.scrollTo(0,0);
}
function timerLeave(){timing=false;bell(false);clearInterval(TM.tick);render();window.scrollTo(0,0);}
const tmIcons={next:'M4.5 12h14M13 6.500l5.500 5.500-5.500 5.500',play:'M7 4.5v15l12-7.5z',pause:'M8 5v14M16 5v14',check:'m4.5 12.5 5 5 10-11',cam:'M4 8h3.5l1.7-2.5h5.6L16.500 8H20v11H4zM12 16.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600z'};
const tmAt=(m,r)=>{const a=m*6*Math.PI/180;return (180+r*Math.sin(a)).toFixed(2)+' '+(235-r*Math.cos(a)).toFixed(2);};
const tmWedge=(m,r=113)=>m<=0?'':m>=60?'M'+tmAt(0,r)+'A'+r+' '+r+' 0 1 1 '+tmAt(30,r)+'A'+r+' '+r+' 0 1 1 '+tmAt(0,r)+'Z':'M180 235L'+tmAt(0,r)+'A'+r+' '+r+' 0 '+(m>30?1:0)+' 1 '+tmAt(m,r)+'Z';
const tmFace=(num,label)=>'<svg class="tm-clock" viewBox="0 14 360 384" role="group" aria-label="종 두 개 달린 탁상시계"><g class="tm-wave l"><path d="M36 74Q22 90 21 110M324 74Q338 90 339 110"/><path d="M20 62Q4 84 3 112M340 62Q356 84 357 112"/></g><g class="tm-all"><g class="tm-body">'+
 [-40,40].map(a=>'<g transform="rotate('+a+' 180 235)"><path class="l" d="M173 360L176 384M187 360L184 384"/><circle class="l gold" cx="180" cy="387" r="9"/></g>').join('')+
 '<text class="tm-mid-text" x="180" y="0"></text><g class="tm-ham"><path class="l" d="M180 110V70"/><rect class="gold" x="169" y="59" width="30" height="16" rx="5"/><rect class="l" x="165" y="56" width="30" height="16" rx="5"/><g class="tm-mid press" role="button" tabindex="0"><circle cx="180" cy="66" r="38" fill="transparent"/><g class="mv"><circle class="gold" cx="183" cy="75" r="22"/><circle class="l" cx="180" cy="72" r="22"/><path class="l ic" d="M8.500 6v12l9-6z" transform="translate(168 60)"/></g></g></g>'+
 [-35,35].map((a,k)=>'<g class="tm-ear e'+k+' press" role="button" tabindex="0" data-ear="'+k+'"><g transform="rotate('+a+' 180 235)"><path d="M118 100V14H242V100Z" fill="transparent"/><g class="mv"><path class="bell" d="M137 97A47 47 0 0 1 231 97Q184 104 137 97Z"/><path class="l" d="M133 94A47 47 0 0 1 227 94Q180 101 133 94Z"/><g transform="rotate('+-a+' 180 77)"><path class="l ic" transform="translate(167 64) scale(1.080)"/></g></g></g><text x="'+(k?358:2)+'" y="36"></text></g>').join('')+
 '<circle class="gold" cx="184" cy="239" r="129"/><circle class="l" cx="180" cy="235" r="129"/><g class="tm-dial" role="slider" tabindex="0" aria-label="'+label+'"><circle cx="180" cy="235" r="146" fill="transparent"/><circle class="face" cx="180" cy="235" r="113"/><path class="tm-plan"/><path class="tm-real"/><circle class="l" cx="180" cy="235" r="113"/>'+
 Array.from({length:60},(_,m)=>{const [x,y]=tmAt(m,81).split(' ');return m%5?'<path class="l thin" d="M'+tmAt(m,107)+'L'+tmAt(m,104)+'"/>':'<path class="l" d="M'+tmAt(m,107)+'L'+tmAt(m,98)+'"/><text x="'+x+'" y="'+y+'">'+num(m)+'</text>';}).join('')+
 '<path class="l tm-edge"/><g class="tm-hand"><path class="l" d="M180 253V174" style="stroke-width:5"/><circle class="dot" cx="180" cy="235" r="8"/><circle class="l tm-grip" cx="180" cy="114" r="18"/><path class="l thin" d="M175 109v10M180 109v10M185 109v10"/></g></g>'+
 '<g class="tm-hub press" role="button" tabindex="0"><circle cx="180" cy="235" r="44" fill="transparent"/><g class="mv"><circle class="l face" cx="180" cy="235" r="27"/><path class="l ic" transform="translate(165 220) scale(1.250)"/></g></g></g></g></svg>';
const tmState=()=>{const t=window.Ark.timer.get();return !t?'set':window.Ark.timer.left()<=0?'done':t.running?'run':'pause';};
function timerView(){
 plannerFonts();legacy.hidden=true;legacy.style.display='none';
 const run=window.Ark.timer.get(),task=run?run.task:TM.task,title=task?goalText(task.title):currentSubject+' 공부';
 host.innerHTML='<article id="dp-timer" class="sd-paper timer" style="--pen:'+penOf(task?.title||currentSubject)+'">'+dpBtn('tm-back','','back','tm-back','aria-label="일지로 돌아가기"')+'<button type="button" class="dp-btn tm-rain" data-sd="tm-rain" aria-haspopup="dialog"></button>'+dpSign('오늘의 목표',title)+tmFace(m=>m,'목표 시간')+'<div class="tm-hours" aria-hidden="true" hidden></div><div class="tm-read">'+dpBtn('tm-less','−5','later','tm-step','aria-label="5분 줄이기"')+'<figure hidden></figure><div><span></span><b></b></div>'+dpBtn('tm-more','+5','later','tm-step','aria-label="5분 늘리기"')+'</div><p class="tm-sub"></p><p class="tm-note" role="status"></p>'+(shareTask(task?.id)?.study&&(!run||run.task?.day===todayStr())?dpBtn('tm-study','열기','pen','main tm-study','hidden'):'')+'<button type="button" class="dp-quiet" data-sd="tm-drop">기록 없이 끝내기</button><button type="button" class="dp-quiet" data-sd="tm-hush" hidden></button><input type="file" accept="image/*" capture="environment" hidden></article>';
 const M=host.querySelector('#dp-timer'),cam=M.querySelector('input[type=file]');timerBind(M,cam);timerFit();timerDraw(true);
 clearInterval(TM.tick);TM.tick=setInterval(()=>{if(!timing||!M.isConnected)clearInterval(TM.tick);else timerDraw();},250);
}
/* 목표 글씨: 팻말에 꽉 차게, 길면 줄이고 그래도 길면 두 줄로 */
const timerFit=()=>signFit(host?.querySelector('#dp-timer'));
function signFit(box){const h=box?.querySelector('.dp-sign strong');if(!h)return;h.style.whiteSpace='nowrap';for(let z=innerHeight<=640||innerWidth<360?50:innerWidth>=700?72:64;z>=34;z-=2){h.style.setProperty('font-size',z+'px','important');if(h.scrollWidth<=h.clientWidth)return;}h.style.whiteSpace='normal';}
function timerDraw(all=false){
 const M=host?.querySelector('#dp-timer');if(!M||TM.busy)return;
 const $=q=>M.querySelector(q),A=window.Ark.timer,run=A.get(),s=tmState(),open=!!run?.open,goal=run?Math.round((run.open||run.duration)/60000):TM.goal,done=run?(run.duration-A.left())/60000:0,set=s==='set';
 const span=set?TM.pos:open?Math.max(goal,done):goal,lap=set?Math.max(0,Math.ceil(TM.pos/60)-1):open?Math.floor(done/60):Math.min(Math.floor(done/60),Math.ceil(goal/60)-1),face=Math.max(0,Math.min(60,(open?goal:span)-lap*60)),real=done-lap*60;
 $('.tm-plan').setAttribute('d',tmWedge(face));$('.tm-real').setAttribute('d',tmWedge(real));$('.tm-edge').setAttribute('d',done>0?'M180 235L'+tmAt(real,60):'');$('.tm-hand').setAttribute('transform','rotate('+(open?real:face)*6+' 180 235)');
 M.dataset.deg=Math.min(360,real*6);
 const snd=$('.tm-rain'),sk=rainOn();if(snd.dataset.kind!==sk){snd.dataset.kind=sk;snd.innerHTML=planIcon(rainKinds[sk]?.[1]||rainOff,22)+rainName();snd.setAttribute('aria-label','공부 소리: '+(sk?rainName():'없음'));}snd.classList.toggle('on',!!sk&&(s!=='run'||!!rain&&!rain.paused));
 const n=Math.ceil(span/60),hours=$('.tm-hours');hours.hidden=span<=60;hours.innerHTML=span<=60?'':Array.from({length:n},(_,k)=>{const w=Math.min(60,span-k*60);return '<i style="width:'+(w/60*100/Math.max(4,n)).toFixed(2)+'%"><b style="width:'+(Math.max(0,Math.min(1,(done-k*60)/w))*100).toFixed(1)+'%"></b></i>';}).join('');
 const whole=Math.floor(done),big=$('.tm-read b'),value=set?spanText(goal):s==='done'?spanText(open?whole:goal):A.text(open?run.duration-A.left():A.left()).replace(/^0(\d)/,'$1');
 if(big.textContent!==value)big.textContent=value;big.classList.toggle('long',value.length>5);
 $('.tm-read span').textContent=set?'목표 시간':s==='done'||open?'공부한 시간':'남은 시간';
 $('.tm-sub').textContent=set?'지금 시작하면 '+hm(Date.now()+goal*60000)+'에 끝나요':s==='done'?'따르릉, 목표를 채웠어요':s==='pause'?(whole?spanText(whole)+' 공부하고 ':'')+'쉬는 중':open?'목표 '+spanText(goal)+' 채우고 이어서 하는 중':'목표 '+spanText(goal)+' 중 '+(whole?spanText(whole)+'째':'막 시작했어요');
 const dial=$('.tm-dial');dial.setAttribute('aria-valuenow',goal);dial.setAttribute('aria-valuetext',spanText(goal));
 if(M.dataset.s===s&&!all)return;
 M.dataset.s=s;dial.setAttribute('aria-disabled',String(!set));dial.setAttribute('tabindex',set?'0':'-1');
 const st=$('.tm-study'),sx=st&&shareTask((run?run.task:TM.task)?.id),sn=sx?shareDone(sx):0,sall=array(sx?.study?.ids).length||sx?.study?.n;if(st){st.hidden=set||sn>=sall;st.lastChild.textContent=sn?shareNames[sx.study.kind]+(['quiz','weak'].includes(sx.study.kind)?' 이어서 풀기 ':' 이어서 보기 ')+sn+'/'+sall:shareTitle(sx.study.kind,sall)+' 열기';}
 const note=st&&set?{set:'시작하면 '+shareTitle(sx.study.kind,sall)+(sx.study.kind==='note'?'이':'가')+' 바로 열려요.'}[s]:st&&sn>=sall?shareTitle(sx.study.kind,sall)+(sx.study.kind==='note'?'을':'를')+' 다 했어요. 귀를 누르면 끝나요.':{set:'오른쪽 귀를 누르면 사진을 찍고 시작해요.',run:'가운데를 누르면 잠깐 멈춰요. 화면을 꺼도 시간은 가요.',pause:'가운데를 누르면 이어서 해요.',done:!open?'가운데 종을 누르면 끝낼 때까지 이어서 재요.':'시계를 누르면 종이 멈춰요.'}[s];$('.tm-note').textContent=note;
 (set?[['play','그냥 시작'],['cam','사진찍고 시작']]:[['check','그냥 끝내기'],['cam','사진찍고 끝내기']]).forEach(([i,t],k)=>{const g=$('.e'+k);g.querySelector('.ic').setAttribute('d',tmIcons[i]);g.querySelector('text').textContent=t;g.setAttribute('aria-label',t);});
 const hub=$('.tm-hub'),on=s==='run'||s==='pause';hub.style.display=on?'':'none';hub.querySelector('.ic').setAttribute('d',tmIcons[s==='run'?'pause':'play']);hub.setAttribute('aria-label',s==='run'?'잠깐 멈추기':'이어서 하기');
 const more=s==='done'&&!open;M.classList.toggle('can-more',more);$('.tm-clock').setAttribute('viewBox',more?'0 -20 360 418':'0 14 360 384');$('.tm-mid-text').textContent='이어서 하기';$('.tm-mid').setAttribute('aria-label','이어서 하기');
 $('[data-sd=tm-drop]').hidden=set;const hb=$('[data-sd=tm-hush]');hb.hidden=!set;hb.textContent=hushOn()?'방해금지도 같이 켜져요':'방해금지도 같이 켜기';const shot=run?.shots?.find(x=>x.k==='start'),fig=$('.tm-read figure');fig.hidden=!shot;fig.innerHTML=shot?'<img alt="시작 인증샷" data-shot="'+E(shot.id)+'"><figcaption>'+hm(shot.at)+' 시작</figcaption>':'';if(shot)hydrateShots(fig);
 // 시간이 다 된 지 10분 안에 보고 있으면 종을 울린다. 한 번 끈 종은 다시 울리지 않는다.
 if(s==='done'&&TM.rung!==run.id&&(!run.running||Date.now()-run.startedAt-(run.duration-run.elapsed)<600000)){TM.rung=run.id;bell(true);}else if(s!=='done')bell(false);
}
let bellTimer=0;
function bell(on){const M=host?.querySelector('#dp-timer');TM.ring=!!on;M?.classList.toggle('ring',!!on);clearInterval(bellTimer);if(!on)window.NoahSfx?.stop('bell',.3);let n=0;const buzz=p=>{try{navigator.vibrate?.(p);}catch(_){}};if(!on)return;const b=()=>{if(!M?.isConnected||!timing){clearInterval(bellTimer);return;}buzz([90,50,90,50,90,50,90]);if(n%2===0&&n<18)window.NoahSfx?.play('bell');n++;};b();bellTimer=setInterval(b,1700);setTimeout(()=>{if(TM.ring)bell(false);},60000);}
const tick=n=>{try{navigator.vibrate?.(n);}catch(_){}};
/* 시계의 귀와 종: 눌리는 느낌을 주고, 키보드로도 눌린다 */
function presses(box,act){
 for(const g of box.querySelectorAll('.press')){let since=0;
  const down=()=>{since=performance.now();g.classList.add('down');tick(12);},up=()=>setTimeout(()=>g.classList.remove('down'),Math.max(0,110-(performance.now()-since)));
  g.addEventListener('pointerdown',down);for(const n of ['pointerup','pointerleave','pointercancel'])g.addEventListener(n,up);g.addEventListener('click',e=>{e.stopPropagation();act(g);});
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();down();up();act(g);}});
 }
}
/* 손가락이 문자판의 어디에 있는지, 한 바퀴를 60으로 */
const dialAt=face=>e=>{const r=face.getBoundingClientRect();return ((Math.atan2(e.clientX-r.left-r.width/2,r.top+r.height/2-e.clientY)*180/Math.PI+360)%360)/6;};
function timerBind(M,cam){
 let want='start',strike=0;
 presses(M,g=>{if(TM.busy)return;
   if(g.classList.contains('tm-mid')){if(!window.Ark.timer.more())return;TM.rung=null;bell(false);rainSync();timerDraw(true);void alarmSync();return;}
   if(g.dataset.ear===undefined){const A=window.Ark.timer;tmState()==='run'?A.pause():A.resume();rainSync();timerDraw();void alarmSync();return;}
   M.classList.remove('d0','d1');void M.offsetWidth;M.classList.add('d'+g.dataset.ear);clearTimeout(strike);strike=setTimeout(()=>M.classList.remove('d0','d1'),520);bell(false);
   const set=tmState()==='set',photo=g.dataset.ear==='1';
   if(!set&&tooShort())return;
   if(photo){if(set)rainReady();want=set?'start':'end';cam.value='';cam.click();}else if(set)timerBegin();else void timerEndNow(null);
 });
 M.querySelector('.tm-clock').addEventListener('click',()=>{if(TM.ring)bell(false);});
 cam.addEventListener('change',()=>{const f=cam.files?.[0];if(!f||TM.busy)return;if(want==='start')timerBegin(f);else void timerEndNow(f);});
 /* 다이얼: 움직인 만큼만 더해서 바퀴를 넘겨도 튀지 않는다 */
 const dial=M.querySelector('.tm-dial'),face=M.querySelector('.tm-dial .face'),max=window.Ark.timer.max;let prev=0,raw=0,held=false;
 const at=dialAt(face);dial.setAttribute('aria-valuemin',5);dial.setAttribute('aria-valuemax',max);
 const to=m=>{const g=Math.max(5,Math.min(max,Math.round(m/5)*5));if(g!==TM.goal){TM.goal=g;tick(6);}};
 M.step=n=>{if(tmState()!=='set')return;to(TM.goal+n);TM.pos=TM.goal;timerDraw();};
 dial.addEventListener('pointerdown',e=>{if(tmState()!=='set')return;held=true;dial.setPointerCapture(e.pointerId);prev=at(e);const b=Math.max(0,Math.ceil(TM.pos/60)-1)*60,d=Math.abs(prev-(TM.pos-b));if(Math.min(d,60-d)>5){TM.pos=Math.max(5,b+prev);to(TM.pos);}raw=TM.pos;timerDraw();});
 dial.addEventListener('pointermove',e=>{if(!held)return;const a=at(e);let d=a-prev;if(d>30)d-=60;if(d<-30)d+=60;prev=a;raw=Math.max(0,Math.min(max+5,raw+d));TM.pos=Math.max(5,Math.min(max,raw));to(TM.pos);timerDraw();});
 const drop=()=>{if(held){held=false;TM.pos=TM.goal;timerDraw();}};dial.addEventListener('pointerup',drop);dial.addEventListener('pointercancel',drop);
 dial.addEventListener('keydown',e=>{const n={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5,PageUp:30,PageDown:-30}[e.key];if(n){e.preventDefault();M.step(n);}});
}
function timerClick(a){
 if(TM.busy)return;
 if(a==='tm-back')timerLeave();
 else if(a==='tm-less'||a==='tm-more')host.querySelector('#dp-timer').step(a==='tm-more'?5:-5);
 else if(a==='tm-study')shareOpen(window.Ark.timer.get()?.task?.id);
 else if(a==='tm-hush')hushSheet();
 else if(a==='tm-rain')rainSheet();
 else if(a==='tm-drop')showConfirmModal('지금까지 잰 시간을 기록하지 않고 끝낼까요?',()=>{window.Ark.timer.discard();rainSync();void alarmSync();if(timing)render();hush('off');},null,'기록 없이 끝내기','계속 할게요');
}
/* 1분이 안 되면 적을 시간이 없다. 카메라를 켜기 전에 먼저 묻는다. */
function tooShort(){const A=window.Ark.timer,t=A.get();if(!t||(t.duration-A.left())>=60000)return false;showConfirmModal('아직 1분이 안 돼서 적을 시간이 없어요. 기록 없이 끝낼까요?',()=>{A.discard();rainSync();void alarmSync();if(timing)render();hush('off');},null,'끝내기','계속 할게요');return true;}
async function timerPhoto(file,k){
 const at=Date.now();try{const x=await neCompressImage(file,1200),id=crypto.randomUUID();if(!x.blob||!await AttDB.put(id,x.blob))throw Error('photo');return {id,ar:+x.ar.toFixed(4),at,k};}
 catch(_){showToast('사진을 저장하지 못했어요. 시간은 그대로 기록돼요.');return null;}
}
/* 아이폰 방해금지 (v20261224-V). 웹앱은 방해금지를 직접 켤 수 없어서, 사용자가 한 번 만들어 둔 단축어 두 개를 이름으로 불러 준다.
   켜 둔 기기에서만 타이머를 시작하고 끝낼 때 단축어 앱이 잠깐 열린다. */
const HUSH_KEY='noah-note-hush',hushNames={on:'노아노트 집중 켜기',off:'노아노트 집중 끄기'};
/* iOS 27 단축어 앱은 새 단축어를 열면 할 일을 글로 적게 하고 이름은 스스로 붙인다. 그 칸에 이름을 넣으면 '노아노트'라는 집중 모드를 찾다가 실패하므로,
   만들 때는 할 일 문장을, 만든 뒤에는 이름을 따로 복사해 준다 (v20261225-N) */
const hushAsk={on:'방해금지 모드 켜기',off:'방해금지 모드 끄기'};
const hushCan=()=>/iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Mac/i.test(navigator.platform||'')&&navigator.maxTouchPoints>1);
const hushOn=()=>{try{return hushCan()&&localStorage.getItem(HUSH_KEY)==='1';}catch(_){return false;}};
const openLink=url=>{const a=document.createElement('a');a.href=url;document.body.append(a);a.click();a.remove();};
const hushRun=k=>openLink('shortcuts://run-shortcut?name='+encodeURIComponent(hushNames[k]));
/* 사진을 찍은 뒤나 일지로 넘어간 뒤에는 손가락이 막 누른 것이 아니라서 아이폰이 단축어를 열지 않을 수 있다.
   잠깐 기다려도 화면이 그대로면 누를 버튼을 띄운다. */
let hushWait=0;
function hush(k){
 if(!hushOn())return;clearTimeout(hushWait);document.getElementById('dp-hush-go')?.remove();let left=false;const gone=()=>{if(document.hidden)left=true;};document.addEventListener('visibilitychange',gone);hushRun(k);
 hushWait=setTimeout(()=>{document.removeEventListener('visibilitychange',gone);if(left||document.hidden)return;
  const b=document.createElement('button');b.type='button';b.id='dp-hush-go';b.className='dp-fly';b.textContent='방해금지 '+(k==='on'?'켜기':'끄기');b.onclick=()=>{b.remove();hushRun(k);};(document.querySelector('dialog[open]')||document.body).append(b);hushWait=setTimeout(()=>b.remove(),15000);},1500);
}
/* 갤럭시는 '모드 및 루틴'이 앱을 여닫는 것에 맞춰 방해 금지를 켜고 끈다. 웹에서 부를 수는 없어서 만드는 법만 알려 준다. */
const hushRow=(n,t,d,b='')=>'<li><b>'+n+'</b><div><strong>'+t+'</strong><span>'+d+'</span>'+b+'</div></li>',hushTip=(...a)=>'<ul class="tip">'+a.map(x=>'<li>'+x+'</li>').join('')+'</ul>';
/* 안내 머리: 타이머의 팻말과 겹쳐 보이지 않게, 끈 없이 '쉿' 하는 폰을 그린다. 공부하는 동안 조용해지는 것은 시계가 아니라 폰이다 (v20261224-Y) */
const hushHead=(when,sub)=>'<header><svg viewBox="0 0 170 104" aria-hidden="true"><g transform="rotate(-5 85 54)"><rect class="gold" x="62" y="10" width="54" height="90" rx="11"/><rect class="l face" x="58" y="6" width="54" height="90" rx="11"/><path class="l thin" d="M79 14h12"/><circle class="gold" cx="69" cy="57" r="5.500"/><circle class="gold" cx="101" cy="57" r="5.500"/><circle class="dot" cx="74" cy="46" r="3.600"/><circle class="dot" cx="96" cy="46" r="3.600"/><path class="l" d="M81 55l8 8M89 55l-8 8"/><path class="l thin" d="M78 88h14"/></g><g transform="rotate(-10 27 44)"><path class="gold" d="M17 55q4-4 4-14a9 9 0 0 1 18 0q0 10 4 14z"/><path class="l" d="M14 53q4-4 4-14a9 9 0 0 1 18 0q0 10 4 14zM23 58a4.500 4.500 0 0 0 8 0M27 30v-4"/><path class="cut" d="M10 28L46 60"/><path class="l" d="M10 28L46 60"/></g><text x="146" y="40">쉿!</text></svg><h2>'+when+' <mark>방해금지</mark>도 같이</h2><p>'+sub+'</p></header>';
/* 아이폰과 갤럭시 안내를 한 창에서 고른다. 지금 쓰는 폰 것이 먼저 나오고, 누르면 바로 되는 버튼은 아이폰에서만 보인다. */
function hushSheet(kind=/Android/i.test(navigator.userAgent)?'droid':'ios'){
 const ios=kind==='ios',here=hushCan(),on=hushOn(),tab=(k,t)=>'<button type="button" class="dp-btn" data-sd="kind-'+k+'" aria-pressed="'+(k===kind)+'">'+t+'</button>';
 const make=(k,n)=>hushRow(n,'방해금지 <mark>'+(k==='on'?'켜는':'끄는')+' 단축어</mark> 만들기',
  '새 단축어의 설명 칸에 <em>‘'+hushAsk[k]+'’</em>를 '+(here?'붙여넣고':'적고')+' 보내요. 집중 모드를 물으면 방해금지 모드를 골라요.',
  (here?dpBtn('make-'+k,'문장 복사하고 만들기','pen'):'')+'<span>만들어지면 맨 위 이름을 눌러 <em>‘'+hushNames[k]+'’</em>로 똑같이 바꿔요.</span>'+(here?dpBtn('name-'+k,'이름 복사하고 바꾸기','pen'):''));
 const steps=ios?make('on',1)+make('off',2)+(here?hushRow(3,'잘 되는지 보기','단축어 앱이 잠깐 열려요. 왼쪽 위 ◀ 를 누르면 돌아와요. 단축어를 찾을 수 없다고 나오면 이름이 똑같은지 봐 주세요.',dpBtn('try','한번 켜 보기','play')):hushRow(3,'아이폰에서 <mark>같이 켜기</mark>','아이폰으로 NOAH NOTE를 열고, 이 창에서 ‘타이머와 같이 켜기’를 눌러요.')):
  hushRow(1,'설정에서 <mark>모드 및 루틴</mark> 열기','아래쪽 ‘루틴’에서 + 를 눌러요.')+
  hushRow(2,'조건은 <mark>앱 실행</mark>','NOAH NOTE를 골라요. 목록에 없으면 브라우저 메뉴에서 이 앱을 먼저 설치해 주세요.')+
  hushRow(3,'실행은 <mark>방해 금지</mark> 켜기','저장하면 끝이에요.');
 const tips=ios?hushTip('타이머를 시작하면 켜지고, 끝내면 꺼져요.','새 단축어에 설명 칸이 없으면 ‘집중 모드 설정’을 찾아 넣고, 방해금지 모드를 켬이나 끔으로 바꿔 주세요.','종료 알림도 받으려면 설정의 방해금지 모드에서 NOAH NOTE를 허용해 주세요.'):hushTip('NOAH NOTE를 열어 둔 동안 켜지고, 나가면 원래대로 돌아가요.','종료 알림도 받으려면 방해 금지 예외에 NOAH NOTE를 넣어 주세요.');
 const acts=ios&&here?'<div class="dp-acts">'+dpBtn('flip',on?'이제 같이 켜지 않기':'타이머와 같이 켜기','check',on?'':'main')+'</div><button type="button" class="dp-quiet" data-sd="close">닫기</button>':'<div class="dp-acts">'+dpBtn('close','알겠어요','check','main')+'</div>';
 sheet('<section class="dp-hush">'+hushHead(ios?'타이머를 켜면':'앱을 열면',ios?'단축어를 한 번만 만들어 두면 돼요.':'루틴을 한 번만 만들어 두면 돼요.')+'<div class="kinds" role="group" aria-label="쓰는 폰">'+tab('ios','아이폰')+tab('droid','갤럭시')+'</div><ol>'+steps+'</ol>'+tips+acts+'</section>','방해금지 같이 켜기',a=>{
  if(a.startsWith('kind-')){const k=a.slice(5);if(k!==kind){hushSheet(k);document.querySelector('#dp-sheet [data-sd="'+a+'"]')?.focus({preventScroll:true});}return false;}
  if(a==='try'){hushRun('on');return false;}
  /* 이름을 바꿀 때는 방금 만든 단축어가 떠 있도록, 새로 만들지 않고 단축어 앱을 보던 화면 그대로 연다 */
  if(/^(make|name)-/.test(a)){const naming=a.startsWith('name-'),k=a.slice(5);void navigator.clipboard?.writeText((naming?hushNames:hushAsk)[k]).catch(()=>showToast('복사하지 못했어요. 화면에 적힌 대로 적어 주세요.'));openLink(naming?'shortcuts://':'shortcuts://create-shortcut');return false;}
  if(a==='flip'){try{localStorage.setItem(HUSH_KEY,on?'0':'1');}catch(_){}showToast(on?'타이머만 켤게요.':'이제 타이머를 시작하면 방해금지도 같이 켜요.');if(timing)timerDraw(true);}
  return true;
 });
 document.getElementById('dp-sheet').scrollTop=0;
}
/* ── 공부 소리와 잠금화면 타이머 (v20261225-AF) ──
   웹앱은 잠금화면에 자기 그림을 띄울 수 없지만, 소리를 트는 동안에는 폰의 재생 화면에 제목과 그림, 진행 막대, 멈춤 버튼이 뜬다.
   그래서 공부하는 동안 고른 소리를 틀고 그 자리에 할 일과 시계를 넣는다. 듣던 음악이 멈추므로 켠 사람에게만 튼다.
   소리는 실제 녹음(noah-sound-*.mp3, 출처는 docs/noah-sounds-CREDITS.txt)이다. 2~3MB 라서 고를 때 한 번만 받아 폰에 두고 다시 쓴다. 화면이 꺼져도 도는 것은 소리뿐이라, 목표를 채웠는지는 소리의 timeupdate 로 본다. */
const RAIN_KEY='noah-note-rain',rainKinds={
 rain:['빗소리','<path d="M7 14.500a4 4 0 0 1 .4-8 5.200 5.200 0 0 1 9.900 1.200 3.500 3.500 0 0 1-.3 6.800zM8.500 18l-1 2.500M12.500 18l-1 2.500M16.500 18l-1 2.500"/>'],
 library:['도서관 소리','<path d="M12 7c-2-1.700-5-2-8.500-1.500v12.500c3.500-.5 6.500-.2 8.500 1.500 2-1.700 5-2 8.500-1.500V5.500C17 5 14 5.300 12 7zM12 7v12.500"/>'],
 white:['백색소음','<path d="M3.500 10v4M7 7v10M10.500 9.500v5M14 5v14M17.500 8.500v7M21 10.500v3"/>']},
 rainOff='<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>';
const rainOn=()=>{try{const k=localStorage.getItem(RAIN_KEY);return k==='1'?'rain':rainKinds[k]?k:'';}catch(_){return '';}},rainName=()=>rainKinds[rainOn()]?.[0]||'소리';
let rain=null,rainKind='',rainUrls={},rainWait='',rainTry=false,rainArt='',rainMark='',rainAt=0,rainSeen=0;
/* 1초짜리 조용한 소리. 녹음을 받는 사이에 이것을 먼저 틀어 두어야, 다 받은 뒤 바꿔 틀 때 아이폰이 막지 않는다 */
function rainHush(){
 const n=8000,d=new DataView(new ArrayBuffer(44+n)),s=(o,t)=>{for(let i=0;i<t.length;i++)d.setUint8(o+i,t.charCodeAt(i));};
 s(0,'RIFF');d.setUint32(4,36+n,true);s(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);s(36,'data');d.setUint32(40,n,true);
 for(let i=0;i<n;i++)d.setUint8(44+i,128);return URL.createObjectURL(new Blob([d.buffer],{type:'audio/wav'}));
}
const RAIN_CACHE='noah-sound-4';
async function rainFile(k){
 const url=(location.pathname==='/start/'?'/':'')+'noah-sound-'+k+'.mp3',box=await globalThis.caches?.open(RAIN_CACHE).catch(()=>null);
 let r=await box?.match(url).catch(()=>null);
 if(!r){r=await fetch(url);if(!r.ok||!/^audio\//.test(r.headers.get('content-type')||''))throw Error('sound '+r.status);await box?.put(url,r.clone()).catch(()=>{});}
 return URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'audio/mpeg'}));
}
async function rainLoad(k){
 if(rainWait===k)return;rainWait=k;
 try{rainUrls[k]=await rainFile(k);if(rainKind===k){rainSeen=0;rain.src=rainUrls[k];}}
 catch(e){console.error(e);if(rainKind===k){rainKind='';rain.pause();showToast('소리를 불러오지 못했어요. 인터넷을 확인하고 다시 골라 주세요.');}}
 finally{if(rainWait===k)rainWait='';}
 if(rainKind===k)rainSync();rainNote();
}
const rainNote=()=>{const p=document.querySelector('.dp-sound p');if(p)p.textContent=rainWait?'소리를 불러오고 있어요…':'누르면 바로 들려요. 잠금화면에도 타이머가 보여요.';};
/* 재생 화면에 넣는 시계 그림. 잰 만큼 노랗게 찬다 */
function rainClock(real,goal){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),P=Math.PI,ink='#23211d',at=m=>m*P/30-P/2;
 const disc=(x,y,r,f,w=0)=>{g.beginPath();g.arc(x,y,r,0,2*P);if(f){g.fillStyle=f;g.fill();}if(w){g.lineWidth=w;g.stroke();}},line=(w,...p)=>{g.lineWidth=w;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();},wedge=(m,f)=>{if(m<=0)return;g.beginPath();g.moveTo(256,280);g.arc(256,280,158,-P/2,at(Math.min(59.999,m)));g.closePath();g.fillStyle=f;g.fill();},on=(m,r)=>[256+r*Math.cos(at(m)),280+r*Math.sin(at(m))];
 g.fillStyle='#fdf3dd';g.fillRect(0,0,512,512);g.strokeStyle=ink;g.lineCap=g.lineJoin='round';
 line(11,[166,420],[136,466]);line(11,[346,420],[376,466]);line(11,[256,100],[256,62]);
 g.beginPath();g.rect(226,36,60,28);g.fillStyle='#ffdd82';g.fill();g.lineWidth=11;g.stroke();
 for(const s of [-1,1]){g.save();g.translate(256+s*122,122);g.rotate(s*.72);g.beginPath();g.arc(0,8,58,P,2*P);g.closePath();g.fillStyle='#f7cfd3';g.fill();g.lineWidth=11;g.stroke();g.restore();}
 disc(256,280,184,'#ffdd82',11);disc(256,280,158,'#fffdf6');wedge(goal,'#fff0bf');wedge(real,'#fbd05f');
 for(let m=0;m<60;m+=5)line(9,on(m,144),on(m,128));disc(256,280,158,'',11);line(15,[256,280],on(real,104));disc(256,280,16,ink);
 return c.toDataURL('image/png');
}
/* 폰의 재생 화면에 지금 할 일을 적는다. 그림은 5분마다 새로 그린다 */
function rainShow(force=false){
 const S=navigator.mediaSession,t=window.Ark.timer.get();if(!S||!rain||globalThis.noahListenOn)return;   // 노아와 이어 듣기가 잠금화면을 쓰는 중
 const s=tmState();if(!t||!rainOn()){S.metadata=null;S.playbackState='none';rainMark='';try{S.setPositionState?.();}catch(_){}return;}
 const total=t.open||t.duration,done=t.duration-window.Ark.timer.left(),hour=Math.floor(done/3600000)*60,real=done/60000-hour,face=Math.max(0,Math.min(60,total/60000-hour)),mark=[t.id,s,!!t.open,Math.floor(done/300000)].join();
 if(force||mark!==rainMark){rainMark=mark;
  try{rainArt=rainClock(real,face);S.metadata=new MediaMetadata({title:s==='done'?'목표 '+spanText(Math.round(total/60000))+'을 채웠어요':t.task?goalText(t.task.title):t.subject+' 공부',artist:'NOAH NOTE · '+(s==='done'?'앱을 열어 끝내 주세요':s==='pause'?'쉬는 중':t.open?'이어서 하는 중':rainName()),artwork:[{src:rainArt,sizes:'512x512',type:'image/png'}]});}catch(_){}
 }
 S.playbackState=s==='run'?'playing':'paused';
 // 진행 막대는 되풀이되는 소리가 아니라 목표 시간이다. 소리가 되감기면 폰이 되돌리므로 그때마다 다시 알린다
 try{S.setPositionState?.({duration:t.open?Infinity:total/1000,position:done/1000,playbackRate:1});}catch(_){try{S.setPositionState?.();}catch(_){}}
}
function rainMake(){
 const k=rainOn()||rainKind||'rain',a=rain||new Audio();
 if(k!==rainKind){rainKind=k;rainSeen=0;a.src=rainUrls[k]||(rainUrls.hush||=rainHush());if(!rainUrls[k])void rainLoad(k);}
 if(rain)return rain;rain=a;a.loop=true;a.volume=.7;a.setAttribute('playsinline','');
 a.addEventListener('timeupdate',()=>{
  if(!window.Ark.timer.get()||tmState()!=='run'){if(!rainTry)rainSync();return;}
  const now=Date.now();if(a.currentTime<rainSeen||now-rainAt>10000){rainAt=now;rainShow();}rainSeen=a.currentTime;
 });
 a.addEventListener('playing',()=>rainShow());
 const S=navigator.mediaSession,set=(k,f)=>{try{S?.setActionHandler(k,f);}catch(_){}},after=()=>{rainSync();if(timing)timerDraw();void alarmSync();};
 const keys=()=>{set('play',()=>{if(tmState()==='pause')window.Ark.timer.resume();after();});set('pause',()=>{if(tmState()==='run')window.Ark.timer.pause();after();});};
 keys();globalThis.addEventListener?.('noah-listen-end',()=>{keys();rainShow(true);});   // 이어 듣기가 끝나면 잠금화면을 돌려받는다
 return a;
}
/* 타이머가 바뀔 때마다 부른다. 전화나 다른 앱이 소리를 끊어도 타이머는 그대로 간다 */
function rainSync(){
 phoneTimer();
 if(!rain&&!rainOn())return;const run=!!window.Ark.timer.get()&&tmState()==='run';
 if((run||rainTry)&&rainOn()){const a=rainMake();a.muted=false;if(a.paused)a.play().catch(()=>{});}else rain?.pause();
 rainShow(true);
}
/* 사진을 찍고 돌아온 뒤에는 손가락이 막 누른 것이 아니라서 소리가 막힌다. 누른 순간 소리 없이 한 번 틀어 둔다 */
function rainReady(){if(!rainOn())return;const a=rainMake();a.muted=true;a.play().then(()=>{if(a.muted){a.pause();a.muted=false;}}).catch(()=>{a.muted=false;});}
/* 소리 고르기. 창이 열려 있는 동안에는 타이머를 켜기 전에도 고른 소리를 바로 들려준다 */
function rainSheet(){
 const pick=(k,name,art)=>'<button type="button" class="dp-btn" data-sd="snd-'+k+'" aria-pressed="false">'+planIcon(art,24)+'<span>'+name+'</span></button>';
 const d=sheet('<section class="dp-sound"><h2>공부 소리</h2><p role="status"></p><div role="group" aria-label="소리">'+Object.entries(rainKinds).map(([k,[name,art]])=>pick(k,name,art)).join('')+pick('off','소리 없이',rainOff)+'</div><div class="dp-acts">'+dpBtn('close','다 골랐어요','check','main')+'</div></section>','공부 소리 고르기',a=>{
  if(!a.startsWith('snd-'))return true;const k=a.slice(4);try{localStorage.setItem(RAIN_KEY,k==='off'?'0':k);}catch(_){}rainTry=k!=='off';rainSync();draw();rainNote();return false;
 });
 const draw=()=>{for(const b of d.querySelectorAll('[data-sd^=snd-]'))b.setAttribute('aria-pressed',String(b.dataset.sd==='snd-'+(rainOn()||'off')));if(timing)timerDraw();};
 d.addEventListener('close',()=>{rainTry=false;rainSync();if(timing)timerDraw();});rainTry=!!rainOn();rainSync();draw();rainNote();
}
/* ── 아이폰 앱의 잠금화면 타이머 (v20261225-AG) ──
   앱스토어용 앱(ios 폴더) 안에서 열렸을 때만 움직인다. 앱에 시각을 넘기면 숫자는 폰이 스스로 센다. */
function phoneTimer(){
 const post=window.webkit?.messageHandlers?.noahTimer;if(!post)return;const t=window.Ark.timer.get();
 if(!t){post.postMessage({});return;}
 const now=Date.now(),done=t.duration-window.Ark.timer.left();
 post.postMessage({id:t.id,title:t.task?goalText(t.task.title):t.subject+' 공부',start:now-done,goal:(t.open||t.duration)/1000,open:!!t.open,...(t.running?{}:{pausedAt:now})});
}
/* 잠금화면에서 누른 멈춤과 이어하기를 누른 시각 그대로 옮긴다. 다 옮겼을 때만 true 를 돌려준다 */
function timerPresses(list){
 if(!dataReady||TM.busy)return false;const A=window.Ark.timer;
 for(const x of array(list))if(A.get()?.id===x.timer){if(x.kind==='pause')A.pause(x.at);else if(x.kind==='resume')A.resume(x.at);}
 setTimeout(()=>{rainSync();if(timing)timerDraw();void alarmSync();});return true;
}
function timerBegin(file=null){
 const t=window.Ark.timer.start(TM.goal,TM.task);if(!t)return;TM.rung=null;rainSync();timerDraw();void alarmSync();if(studyOf(shareTask(t.task?.id)))shareOpen(t.task.id);if(!file)hush('on');
 if(file)void timerPhoto(file,'start').then(x=>{hush('on');if(!x)return;if(!window.Ark.timer.shot(t.id,x)){void AttDB.del(x.id);return;}if(timing)timerDraw(true);});
}
/* 끝내기: 먼저 저장을 모두 마치고, 그다음에 일지로 이어지는 장면을 보여 준다. 장면이 끊겨도 기록은 남는다. */
async function timerEndNow(file){
 const A=window.Ark.timer,t=A.get();if(!t||TM.busy)return;TM.busy=true;A.pause();rainSync();
 const M=host.querySelector('#dp-timer');M.setAttribute('aria-busy','true');let url='',shown='';
 try{
  if(file){url=URL.createObjectURL(file);const x=await timerPhoto(file,'end');if(x)A.shot(t.id,x);else{URL.revokeObjectURL(url);url='';}}
  const r=await A.finish();
  if(!r){TM.busy=false;timerDraw(true);showToast('저장하지 못했어요. 타이머는 멈춰 두었으니 다시 끝내 주세요.');return;}
  const k=key('day',r.task?.day||todayStr());
  if(r.task&&array(draftFor(k).value.tasks).some(x=>x.id===r.task.id&&!x.done)){planChange(k,v=>v.tasks=array(v.tasks).map(x=>x.id===r.task.id?{...x,done:true}:x));landing=true;await save();landing=false;}
  rainSync();void alarmSync();if(url)shown=r.id;await land(r,M,url);
 }catch(e){console.error(e);}
 finally{TM.busy=false;landing=false;if(url)setTimeout(()=>URL.revokeObjectURL(url),1000);if(timing){timing=false;render();}}
 if(!A.get())hush('off');if(shown&&host?.getClientRects().length&&!document.querySelector('dialog[open]'))void cardSheet(shown,true);
}
/* 시계가 옅어지며 일지가 열리고, 형광펜이 그 할 일의 줄에 공부한 시간을 칠한 뒤 할 일에 줄을 긋는다.
   칠하는 동안 다른 곳은 옅어지고, 짧게 공부한 날은 시간표가 다가와 몇 분이라도 칠해지는 게 보인다 (v20261225-T).
   펜 끝은 늘 칠해지는 획의 끝에 붙어 움직인다 (v20261225-V).
   저장된 일지 위에 그리는 장면일 뿐이라, 화면을 누르면 바로 끝 모습이 된다. */
async function land(r,M,endUrl){
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let hurry=calm;const flying=new Set(),box=e=>e.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=innerHeight;
 const wait=ms=>new Promise(ok=>{const t=performance.now(),f=()=>hurry||performance.now()-t>=ms?ok():setTimeout(f,16);f();});
 const fx=(el,kf,ms,o={})=>el.animate(kf,{duration:hurry?1:ms,easing:'cubic-bezier(.45,.05,.2,1)',fill:'both',...o}).finished.catch(()=>{});
 const shield=document.createElement('div');shield.className='dp-shield';shield.addEventListener('pointerdown',()=>{hurry=true;window.NoahSfx?.stop('pen');for(const e of [...flying,...(host?.querySelectorAll('*')||[])])for(const a of e.getAnimations({subtree:true}))try{a.finish();}catch(_){}});document.body.append(shield);
 const fly=(html,b,css='')=>{const e=document.createElement('div');e.className='dp-fly';e.innerHTML=html;e.style.cssText='left:'+b.x+'px;top:'+b.y+'px;width:'+b.width+'px;height:'+b.height+'px;'+css;e.style.setProperty('--pen',M.style.getPropertyValue('--pen'));document.body.append(e);flying.add(e);return e;};
 const gone=e=>{flying.delete(e);e?.remove();},go=(b,x,y,z)=>'translate('+(x-(b.x+b.width/2))+'px,'+(y-(b.y+b.height/2))+'px) scale('+z+')';
 try{
  const sign=M.querySelector('.dp-sign strong'),S=box(sign),zoom=S.width/(sign.offsetWidth||S.width),size=parseFloat(getComputedStyle(sign).fontSize)*zoom,mini=M.querySelector('.tm-read figure img'),mb=mini&&box(mini);
  let snap=null;
  if(endUrl){const w=Math.min(230,vw*.6);snap=fly('<img alt="" src="'+endUrl+'">',{x:(vw-w)/2,y:vh*.28,width:w,height:w},'z-index:2147483001');const flash=fly('',{x:0,y:0,width:vw,height:vh},'background:#fff;z-index:2147483002');fx(flash,[{opacity:.9},{opacity:0}],380).then(()=>gone(flash));await fx(snap,[{transform:'scale(1.25) rotate(-5deg)',opacity:0},{transform:'rotate(-2deg)',opacity:1}],420);await wait(380);}
  const name=fly('',S,'font:var(--dp-w,400) '+size+'px/1.05 var(--dp-title);display:grid;place-items:center;text-align:center;white-space:'+sign.style.whiteSpace);name.textContent=sign.textContent;
  const first=mb?fly('<img alt="" src="'+mini.src+'">',mb):null;
  M.classList.add('leave');await wait(330);
  timing=false;landing=false;selected=todayStr();mode='day';render();landing=true;
  const G=[...host.querySelectorAll('[data-run="'+CSS.escape(r.id)+'"]')],row=host.querySelector('[data-task="'+CSS.escape(r.task?.id||'')+'"]')?.closest('.sd-task'),line=row?.querySelector('.done'),tick=row?.querySelector('input[type=checkbox]'),total=host.querySelector('.dp-total b'),shots=()=>host.querySelector('.dp-shots [data-card="'+CSS.escape(r.id)+'"]');
  if(tick)tick.checked=false;line?.classList.remove('done');
  // 시간표와 할 일 줄이 한 화면에 들어오면 함께 보이게, 아니면 시간표부터 보여 준다
  const g0=G[0]||host.querySelector('.dp-grid')||host,low=row||g0,a0=box(g0),a1=box(low);window.scrollBy(0,a1.bottom-a0.top<vh-170?a1.bottom-vh+60:a0.top-vh*.4);
  for(const e of document.querySelectorAll('#app-shell .top,#na-tabs'))fx(e,[{opacity:0,transform:'translateY(-18px)'},{opacity:1,transform:'none'}],420,{fill:'backwards'});
  const parts=[...(host.querySelector('.sd-paper')?.children||[])];parts.forEach((e,i)=>{fx(e,[{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],420,{delay:hurry?0:Math.min(i,6)*55,fill:'backwards'});});
  const mins=G.length?[...G[0].parentElement.querySelectorAll('.mins')]:[];for(const g of G)g.style.clipPath='inset(0 100% 0 0)';for(const e of mins)e.style.opacity=0;
  const all=stats(selected).minutes,was=Math.max(0,all-r.minutes);if(total&&!hurry)total.textContent=spanText(was);
  const inView=b=>b.bottom<vh&&b.top>0,settle=[];
  if(line){const L=box(line);line.style.opacity=0;const y=inView(L)?L.y+L.height/2:vh+30;settle.push(fx(name,[{transform:'none'},{transform:go(S,L.x+L.width/2,y,Math.min(1,L.height/S.height*.9))}],760).then(async()=>{fx(line,[{opacity:0},{opacity:1}],180).then(()=>{line.style.opacity='';});await fx(name,[{opacity:1},{opacity:0}],180);gone(name);}));}
  else settle.push(fx(name,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-30px)'}],420).then(()=>gone(name)));
  for(const [k,e] of [['start',first],['end',snap]]){const t=shots(k);if(!e)continue;const f=box(e);if(!t){gone(e);continue;}const b=box(t),see=inView(b);t.style.opacity=0;settle.push(fx(e,[{transform:e===snap?'rotate(-2deg)':'none',opacity:1},{transform:go({x:parseFloat(e.style.left),y:parseFloat(e.style.top),width:parseFloat(e.style.width),height:parseFloat(e.style.height)},b.x+b.width/2,see?b.y+b.height/2:vh+b.height,b.width/parseFloat(e.style.width)),opacity:see?1:.4}],680).then(()=>{t.style.opacity='';gone(e);}));}
  await wait(420);
  let nib=null;const tip=(x,y)=>'translate('+(x-16)+'px,'+(y-90)+'px)';
  if(G.length){
   const b0=box(G[0]),grid=G[0].closest('.dp-grid'),wide=G.reduce((n,g)=>n+box(g).width,0)||1,zoom=wide<48?Math.min(2,96/wide):1,dim=zoom>1.05?0:.18,back=parts.filter(e=>!e.contains(grid)),g1=box(grid),mid=b0.y+b0.height/2;
   /* 다가가도 칠할 자리가 화면 안에 남게 옆으로 옮긴다 */
   const shift=Math.min(Math.max(b0.x,26),vw-26-b0.width*zoom)-b0.x,near='translateX('+shift.toFixed(1)+'px) scale('+zoom.toFixed(3)+')';
   await Promise.all(settle.splice(0));if(!hurry){host.style.overflow='clip';for(const e of back)fx(e,[{opacity:1},{opacity:dim}],320);grid.style.transformOrigin=(b0.x-g1.x)+'px '+(mid-g1.y)+'px';if(zoom>1.05)await fx(grid,[{transform:'none'},{transform:near}],460);}
   nib=fly('<svg viewBox="0 0 120 120"><g transform="rotate(38 17 98)"><path class="ink" d="M10 98L24 91V76H10Z"/><path class="ln" d="M10 98L24 91V76H10Z"/><path class="cap" d="M5 77L9 63H25L29 77Z"/><path class="ln" d="M5 77L9 63H25L29 77Z"/><rect class="tube" x="1" y="-14" width="32" height="77" rx="7"/><rect class="lit" x="7" y="-8" width="5" height="62" rx="2.500"/><rect class="band" x="1" y="34" width="32" height="10"/><rect class="ln" x="1" y="-14" width="32" height="77" rx="7"/></g></svg>',{x:0,y:0,width:110,height:110});
   nib.style.opacity=0;nib.style.setProperty('--dp-deep',getComputedStyle(G[0]).backgroundColor);const b2=box(G[0]);fx(nib,[{transform:tip(b2.x+30,b2.y-34)+' rotate(14deg)',opacity:0},{transform:tip(b2.x+3,b2.y+b2.height/2+11),opacity:1}],300);await wait(330);try{navigator.vibrate?.(10);}catch(_){}
   const sum=G.reduce((n,g)=>n+box(g).width,0)||1,slow=Math.min(3000,1150+G.length*420);let past=0;
   for(const g of G){let b=box(g);if(!hurry&&!inView(b)){g.scrollIntoView({block:'center'});b=box(g);}const part=b.width/sum,ms=Math.max(260,slow*part),y=b.y+b.height/2+11,t=performance.now(),ease={easing:'cubic-bezier(.35,.1,.45,1)'};if(!hurry)window.NoahSfx?.play('pen',{ms});
    fx(nib,[0,1].map(k=>({transform:tip(b.x+3+(b.width-6)*k,y)})),ms,ease);/* 속지의 띠는 끝이 곧으므로 긋는 모양도 곧게 한다 (v20261230-A) */const sk=g.closest('#pg')?'0px':'6px',paint=g.animate([{clipPath:`polygon(${sk} 0,${sk} 0,0 100%,0 100%)`},{clipPath:`polygon(${sk} 0,100% 0,calc(100% - ${sk}) 100%,0 100%)`}],{duration:hurry?1:ms,fill:'both',...ease});
    while(!hurry){const f=Math.min(1,(performance.now()-t)/ms);if(total)total.textContent=spanText(was+Math.round(r.minutes*(past+part*f)));if(f>=1)break;await new Promise(ok=>setTimeout(ok,16));}
    past+=part;g.style.clipPath='';paint.cancel();}
   for(const e of mins){e.style.opacity='';if(!hurry)fx(e,[{opacity:0},{opacity:1}],300,{fill:'backwards'});}
   /* 방금 칠한 시간을 한 번 크게 말해 주고 합계로 올려 보낸다 */
   if(!hurry){const b=box(G.at(-1)),w=150,x=Math.max(10,Math.min(vw-w-10,b.x+b.width/2-w/2)),y=Math.max(70,b.y-58),say=fly('<span></span>',{x,y,width:w,height:50},'font:var(--dp-w,400) calc(42px*var(--dp-k,1))/50px var(--dp-title);text-align:center');say.firstChild.textContent='+'+spanText(r.minutes);say.firstChild.className='dp-plus';
    await fx(say,[{transform:'translateY(16px) scale(.6)',opacity:0},{transform:'translateY(-4px) scale(1.12)',opacity:1,offset:.6},{transform:'none',opacity:1}],380);await wait(420);
    if(zoom>1.05)await fx(grid,[{transform:near},{transform:'none'}],420);
    const T=total&&box(total);await fx(say,[{transform:'none',opacity:1},{transform:T&&inView(T)?go({x,y,width:w,height:50},T.x+T.width/2,T.y+T.height/2,.4):'translateY(-40px)',opacity:0}],420,{easing:'ease-in'});gone(say);
    for(const e of back)fx(e,[{opacity:dim},{opacity:1}],300);}
  }
  if(total){total.textContent=spanText(all);fx(total,[{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],380);}
  await Promise.all(settle);
  if(line){
   if(!hurry&&!inView(box(row))){row.scrollIntoView({block:'center',behavior:'smooth'});await wait(420);}
   const L=box(line);if(nib)await fx(nib,[{transform:getComputedStyle(nib).transform},{transform:tip(L.x-2,L.y+L.height/2+9)}],480);
   tick.checked=true;line.classList.add('done');if(!hurry){line.classList.add('fresh');window.NoahSfx?.play('pen',{ms:430});if(nib)await fx(nib,[{transform:tip(L.x-2,L.y+L.height/2+9)},{transform:tip(L.x+L.width,L.y+L.height/2+8)}],430);try{navigator.vibrate?.(15);}catch(_){}}
  }
  if(nib)fx(nib,[{opacity:1},{transform:tip(vw+20,vh*.3)+' rotate(25deg)',opacity:0}],520).then(()=>gone(nib));
  const film=host.querySelector('.dp-shots');if(film&&!hurry&&!inView(box(film))){await wait(250);film.scrollIntoView({block:'end',behavior:'smooth'});}
  await wait(560);
   if(calm){for(const g of G)g.animate([{opacity:0},{opacity:1}],{duration:900,easing:'ease-out'});await new Promise(ok=>setTimeout(ok,950));}   // 동작 줄이기: 움직임 없이 색만 천천히 배어든다
 }finally{landing=false;shield.remove();for(const e of [...flying])gone(e);host?.querySelectorAll('.dp-row .mins').forEach(e=>{e.style.opacity='';});if(host)host.style.overflow='';if(host?.isConnected){timing=false;const y=scrollY;render();window.scrollTo(0,y);}}
}
const original=renderJournal;
renderJournal=function(){original();mount(document.getElementById('journal-area'));};
window.addEventListener('beforeunload',e=>{if(unsavedBooks.size){e.preventDefault();e.returnValue='';}});
setInterval(plannerTick,60000);
setInterval(lateCheck,1200);
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;lateFor=null;if(dataReady)phoneTimer();if(dataReady&&host?.isConnected)void alarmSync();if(timing)render();});
/* 잠금화면 배너로 들어오면 그 공책을 펴고 타이머를 연다 (v20261225-AF). 복습은 noah-pro.js 의 quick 이 맡는다.
   'late' 는 공책만 편다. 시간이 지난 계획을 묻는 창이 스스로 뜬다. 무언가 쓰던 중이면 화면을 바꾸지 않는다. */
function bannerOpen(href,fresh=false){
 let u;try{u=new URL(href,location.href);}catch(_){return;}
 const k=u.searchParams.get('quick'),book=u.searchParams.get('book')||(k==='plan'?currentSubject||lastSubject:null);if(!['timer','late','review','word','plan'].includes(k)||(fresh&&['review','word','plan'].includes(k)))return;
 const seen=id=>!!document.getElementById(id)?.getClientRects().length;
 if(TM.busy||unsavedBooks.size||document.querySelector('dialog[open],#confirm-modal.show')||['aipanel','note-editor','mm-editor','cam-view','ds-view','tut'].some(seen))return;
 /* 아이폰 홈 위젯: 노아의 말을 누르면 그대로 시작하고, 할 일을 누르면 일지를 편다. 공부하던 중이면 그대로 둔다 (v20261231-H) */
 if(k==='word'||k==='plan'){if(timing||(CS&&seen('app-shell')))return;if(k==='word'){if(Object.keys(allSubjects).length)window.NoahVisit?.close();window.NoahWord?.start();return;}}
 if(book&&Object.hasOwn(allSubjects,book)&&(currentSubject!==book||!seen('app-shell')))selectSubject(book);
 if(!currentSubject||!seen('app-shell'))return;
 window.NoahVisit?.close();   // 아침 인사가 연 화면을 가리지 않게 (v20270102-B)
 if(k==='review'){if(!timing)window.ArkHarbor?.dispatch('mission');}
 else if(k==='timer'&&!timing)window.Ark.focus();
 else if(k==='plan')document.querySelector('#na-tabs [data-na-tab=journal]')?.click();
}
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='noah-open'&&dataReady)bannerOpen(e.data.url);});
{const u=new URL(location.href),k=u.searchParams.get('quick');if(k==='timer'||k==='late'){const href=u.href;u.searchParams.delete('quick');u.searchParams.delete('book');history.replaceState(null,'',u);
 const wait=setInterval(()=>{if(!dataReady)return;clearInterval(wait);try{bannerOpen(href,true);}catch(e){console.error(e);}},150);setTimeout(()=>clearInterval(wait),20000);}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&timing&&host?.getClientRects().length&&!document.querySelector('dialog[open]')&&!document.querySelector('#confirm-modal.show'))timerLeave();});
document.fonts?.addEventListener?.('loadingdone',()=>{if(timing)timerFit();});window.addEventListener('resize',()=>{if(timing)timerFit();});
window.NoahDiary={open:bannerOpen,timerPresses,fonts:plannerFonts,timer:openTimer,timerChanged:()=>{rainSync();if(timing)render();},alarmOn:()=>!!alarmState().on,alarmDrop:()=>alarmStore({...alarmState(),on:false,only:false,off:true,books:{},late:{},sent:''}),alarmHas,alarmSheet,refresh:()=>{if(host?.isConnected&&!saving&&!host.contains(document.activeElement))render();},key,week,month,makePlan,effectiveEvents,render:()=>renderJournal()};
})();
