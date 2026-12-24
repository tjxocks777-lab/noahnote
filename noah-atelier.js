/* V7 appearance layer: intentionally no learning-data writes, sync calls or schema migration. */
(()=>{'use strict';
const $=id=>document.getElementById(id), q=(s,r=document)=>r.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const KEY='noah-atelier-v7-appearance';
const colors=['#e1dbc8','#f1e9d4','#d1b68c','#b5a491','#c9c4b5','#ae8058','#aabca4','#79845e','#526951','#324a3d','#b7d5c2','#397d80','#a2b7c2','#bacfe5','#697e98','#303f50','#beb1d5','#6e5676','#e1b6ba','#bb7884','#743d4a','#b76e50','#33363a','#252525'];
const designs=[['Ivory Archive','#e1b6ba'],['Heritage','#743d4a'],['Leather Atelier','#9b6340'],['Soft Index','#aabca4'],['Graphite','#33363a'],['Frosted File','#bacfe5'],['Linen Signature','#e1dbc8'],['Library Signature','#324a3d'],['Midnight Signature','#303f50']];
const coverFonts=[['design','표지 기본','Georgia,serif'],['serif','우아한 명조','AtelierCormorant,AppleMyungjo,Batang,serif'],['classic','클래식 명조','AtelierPlayfair,AppleMyungjo,Batang,serif'],['bold','굵은 명조','AtelierPlayfair,AppleMyungjo,Batang,serif'],['native','전통 명조','AppleMyungjo,Batang,serif'],['sans','깔끔한 고딕','-apple-system,Malgun Gothic,sans-serif'],['modern','모던 세리프','AtelierBodoni,AppleMyungjo,Batang,serif'],['soft','부드러운 세리프','AtelierLora,AppleMyungjo,Batang,serif']];
const interiors=[['editorial','에디토리얼'],['classic','클래식 리딩'],['modern','모던 스터디'],['focus','집중 학습'],['academic','아카데믹'],['quiet','콰이어트 미니멀'],['softline','소프트 라인'],['french','프렌치 노트'],['atelier','아틀리에 리딩']];
const papers=[['plain','무지'],['ruled','줄지'],['grid','격자'],['dot','도트']];
const valid=(list,x,fallback)=>list.some(a=>a[0]===x)?x:fallback;
function normalize(x={},name=''){return {design:Number.isInteger(x.design)&&x.design>=0&&x.design<9?x.design:7,name:typeof x.name==='string'?x.name.slice(0,100):name,color:/^#[0-9a-f]{6}$/i.test(x.color||'')?x.color:'#324a3d',titleFont:valid(coverFonts,x.titleFont,'design'),subjectFont:valid(coverFonts,x.subjectFont,'serif'),titleSize:Math.min(52,Math.max(16,Number(x.titleSize)||35)),subjectSize:Math.min(40,Math.max(10,Number(x.subjectSize)||22)),interior:valid(interiors,x.interior,'editorial'),paper:valid(papers,x.paper,'ruled'),...(x.solo===true?{solo:true}:{})}}
function read(){try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
const get=name=>normalize(Object.hasOwn(read(),name)?read()[name]:{},name);
function save(name,v){try{let map=Object.assign(Object.create(null),read());map[name]=normalize(v,name);let serialized=JSON.stringify(map);localStorage.setItem(KEY,serialized);return localStorage.getItem(KEY)===serialized}catch{return false}}
const current=()=>typeof currentSubject==='string'?currentSubject:'';
const ink=c=>{let [r,g,b]=c.slice(1).match(/../g).map(n=>parseInt(n,16));return .299*r+.587*g+.114*b>143?'#453b2b':'#f2ddb0'};
const font=k=>coverFonts.find(f=>f[0]===k)[2];
const tabColors=['#b4c6a5','#e4cba1','#b5cad9','#c7beda','#c3d1c3','#e2bfae','#dedbd0'];
function cover(v,subject){return '<span class="na-book na-design-'+v.design+'" style="--na-cover:'+v.color+';--na-cover-ink:'+ink(v.color)+';--na-name-font:'+esc(font(v.titleFont))+';--na-sub-font:'+esc(font(v.subjectFont))+';--na-title-size:'+v.titleSize/2.35+'cqw;--na-sub-size:'+v.subjectSize/2.35+'cqw;--na-weight:'+(v.titleFont==='bold'?700:400)+'"><span class="na-back"></span><span class="na-edges">'+tabColors.map(c=>'<i style="background:'+c+'"></i>').join('')+'</span><span class="na-face"><span class="na-imprint">NOAH NOTE</span><span class="na-name">'+esc(v.name||'My Notebook')+'</span><span class="na-sub">'+esc(v.solo?'':subject||'나의 공책')+'</span><span class="na-mark">N O A H</span></span></span>'}
let dlg,draft,editing,previousFocus;
function animateBook(name){if(!name||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const layer=document.createElement('div');layer.className='na-open-animation';layer.innerHTML=cover(get(name),name);$('app-shell').append(layer);layer.addEventListener('animationend',()=>layer.remove(),{once:true});setTimeout(()=>layer.remove(),1200)}
function close(){if(dlg?.open)dlg.close();previousFocus?.focus?.()}
function open(name=null){if(!dataReady||storageBlocked||loadFailed){showToast('저장 상태를 먼저 확인해 주세요.');return} editing=name;draft=name===null?normalize({design:7,color:'#324a3d',name:''}):get(name);draft.subject=name||'';previousFocus=document.activeElement;dlg.showModal();name===null?choose():setup()}
// 새 공책: 문구점 선반에서 표지를 고르고 이름 하나만 적으면 끝. 과목 이름은 공책 이름과 같게 둔다.
const shelfOrder=[6,7,8,0,1,2,3,4,5],koNames=['분홍','와인','가죽','민트','먹색','하늘','리넨','초록','남색'];
const shelfBook=i=>{const on=draft.design===i;return cover(normalize({...draft,design:i,color:on?draft.color:designs[i][1],name:on&&draft.name.trim()?draft.name:' '}),' ')};
function choose(){dlg.classList.add('na-new');dlg.innerHTML='<form class="nw"><div class="nw-head"><h2 class="nw-title">표지를 골라요</h2><button type="button" data-na-close aria-label="닫기">✕</button></div><div class="nw-shelves">'+[0,3,6].map(k=>'<div class="nw-shelf">'+shelfOrder.slice(k,k+3).map(i=>'<button type="button" data-na-design="'+i+'" aria-label="'+koNames[i]+' 표지" aria-pressed="'+(draft.design===i)+'">'+shelfBook(i)+'</button>').join('')+'</div>').join('')+'</div><div class="nw-one" hidden></div><label class="nw-name"><input name="name" maxlength="100" autocomplete="off" enterkeyhint="done" aria-label="공책 이름" placeholder="공책 이름 (예: 토익)" value="'+esc(draft.name)+'"></label><p class="na-error" role="status"></p><div class="nw-more" hidden><div class="na-colors" aria-label="표지 색상">'+colors.map(c=>'<button type="button" class="na-color" data-na-color="'+c+'" style="background:'+c+'" aria-label="'+c+'" aria-pressed="'+(draft.color===c)+'"></button>').join('')+'</div><div class="nw-papers" role="radiogroup" aria-label="속지">'+papers.map(([v,t])=>'<label><input type="radio" name="paper" value="'+v+'" '+(v===draft.paper?'checked':'')+'><i class="nw-p-'+v+'"></i>'+t+'</label>').join('')+'</div></div><div class="nw-foot"><button type="button" class="ni-flag" data-na-more aria-expanded="false">색 · 속지</button><button class="ni-tape na-submit" type="submit">시작하기</button></div></form>'}
const options=(list,val)=>list.map(f=>'<option value="'+f[0]+'" '+(f[0]===val?'selected':'')+'>'+esc(f[1])+'</option>').join('');
function setup(){dlg.classList.remove('na-new');dlg.innerHTML='<div class="na-dialog-head"><button type="button" data-na-close>이전</button><h2>공책 표지 설정</h2></div><div class="na-setup"><div class="na-preview">'+cover(draft,draft.subject)+'</div><form class="na-form"><label>공책 이름<input name="name" required maxlength="100" value="'+esc(draft.name)+'"></label><label>과목 이름<input name="subject" required maxlength="100" readonly value="'+esc(draft.subject)+'"></label>'+['title','subject'].map(k=>'<div class="na-types"><label>'+(k==='title'?'공책':'과목')+' 글씨체<select name="'+k+'Font">'+options(coverFonts,draft[k+'Font'])+'</select></label><label>크기 <output>'+draft[k+'Size']+'</output><input type="range" name="'+k+'Size" min="'+(k==='title'?16:10)+'" max="'+(k==='title'?52:40)+'" value="'+draft[k+'Size']+'"></label></div>').join('')+'<div class="na-colors" aria-label="표지 색상">'+colors.map(c=>'<button type="button" class="na-color" data-na-color="'+c+'" style="background:'+c+'" aria-label="'+c+'" aria-pressed="'+(draft.color===c)+'"></button>').join('')+'<input type="color" name="color" value="'+draft.color+'" aria-label="직접 색 선택"></div><label>속지 글꼴<select name="interior">'+options(interiors,draft.interior)+'</select></label><label>속지<select name="paper">'+options(papers,draft.paper)+'</select></label><p class="na-error" role="status"></p><button class="na-submit" type="submit">적용하기</button></form></div>'}
function refresh(){if(editing===null){dlg.querySelectorAll('[data-na-design]').forEach(b=>{const i=+b.dataset.naDesign,on=String(i===draft.design);if(on==='true'||b.getAttribute('aria-pressed')==='true')b.innerHTML=shelfBook(i);b.setAttribute('aria-pressed',on)});q('.nw-one',dlg).innerHTML=shelfBook(draft.design)}else q('.na-preview',dlg).innerHTML=cover(draft,draft.subject);dlg.querySelectorAll('[data-na-color]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.naColor===draft.color));const input=q('[name=color]',dlg);if(input)input.value=draft.color}
function apply(){const name=current(),shell=$('app-shell');if(!name||shell.style.display==='none'){delete document.documentElement.dataset.naActiveInterior;return;}let v=get(name);document.documentElement.dataset.naActiveInterior=v.interior;shell.dataset.naInterior=v.interior;shell.dataset.naPaper=v.paper;shell.style.setProperty('--na-cover',v.color);$('current-subject-label').textContent=v.name||name;const f=$('na-font'),p=$('na-paper');if(f)f.value=v.interior;if(p)p.value=v.paper;syncTabs()}
const tabs=[['note','요점'],['memo','암기'],['wrong','문제'],['journal','일지'],['review','복습'],['scaninput','넣기'],['settings','설정']];
function syncTabs(){const nav=$('na-tabs');if(!nav)return;const tab=q('.panel.active')?.id?.replace('panel-','');let active=tab==='memo'?($('panel-memo').dataset.view==='favorite'?'memo':$('panel-memo').dataset.view):tab;nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.naTab===active)))}
function init(){if($('na-dialog'))return;dlg=document.createElement('dialog');dlg.id='na-dialog';dlg.className='na-dialog';document.body.append(dlg);
// 키보드가 올라와 화면이 줄어도 이름칸이 버튼 줄 뒤로 숨지 않게
const keepName=()=>{const a=document.activeElement;if(dlg.open&&dlg.classList.contains('na-new')&&a?.name==='name')a.scrollIntoView({block:'center'})};window.visualViewport?.addEventListener('resize',keepName);dlg.addEventListener('focusin',()=>setTimeout(keepName,60));
dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-na-close'))close();else if(b.hasAttribute('data-na-more')){const m=q('.nw-more',dlg);m.hidden=!m.hidden;const on=!m.hidden;b.setAttribute('aria-expanded',String(on));b.textContent=on?'표지 고르기':'색 · 속지';q('.nw-title',dlg).textContent=on?'색과 속지를 골라요':'표지를 골라요';q('.nw-shelves',dlg).hidden=on;q('.nw-one',dlg).hidden=!on;refresh();dlg.scrollTop=0}else if(b.dataset.naDesign!==undefined){draft.design=+b.dataset.naDesign;draft.color=designs[draft.design][1];refresh()}else if(b.dataset.naColor){draft.color=b.dataset.naColor;refresh()}});dlg.addEventListener('input',e=>{const t=e.target;if(!t.name)return;draft[t.name]=t.type==='range'?+t.value:t.value;q('.na-error',dlg).textContent='';if(t.type==='range')t.previousElementSibling.value=t.value;refresh()});dlg.addEventListener('submit',e=>{e.preventDefault();const name=draft.name.trim(),subject=editing===null?name:draft.subject.trim(),err=q('.na-error',dlg);if(!subject||!name){err.textContent='공책 이름을 적어 주세요.';q('[name=name]',dlg).focus();err.scrollIntoView({block:'nearest'});return}if(editing===null&&Object.hasOwn(allSubjects,subject)){err.textContent='같은 이름의 공책이 있어요.';q('[name=name]',dlg).focus();err.scrollIntoView({block:'nearest'});return}if(!save(subject,{...draft,name,solo:editing===null||draft.solo})){err.textContent='디자인 저장에 실패했습니다.';return}close();if(editing===null){$('new-subject-input').value=subject;$('new-subject-btn').click();animateBook(subject)}else{apply();renderSubjectList()}});
const nav=document.createElement('nav');nav.id='na-tabs';nav.setAttribute('aria-label','공책 색인');nav.setAttribute('role','tablist');nav.innerHTML=tabs.map(([key,label],i)=>'<button role="tab" type="button" data-na-tab="'+key+'" style="--na-tab:'+tabColors[i]+'">'+label+'</button>').join('');
q('#app-shell .top').after(nav);nav.addEventListener('click',e=>{const b=e.target.closest('button[data-na-tab]');if(!b)return;const k=b.dataset.naTab;if(['note','memo','wrong','journal'].includes(k)){q('.tabs [data-tab=memo]').click();q('.list-toggle-btn[data-listview='+k+']').click()}else{q('.tab-btn[data-tab='+k+']').click()}syncTabs()});
const settings=$('panel-settings');const block=document.createElement('section');block.className='na-appearance';block.innerHTML='<h3>공책 디자인</h3><button type="button" id="na-edit-cover">표지 · 공책 이름 설정</button><label>속지 글꼴<select id="na-font">'+options(interiors,'editorial')+'</select></label><label>속지 종류<select id="na-paper">'+options(papers,'plain')+'</select></label>';$('settings-search').after(block);$('na-edit-cover').after($('pf-theme-box'));$('settings-search').addEventListener('input',e=>{const query=e.target.value.toLowerCase().replace(/\s/g,'');block.hidden=!('공책디자인표지공책이름설정색테마화이트기존다크블랙크림블루그린핑크속지글꼴속지종류'.includes(query));if(!block.hidden)$('settings-empty').hidden=true});$('na-edit-cover').onclick=()=>open(current());for(const [id,k] of [['na-font','interior'],['na-paper','paper']])$(id).addEventListener('change',e=>{let name=current();if(!name)return;let v=get(name);v[k]=e.target.value;if(!save(name,v))showToast('디자인 저장에 실패했어요');apply()});
const hero=q('#cover-screen .cover-inner');const book=document.createElement('div');book.className='na-intro-book';book.innerHTML=cover(normalize({design:7,name:'NOAH',color:'#324a3d'}),'N O T E');hero.prepend(book);
const create=document.createElement('button');create.type='button';create.id='na-create';create.textContent='공책 새로 만들기';$('rescue').before(create);create.addEventListener('click',()=>open());
const first=document.createElement('div');first.className='na-first';first.setAttribute('aria-hidden','true');first.innerHTML=[6,8,7].map(i=>cover(normalize({design:i,color:designs[i][1],name:' '}),' ')).join('')+'<b>내 공책</b>';create.before(first);
function decorate(){if(!$('subject-list'))return;for(const row of document.querySelectorAll('#subject-list .subject-row')){if(q('.na-book',row))continue;const n=row.dataset.name,v=get(n),old=q('.v-book',row);if(old){const holder=document.createElement('span');holder.className='na-shelf-cover';holder.innerHTML=cover(v,n);old.replaceWith(holder)}const label=q('.subject-row-name',row);if(label)label.textContent=v.name||n} }
new MutationObserver(decorate).observe($('subject-list'),{childList:true,subtree:true});decorate();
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
function layout(){const val=page().value.layout||drafts.get('pref:'+mode)?.value.layout||data.studyDiary?.['pref:'+mode]?.layout;return ['A','B','C'].includes(val)?val:'A';}
function tape(v){const p=patterns[v.pattern]?v.pattern:'gingham',c=colors[v.color]||colors.sage;return '<i aria-hidden="true" class="sd-tape '+p+'" style="--tape:'+c+'"></i>'}
function cards(label,content,v,extra=''){return '<section class="sd-card '+extra+'">'+tape(v)+'<h3>'+label+'</h3>'+content+'</section>';}
function tasks(v,label='할 일',filter=null){const all=array(v.tasks);const list=filter?all.filter(filter):all;return '<section class="sd-tasks"><h3>'+E(label)+'</h3>'+list.map(t=>'<div class="sd-task"><label><input type="checkbox" data-task="'+E(t.id)+'" '+(t.done?'checked':'')+'><span class="'+(t.done?'done':'')+'">'+E(t.title)+'</span></label>'+btn('task-remove','×','sd-remove','aria-label="할 일 삭제" data-id="'+E(t.id)+'"')+'</div>').join('')+'<form class="sd-add" data-form="task"><input aria-label="'+E(label)+' 추가" name="title" maxlength="180" placeholder="할 일 추가"><button type="submit" aria-label="할 일 추가">+</button></form></section>';}
function eventRows(v){return array(v.events).filter(t=>!t.routineId&&!t.routineSkip).map(t=>'<div class="sd-event"><span>'+E(t.day||(t.time&&t.duration? t.time+'–'+clock(timeMins(t.time)+Number(t.duration)):t.time)||'')+'</span><span>'+E(t.title)+'</span>'+btn('event-remove','×','sd-remove','aria-label="일정 삭제" data-id="'+E(t.id)+'"')+'</div>').join('')}
function addEvent(m){return '<form class="sd-add sd-add-event" data-form="event"><input name="when" '+(m==='day'?'type="time" aria-label="시간"':'type="date" aria-label="날짜" value="'+selected+'"')+' required><input name="title" aria-label="일정 내용" placeholder="일정 추가" maxlength="120" required><button type="submit">+</button></form>'}
function periodEvents(v){return eventRows(v)+addEvent(mode);}
function linkedEvents(d){return ['month','week'].flatMap(m=>array(record(m,d).events).filter(x=>x.day===d))}
function stats(d){const counts=Object.values(data.history?.[d]||{}).reduce((a,r)=>({done:a.done+(Number(r?.done)||0),correct:a.correct+(Number(r?.correct)||0)}),{done:0,correct:0});const minutes=Object.values(data.arkFocus||{}).filter(x=>x?.day===d).reduce((a,x)=>a+(Number(x.minutes)||0),0);return {...counts,minutes};}
function decorations(v,slot){return '<div class="sd-stamps" aria-label="스티커 '+(slot==='top'?'위':'아래')+'">'+array(v.stickers).filter(s=>s.slot===slot&&stamps[s.kind]).map(s=>'<span class="sd-stamp" style="--stamp:'+ (colors[s.color]||colors.sage)+'"><span>'+stamps[s.kind][0]+'</span><small>'+stamps[s.kind][1]+'</small>'+(decorate?btn('sticker-move','↕','sd-stamp-action','data-id="'+E(s.id)+'" aria-label="스티커 위치 이동"')+btn('sticker-remove','×','sd-stamp-action','data-id="'+E(s.id)+'" aria-label="스티커 제거"'):'')+'</span>').join('')+'</div>';}
function monthView(v,l){
 const first=month(selected),dt=date(first),offset=(dt.getDay()+6)%7,days=new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate();
 let html='<div class="sd-calendar">'+dayNames.map(x=>'<b>'+x+'</b>').join('');for(let i=0;i<offset;i++)html+='<span class="sd-blank"></span>';
 for(let i=1;i<=days;i++){const d=shift(first,i-1),r=record('day',d),events=[...array(v.events).filter(x=>x.day===d),...array(record('week',d).events).filter(x=>x.day===d),...effectiveEvents(d,r)],cnt=array(r.tasks).length;html+=btn('date',i,'sd-cell'+(d===selected?' selected':'')+(d===todayStr()?' today':''),'data-date="'+d+'" aria-label="'+d+' '+(events.length?'일정 '+events.length+'개':'')+'"').replace('</button>',events.slice(0,2).map(x=>'<small>'+E(x.title)+'</small>').join('')+(jrHas(data.journal?.[d])?'<small>✎ 기록</small>':'')+(cnt?'<i>'+array(r.tasks).filter(x=>x.done).length+'/'+cnt+'</i>':'')+'</button>');}
 html+='</div>';
 const goal=cards('월간 목표',tasks(v,'목표')+textarea('이달의 메모',v.memo,'data-field="memo"'),v,'sd-goals');
 const events=cards('시험 · 일정',periodEvents(v),v,'sd-events');
 const habit=cards('학습 습관',habitView(v,first,days),v,'sd-habits');
 return html+(l==='A'?goal+events:l==='B'?'<div class="sd-pair">'+goal+events+'</div>':habit+'<div class="sd-pair">'+goal+events+'</div>');
}
function habitView(v,start,count){const done=Array.from({length:count},(_,i)=>shift(start,i)).filter(d=>stats(d).done>0||stats(d).minutes>0).length;return '<div class="sd-habit-grid">'+Array.from({length:count},(_,i)=>{const d=shift(start,i),s=stats(d);return '<span class="'+(s.done||s.minutes?'marked':'')+'" title="'+d+'">'+(count>7?i+1:dayNames[i])+'</span>'}).join('')+'</div><small>학습 기록이 있는 날 '+done+'/'+count+'일</small>'}
function weekView(v,l){
 const first=week(selected),ds=Array.from({length:7},(_,i)=>shift(first,i));
 const rows=ds.map((d,i)=>{const r=record('day',d),ts=array(r.tasks),events=[...effectiveEvents(d,r),...linkedEvents(d)];return '<div class="sd-week-row">'+btn('date',dayNames[i]+' '+date(d).getDate(),'sd-week-day','data-date="'+d+'"')+'<div>'+ (ts.length?ts.slice(0,5).map(t=>'<div class="sd-week-task">'+(t.done?'✓':'□')+' '+E(t.title)+'</div>').join(''):'<small>계획 추가</small>')+(l==='C'&&r.memo?'<p>'+E(r.memo)+'</p>':'')+events.slice(0,2).map(x=>'<small>'+E(x.time||'')+' '+E(x.title)+'</small>').join('')+'</div></div>'}).join('');
 const blocks='<div class="sd-week-times"><div></div>'+ds.map((d,i)=>btn('date',dayNames[i]+' '+date(d).getDate(),'sd-time-day','data-date="'+d+'"')).join('')+Array.from({length:15},(_,i)=>{const h=String(i+8).padStart(2,'0');return '<span class="sd-hour">'+h+':00</span>'+ds.map(d=>'<button type="button" class="sd-time-cell" data-sd="date" data-date="'+d+'" aria-label="'+d+' '+h+'시">'+effectiveEvents(d).filter(t=>eventInHour(t,h)).map(t=>'<small>'+E(t.title)+'</small>').join('')+'</button>').join('')}).join('')+'</div>';
 const goal=cards('이번 주 목표',tasks(v,'목표')+periodEvents(v),v);
 const memo=cards('주간 회고',textarea('기록',v.memo,'data-field="memo"')+habitView(v,first,7),v);
 return l==='A'?goal+'<div class="sd-week-list">'+rows+'</div>'+memo:l==='B'?goal+blocks+memo:'<div class="sd-week-list diary">'+rows+'</div><div class="sd-pair">'+goal+memo+'</div>';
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
function routineForm(){if(!routineEdit)return '';const r=routineEdit;return '<form class="sd-routine-form" data-form="routine"><h3>'+(r.id?'루틴 수정':'새 루틴')+'</h3><label>이름<input name="title" required maxlength="80" value="'+E(r.title||'')+'" placeholder="예: 출근, 토익 공부"></label><div class="sd-routine-fields"><label>기본 시작<input type="time" name="time" required value="'+E(r.time||'09:00')+'"></label><label>소요 시간(분)<input type="number" name="duration" min="15" max="1440" step="15" required value="'+rDuration(r)+'"></label><label>종류<select name="kind">'+routineOptions(routineKinds,r.kind||'life')+'</select></label><label>색상<input name="color" type="color" value="'+E(r.color||'#dce4ec')+'"></label><label>무늬<select name="pattern">'+routineOptions(patterns,r.pattern||'gingham')+'</select></label><label>반복<select name="repeat">'+routineOptions({none:'직접 배치',daily:'매일',weekdays:'평일',weekends:'주말',custom:'요일 선택'},r.repeat||'none')+'</select></label></div><fieldset><legend>반복 요일 (요일 선택 시)</legend><div class="sd-routine-days">'+[1,2,3,4,5,6,0].map((n,i)=>'<label><input type="checkbox" name="days" value="'+n+'" '+(array(r.days).includes(n)?'checked':'')+'>'+dayNames[i]+'</label>').join('')+'</div></fieldset><label>프리셋 이름 (선택)<input name="preset" maxlength="40" value="'+E(r.preset||'')+'" placeholder="예: 출근하는 날"></label><label class="sd-rt-lock"><input type="checkbox" name="locked" '+(r.locked?'checked':'')+'> 시간 고정</label><div class="sd-controls">'+btn('routine-cancel','취소')+(r.id?btn('routine-delete','보관함에서 삭제'):'')+'<button type="submit" class="sd-primary">루틴 저장</button></div></form>';}
function routineShelf(){const list=routineList(),presets=[...new Set(list.map(r=>r.preset).filter(Boolean))];return '<section class="sd-routine-shelf"><div class="sd-rt-heading"><h3>루틴 보관함</h3>'+btn('routine-new','+ 루틴')+'</div><div class="sd-rt-tray">'+list.map(r=>'<div class="sd-rt-tile"'+routineStyle(r)+'><button type="button" class="sd-rt-grab" data-rt-drag="template" data-id="'+E(r.id)+'" data-sd="routine-select" aria-pressed="'+(routineSelected===r.id)+'">'+routineIcon(r)+' '+E(r.title)+'<small>'+rDuration(r)+'분'+(r.repeat!=='none'?' · 반복':'')+'</small></button>'+btn('routine-edit','⋯','sd-rt-edit','data-id="'+E(r.id)+'" aria-label="'+E(r.title)+' 수정"')+'</div>').join('')+'</div>'+(list.length?'<small>블록을 끌거나 눌러 시간표에 배치하세요.</small>':'<small>자주 하는 일을 등록하면 시간표에 붙일 수 있어요.</small>')+(presets.length?'<form data-form="routine-preset" class="sd-add"><select name="preset" aria-label="루틴 프리셋">'+presets.map(p=>'<option>'+E(p)+'</option>').join('')+'</select><button type="submit">오늘에 적용</button></form>':'')+routineForm()+'</section>';}
function timeline(v){const events=effectiveEvents(selected,v).filter(r=>Number.isFinite(timeMins(r.time))).sort((a,b)=>timeMins(a.time)-timeMins(b.time));const items=[];let group=[],end=0;function flush(){const lanes=[];for(const e of group){let i=lanes.findIndex(n=>n<=timeMins(e.time));if(i<0)i=lanes.length;lanes[i]=timeMins(e.time)+Math.max(15,Number(e.duration)||60);items.push({e,lane:i,group});}group.lanes=lanes.length;group=[];}for(const e of events){const start=timeMins(e.time);if(group.length&&start>=end){flush();end=0;}group.push(e);end=Math.max(end,start+Math.max(15,Number(e.duration)||60));}if(group.length)flush();
 const grid='<div class="sd-rt-clock">'+Array.from({length:24},(_,h)=>'<span style="top:'+h/24*100+'%">'+clock(h*60)+'</span>').join('')+'</div><div class="sd-rt-track" data-rt-track>'+Array.from({length:24},(_,h)=>'<button type="button" class="sd-rt-slot" data-sd="routine-slot" data-id="'+h*60+'" aria-label="'+clock(h*60)+' 배치"></button>').join('')+items.map(({e,lane,group})=>{const start=timeMins(e.time),dur=Math.min(1440-start,Math.max(15,Number(e.duration)||60));return '<div class="sd-rt-event '+(e.routineId?'routine':'manual')+'"'+routineStyle(e).replace('style="','style="--rt-top:'+start/1440*100+'%;--rt-height:'+dur/1440*100+'%;--rt-left:'+lane/group.lanes*100+'%;--rt-width:'+100/group.lanes+'%;')+'><button type="button" data-sd="routine-event" data-id="'+E(e.id)+'" '+(e.routineId&&!e.locked?'data-rt-drag="event"':'')+' class="sd-rt-event-title">'+(e.locked?'🔒 ':'')+E(e.title)+' <small>'+E(e.time)+'</small></button>'+(e.routineId&&!e.locked?'<button type="button" class="sd-rt-resize" data-rt-drag="resize" data-id="'+E(e.id)+'" aria-label="'+E(e.title)+' 시간 길이 조절"></button>':'')+'</div>';}).join('')+'</div>';
 return '<section class="sd-timeline"><h3>시간표</h3>'+routineShelf()+(routineSelected?'<form class="sd-add" data-form="routine-place"><input type="time" name="time" required value="'+E(routineList().find(r=>r.id===routineSelected)?.time||'09:00')+'"><button type="submit">선택 루틴 배치</button>'+btn('routine-deselect','취소')+'</form>':'')+'<div class="sd-rt-board">'+grid+'</div><div class="sd-rt-placed">'+events.filter(e=>e.routineId).map(e=>btn('routine-event',e.time+' · '+e.title+(e.locked?' · 고정':''),'','data-id="'+E(e.id)+'"')).join('')+'</div>'+eventRows(v)+addEvent('day')+'</section>';}
function routinePlace(r,minute,existing=null,resize=false){if(!r||!Number.isFinite(minute))return;let duration=resize?Math.max(15,Math.min(1440-timeMins(r.time),minute-timeMins(r.time))):rDuration(r);let start=resize?timeMins(r.time):minute;if(start<0||start+duration>1440){status='자정을 넘지 않게 시간을 선택해 주세요.';updateStatus();return;}if(effectiveEvents(selected).some(e=>e.id!==existing?.id&&Number.isFinite(timeMins(e.time))&&start<timeMins(e.time)+(Number(e.duration)||60)&&start+duration>timeMins(e.time))){status='이미 일정이 있는 시간이에요. 다른 시간을 선택해 주세요.';updateStatus();return;}
 const item=existing?{...existing,time:clock(start),duration}:instance(r,selected,clock(start));if(!existing){const base=effectiveEvents(selected).find(e=>e.id===item.id);if(base){status='이미 오늘에 배치된 루틴이에요.';updateStatus();return;}}planChange(key('day',selected),v=>{v.events=[...array(v.events).filter(e=>e.id!==item.id),item];});routineSelected=null;render();void save();}
function routineEventEdit(id){const r=effectiveEvents(selected).find(x=>x.id===id);if(!r)return;if(!r.routineId){status='일반 일정은 아래 일정 목록에서 관리할 수 있어요.';updateStatus();return;}const old=host.querySelector('.sd-rt-instance');old?.remove();const el=document.createElement('form');el.className='sd-routine-form sd-rt-instance';el.dataset.form='routine-instance';el.dataset.id=id;el.innerHTML='<h3>'+E(r.title)+'</h3><label>시작 시간<input name="time" type="time" required value="'+E(r.time)+'" '+(r.locked?'disabled':'')+'></label><label>소요 시간 (분)<input name="duration" type="number" min="15" max="1440" step="15" required value="'+rDuration(r)+'" '+(r.locked?'disabled':'')+'></label><label class="sd-rt-lock"><input type="checkbox" name="locked" '+(r.locked?'checked':'')+'> 시간 고정</label><div class="sd-controls">'+btn('routine-event-cancel','취소')+btn('routine-event-remove','오늘만 제거','','data-id="'+E(id)+'"')+'<button type="submit" class="sd-primary">적용</button></div>';host.querySelector('.sd-routine-shelf').after(el);el.scrollIntoView({block:'nearest'});}
function routineClick(a,id){if(a==='routine-new'){routineEdit={};}else if(a==='routine-edit'){routineEdit={...routineList().find(r=>r.id===id)};}else if(a==='routine-cancel'){routineEdit=null;}else if(a==='routine-delete'){if(!routineEdit?.id)return; if(!confirm('보관함에서 삭제할까요? 이미 배치한 일정은 남겨 둡니다.'))return;const r=routineEdit;planChange('pref:routines',v=>v.events=array(v.events).filter(x=>x.id!==r.id));routineEdit=null;routineSelected=null;render();void save();return;}else if(a==='routine-select'){routineSelected=routineSelected===id?null:id;}else if(a==='routine-deselect'){routineSelected=null;}else if(a==='routine-slot'){if(routineSelected)routinePlace(routineList().find(r=>r.id===routineSelected),+id);return;}else if(a==='routine-event'){routineEventEdit(id);return;}else if(a==='routine-event-cancel'){host.querySelector('.sd-rt-instance')?.remove();return;}else if(a==='routine-event-remove'){const r=effectiveEvents(selected).find(x=>x.id===id);if(!r)return;if(r.locked){status='시간 고정을 먼저 해제해 주세요.';updateStatus();return;}planChange(key('day',selected),v=>v.events=[...array(v.events).filter(x=>x.id!==id),{...r,routineSkip:true}]);render();void save();return;}render();}
function routineSubmit(f,fd){const kind=f.dataset.form;if(kind==='routine'){const title=text(fd.get('title'),80).trim(),time=String(fd.get('time')),duration=Number(fd.get('duration')),repeat=String(fd.get('repeat')),days=fd.getAll('days').map(Number);if(!title||!Number.isFinite(timeMins(time))||duration<15||duration%15||timeMins(time)+duration>1440||(repeat==='custom'&&!days.length)){status='시간, 길이 및 반복 요일을 확인해 주세요.';updateStatus();return;}const r={id:routineEdit?.id||uid(),title,time,duration,repeat,days,since:routineEdit?.since||todayStr(),kind:String(fd.get('kind')),color:String(fd.get('color')),pattern:String(fd.get('pattern')),preset:text(fd.get('preset'),40).trim(),locked:fd.has('locked')};planChange('pref:routines',v=>v.events=[...array(v.events).filter(x=>x.id!==r.id),r]);routineEdit=null;render();void save();}else if(kind==='routine-place'){routinePlace(routineList().find(r=>r.id===routineSelected),timeMins(fd.get('time')));}else if(kind==='routine-preset'){let skipped=0;for(const r of routineList().filter(r=>r.preset===fd.get('preset'))){const x=instance(r,selected),start=timeMins(x.time);if(effectiveEvents(selected).some(e=>e.id===x.id||(Number.isFinite(timeMins(e.time))&&start<timeMins(e.time)+(Number(e.duration)||60)&&start+x.duration>timeMins(e.time)))){skipped++;continue;}planChange(key('day',selected),v=>v.events=[...array(v.events).filter(e=>e.id!==x.id),x]);}render();void save();if(skipped)showToast('중복 또는 겹치는 루틴 '+skipped+'개는 건너뛰었어요.');}else if(kind==='routine-instance'){const r=effectiveEvents(selected).find(e=>e.id===f.dataset.id);if(!r)return;const locked=fd.has('locked'),start=r.locked?timeMins(r.time):timeMins(fd.get('time')),duration=r.locked?rDuration(r):Number(fd.get('duration'));if(!Number.isFinite(start)||duration<15||duration%15||start+duration>1440){status='시작 시간과 길이를 확인해 주세요.';updateStatus();return;}if((start!==timeMins(r.time)||duration!==rDuration(r))&&effectiveEvents(selected).some(e=>e.id!==r.id&&Number.isFinite(timeMins(e.time))&&start<timeMins(e.time)+(Number(e.duration)||60)&&start+duration>timeMins(e.time))){status='이미 일정이 있는 시간이에요.';updateStatus();return;}planChange(key('day',selected),v=>v.events=[...array(v.events).filter(e=>e.id!==r.id),{...r,time:clock(start),duration,locked}]);render();void save();}}
function routinePointer(e){const b=e.target.closest('[data-rt-drag]');if(!b||saving||e.button!==0)return;const {rtDrag:type,id}=b.dataset;let moved=false;const sx=e.clientX,sy=e.clientY;let ghost=null;const move=ev=>{if(!moved&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<8)return;if(!moved){moved=true;ghost=document.createElement('div');ghost.className='sd-rt-ghost';ghost.textContent=b.closest('.sd-rt-event')?.innerText||b.innerText;document.body.append(ghost);}ghost.style.left=ev.clientX+12+'px';ghost.style.top=ev.clientY-22+'px';const track=host.querySelector('[data-rt-track]');if(track){const rc=track.getBoundingClientRect();track.classList.toggle('drag-over',ev.clientX>=rc.left&&ev.clientX<=rc.right&&ev.clientY>=rc.top&&ev.clientY<=rc.bottom);}let sc=host.parentElement;while(sc&&sc.scrollHeight<=sc.clientHeight+2)sc=sc.parentElement;const delta=type!=='template'?0:ev.clientY>innerHeight-80?16:ev.clientY<80?-16:0;if(delta){if(sc)sc.scrollBy(0,delta);else window.scrollBy(0,delta);}};const finish=ev=>{document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',finish,true);document.removeEventListener('pointercancel',finish,true);ghost?.remove();const track=host.querySelector('[data-rt-track]');track?.classList.remove('drag-over');if(!moved||ev.type==='pointercancel'||!track)return;const rc=track.getBoundingClientRect();const minute=Math.max(0,Math.min(type==='resize'?1440:1425,Math.round((ev.clientY-rc.top)/rc.height*96)*15));b.addEventListener('click',x=>{x.preventDefault();x.stopPropagation();},{once:true,capture:true});if(ev.clientX<rc.left||ev.clientX>rc.right||ev.clientY<rc.top||ev.clientY>rc.bottom)return;if(type==='template')routinePlace(routineList().find(r=>r.id===id),minute);else {const r=effectiveEvents(selected).find(x=>x.id===id);if(r&&!r.locked)routinePlace(r,minute,r,type==='resize');}};try{b.setPointerCapture(e.pointerId);}catch(_){}document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',finish,true);document.addEventListener('pointercancel',finish,true);}

function oldJournal(){const entry=data.journal?.[selected],has=jrHas(entry);if(!has&&selected>todayStr())return '';return '<section class="sd-card sd-old-journal">'+(has?'<h3>기록</h3><div class="sd-old-text">'+E(entry.text||'')+'</div>'+(noteHasVisual(entry)?'<div class="nv" data-jd="'+selected+'"></div>':''):'')+(selected<=todayStr()?btn('legacy-edit',has?'기록 편집':'사진·손글씨 기록'):'')+'</section>'; }
/* 일간 · 공부 플래너 (v20261224-O)
   비어 있으면 물음 하나, 공부 중이면 지금 할 것 하나와 10분 표, 다 끝내면 한마디.
   화면만 새로 그린다. 할 일·일정·기록은 전과 같은 자리(studyDiary · arkFocus · journal)에서 읽고 쓴다. */
/* 과목마다 형광펜 한 자루 (v20261224-Q) */
const pens=['#ffb8a9','#a5dfbb','#a9cffa','#ffdf85','#cbbcf4','#9ddedb','#f8b6d0','#ffcd94'];
/* 플래너 버튼 (v20261224-S): 형광펜 자국 위에 작은 그림과 말. 주된 버튼은 'main'. */
const dpIcons={play:'<path d="M7 4.5v15l12-7.5z"/>',check:'<path d="m4.5 12.5 5 5 10-11"/>',pen:'<path d="m4 20 1-4.5L16 4.5l3.5 3.5L8.500 19zM14 6.500l3.500 3.500"/>',plan:'<path d="M4 6h10M4 12h7M4 18h5M18.500 9v9m-4.500-4.500h9"/>',photo:'<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>'};
const dpBtn=(action,label,icon,cls='',extra='')=>'<button type="button" class="dp-btn '+cls+'" data-sd="'+action+'" '+extra+'><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+dpIcons[icon]+'</svg>'+E(label)+'</button>';
let plannerWrite=null,justDone=null;const plannerOpen=new Set();
const subjectOf=title=>String(title||'').split(' · ')[0].trim();
/* 과목 색: 공책에 처음 나온 순서대로 하나씩. 공책에 없는 이름은 글자로 정해서 어느 날에 봐도 같다. */
function subjectPens(){const names=[...new Set([...array(data.questions),...array(data.notes)].map(x=>x?.part).filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))];return new Map(names.map((n,i)=>[n,pens[i%pens.length]]));}
function penOf(title,map=subjectPens()){const n=subjectOf(title);return map.get(n)||pens[[...n].reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,7)%pens.length];}
const spanText=n=>n>=60?Math.floor(n/60)+'시간'+(n%60?' '+n%60+'분':''):n+'분';
/* 집중 타이머가 남긴 시작·끝 시각. 시각 없이 분만 남은 예전 기록은 합계에만 넣는다. */
function studySpans(d){const from=new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10)).getTime();return Object.values(data.arkFocus||{}).flatMap(x=>array(x?.spans)).filter(x=>Array.isArray(x)&&Number.isFinite(x[0])&&Number.isFinite(x[1])).map(([a,b])=>[Math.max(0,(a-from)/60000),Math.min(1440,(b-from)/60000)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);}
function plannerTasks(v){const map=subjectPens(),ev=effectiveEvents(selected,v);return array(v.tasks).map(t=>{t={...t,title:String(t.title??'')};const e=ev.find(x=>x.title===t.title&&Number.isFinite(timeMins(x.time))),start=e?timeMins(e.time):NaN;return {...t,start,end:start+(Number(e?.duration)||60),pen:penOf(t.title,map)};});}
const plannerEmpty=(v,s)=>!array(v.tasks).length&&!array(v.events).some(e=>!e.routineSkip)&&!linkedEvents(selected).length&&!s.minutes&&!String(v.goal||'').trim()&&!String(v.memo||'').trim()&&!Number(v.minutes)&&!Number(v.mood)&&!jrHas(data.journal?.[selected]);
function plannerNow(v){
 const left=plannerTasks(v).filter(t=>!t.done),today=selected===todayStr();if(!left.length)return '';
 const d=new Date(),n=today?d.getHours()*60+d.getMinutes():-1,timed=left.filter(t=>Number.isFinite(t.start)).sort((a,b)=>a.start-b.start);
 const on=timed.find(t=>t.start<=n&&n<t.end),next=timed.find(t=>t.start>n),t=on||next||left.find(t=>!Number.isFinite(t.start))||timed[0];
 const past=selected<todayStr(),label=past?'못 끝낸 것':!today?'처음 할 것':on||!Number.isFinite(t.start)?'지금 할 것':next?'다음 할 것':'아직 남은 것';
 const [subject,...rest]=String(t.title).split(' · ');
 return '<section class="dp-now" style="--pen:'+t.pen+'">'+'<small>'+label+'</small><strong>'+E(rest.length?rest.join(' · '):subject)+'</strong><p>'+(rest.length?'<b>'+E(subject)+'</b>':'')+(Number.isFinite(t.start)?'<span>'+clock(t.start)+' – '+clock(Math.min(1439,t.end))+'</span>':'')+'</p><div class="dp-acts">'+(today?dpBtn('planner-timer','타이머 열기','play','main'):'')+dpBtn('planner-done','다 했어요','check','','data-id="'+E(t.id)+'"')+'</div></section>';
}
function plannerGrid(v,s){
 const map=subjectPens(),plans=effectiveEvents(selected,v).filter(e=>Number.isFinite(timeMins(e.time))).map(e=>({title:e.title,a:timeMins(e.time),b:Math.min(1440,timeMins(e.time)+Math.max(10,Number(e.duration)||60)),pen:e.routineId&&/^#[0-9a-f]{6}$/i.test(e.color||'')?'color-mix(in srgb,'+e.color+' 65%,#6b675c)':penOf(e.title,map)})).sort((a,b)=>a.a-b.a);
 const spans=studySpans(selected).map(([a,b])=>({a,b,pen:plans.map(p=>[Math.min(b,p.b)-Math.max(a,p.a),p.pen]).filter(x=>x[0]>0).sort((x,y)=>y[0]-x[0])[0]?.[1]||'#77746a'}));
 const all=[...plans,...spans];let from=all.length?Math.floor(Math.min(...all.map(x=>x.a))/60):9,to=all.length?Math.ceil(Math.max(...all.map(x=>x.b))/60):15;
 while(to-from<6){if(to<24)to++;else from--;}
 const cut=(x,h,cls)=>{const a=Math.max(x.a,h*60),b=Math.min(x.b,h*60+60);return b>a?'<i class="'+cls+'" style="--pen:'+x.pen+';left:'+((a-h*60)/60*100).toFixed(2)+'%;width:'+((b-a)/60*100).toFixed(2)+'%"></i>':'';};
 const known=Math.round(spans.reduce((n,x)=>n+x.b-x.a,0)),label='10분 표. 계획 '+(plans.map(p=>clock(p.a)+' '+p.title).join(', ')||'없음')+'. 공부한 시간 '+spanText(s.minutes)+'.';
 /* 이름은 계획마다 한 번, 가장 넓은 칸에 적는다 */
 const names=plans.map(x=>{let at=-1,w=0;for(let h=from;h<to;h++){const n=Math.min(x.b,h*60+60)-Math.max(x.a,h*60);if(n>w){w=n;at=h;}}return {...x,at,w};});
 const name=(x,h)=>{const a=Math.max(x.a,h*60)-h*60;return x.at===h&&x.w>=20?'<em style="left:'+(a/60*100).toFixed(2)+'%;width:'+(x.w/60*100).toFixed(2)+'%">'+E(x.title.split(' · ').slice(-1)[0])+'</em>':'';};
 const goal=Math.max(0,Number(v.minutes)||0),busy=h=>all.some(x=>x.a<h*60+60&&x.b>h*60);
 return '<section class="dp-grid"><div class="dp-head"><h3>시간표</h3><span class="dp-total"><b>'+spanText(s.minutes)+'</b> 공부'+(goal?' / 목표 '+spanText(goal):'')+(s.done?' · 복습 '+s.done+'문제':'')+'</span></div><div role="img" aria-label="'+E(label)+'">'+Array.from({length:to-from},(_,i)=>{const h=from+i;return '<div class="dp-hour'+(busy(h)?'':' free')+'"><span>'+h+'</span><div>'+plans.map(x=>cut(x,h,'plan')).join('')+spans.map(x=>cut(x,h,'real')).join('')+names.map(x=>name(x,h)).join('')+'</div></div>';}).join('')+'</div><p class="dp-key"><span><i class="plan"></i>계획</span><span><i class="real"></i>공부한 시간</span></p>'+(s.minutes-known>1?'<small>시각을 모르는 '+spanText(s.minutes-known)+'은 합계에만 있어요.</small>':'')+'</section>';
}
function plannerList(v){const list=plannerTasks(v);return '<section class="dp-list"><div class="dp-head"><h3>할 일</h3>'+(list.length?'<span>'+list.length+'개 중 '+list.filter(t=>t.done).length+'개 끝</span>':'')+'</div>'+list.map(t=>'<div class="sd-task" style="--pen:'+t.pen+'"><label><input type="checkbox" data-task="'+E(t.id)+'" '+(t.done?'checked':'')+'><span><span class="'+(t.done?'done':'')+(t.id===justDone?.id&&Date.now()-justDone.at<600?' fresh" style="animation-delay:-'+(Date.now()-justDone.at)+'ms':'')+'">'+(t.title.includes(' · ')?'<b>'+E(subjectOf(t.title))+'</b>'+E(t.title.split(' · ').slice(1).join(' · ')):E(t.title))+'</span></span></label>'+'<label class="dp-time'+(Number.isFinite(t.start)?'':' none')+'"><span>'+(Number.isFinite(t.start)?clock(t.start):'시각')+'</span><input type="time" data-task-time="'+E(t.id)+'" aria-label="'+E(t.title)+' 시작 시각" value="'+(Number.isFinite(t.start)?clock(t.start):'')+'"></label>'+btn('task-remove','×','sd-remove','aria-label="할 일 삭제" data-id="'+E(t.id)+'"')+'</div>').join('')+'<form class="sd-add" data-form="task"><input aria-label="할 일 추가" name="title" maxlength="180" placeholder="할 일 추가"><button type="submit" aria-label="할 일 추가">+</button></form></section>';}
/* 필름에는 이날 일지에 이미 넣어 둔 사진·손글씨만 건다. 없으면 필름도 없다. */
function plannerFilm(){const j=data.journal?.[selected],visual=!!j&&noteHasVisual(j),words=String(j?.text||'').trim(),can=selected<=todayStr();if(!visual&&!words)return can?'<div class="dp-photo">'+dpBtn('legacy-edit','사진·손글씨 남기기','photo')+'</div>':'';return '<section class="sd-old-journal dp-keep">'+(visual?'<h3>'+(selected===todayStr()?'오늘의 필름':'이날의 필름')+'</h3><div class="dp-film"><div class="nv" data-jd="'+selected+'"></div></div>':'<h3>기록</h3>')+(words?'<div class="sd-old-text">'+E(j.text)+'</div>':'')+(can?dpBtn('legacy-edit','기록 편집','pen'):'')+'</section>';}
const plannerFold=(id,label,html)=>'<details class="dp-fold" data-fold="'+id+'" '+(plannerOpen.has(id)?'open':'')+'><summary>'+label+'</summary>'+html+'</details>';
/* 공부 시작 알람 (v20261224-R). 이 기기에만 켜진다. 앞으로 7일의 시작 시각을 서버에 맡기고, 서버가 그 시각에 푸시로 알린다.
   공책마다 따로 모아 두었다가 합쳐 보내서, 다른 공책을 열어도 먼저 정한 알람이 사라지지 않는다. */
const ALARM_KEY='noah-note-alarm',alarmLeads={0:'정각에',5:'5분 전',10:'10분 전',30:'30분 전'};
let alarmNote='',alarmBusy=false,alarmAgain=false;
function alarmState(){try{const s=JSON.parse(localStorage.getItem(ALARM_KEY)||'null');return s&&typeof s==='object'?{lead:0,books:{},...s}:{on:false,lead:0,books:{}};}catch(_){return {on:false,lead:0,books:{}};}}
function alarmStore(s){try{localStorage.setItem(ALARM_KEY,JSON.stringify(s));}catch(_){}}
function alarmItems(now=Date.now()){
 const out=new Map();
 for(let i=0;i<7;i++){const d=shift(todayStr(),i),v=record('day',d),done=new Set(array(v.tasks).filter(t=>t.done).map(t=>t.title));
  for(const e of effectiveEvents(d,v)){const m=timeMins(e.time);if(!Number.isFinite(m)||done.has(e.title)||(e.routineId&&e.kind!=='study'))continue;
   const at=date(d).setHours(0,m,0,0);if(at<=now)continue;const x=out.get(at)||{start:at,titles:[]};x.titles.push(text(String(e.title??''),40));out.set(at,x);}}
 return [...out.values()].sort((a,b)=>a.start-b.start).slice(0,40);
}
async function alarmSync(){
 const s=alarmState();if(!s.on||!currentSubject)return;if(alarmBusy){alarmAgain=true;return;}
 alarmBusy=true;
 try{
  const known=typeof allSubjects==='object'&&allSubjects?new Set([...Object.keys(allSubjects),currentSubject]):null;
  s.books[currentSubject]=alarmItems();for(const k of Object.keys(s.books))if(known&&!known.has(k))delete s.books[k];
  const now=Date.now(),lead=Number(s.lead)||0,items=Object.values(s.books).flat().map(x=>({at:x.start-lead*60000,text:clock(new Date(x.start).getHours()*60+new Date(x.start).getMinutes())+' '+x.titles.join(', ')})).filter(x=>x.at>now).sort((a,b)=>a.at-b.at).slice(0,60);
  const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
  if(!sub||Notification.permission!=='granted'){alarmStore({...s,on:false,sent:''});alarmNote='폰에서 알림이 꺼져 있어서 알람도 꺼졌어요.';return;}
  const sent=JSON.stringify([sub.endpoint,items]);if(sent===s.sent)return;
  const r=await fetch('/api/alarm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'set',id:pushId(),sub:sub.toJSON(),items})});
  if(!r.ok)throw new Error();
  if(alarmState().on)alarmStore({...s,lead:alarmState().lead,sent});alarmNote='';
 }catch(_){alarmNote='알람을 아직 맡기지 못했어요. 인터넷에 연결되면 다시 시도해요.';}
 finally{alarmBusy=false;const el=host?.querySelector('.dp-alarm small');if(el)el.textContent=alarmText();const sw=host?.querySelector('[data-sd=alarm]');if(sw)sw.setAttribute('aria-checked',String(!!alarmState().on));if(alarmAgain){alarmAgain=false;void alarmSync();}}
}
async function alarmToggle(){
 const s=alarmState();alarmNote='';
 if(s.on){alarmStore({...s,on:false,books:{},sent:''});render();try{const r=await fetch('/api/alarm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'off',id:pushId()})});if(!r.ok)throw new Error();}catch(_){alarmStore({...alarmState(),on:true});alarmNote='알람을 끄지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';render();}return;}
 try{await pushSubscribe();alarmStore({...s,on:true,sent:''});render();await alarmSync();}
 catch(e){alarmNote=e?.message||'알람을 켜지 못했어요.';render();}
}
function alarmText(){
 if(alarmNote)return alarmNote;const s=alarmState();if(!s.on)return '정한 시각이 되면 폰으로 알려 드려요.';
 const lead=(Number(s.lead)||0)*60000,next=alarmItems().find(x=>x.start-lead>Date.now());if(!next)return '할 일에 시각을 정하면 알려 드려요.';
 const at=new Date(next.start-lead),d=dstr(at);return '다음 알람 '+(d===todayStr()?'오늘':d===shift(todayStr(),1)?'내일':(at.getMonth()+1)+'월 '+at.getDate()+'일')+' '+clock(at.getHours()*60+at.getMinutes());
}
function alarmRow(v){
 if(!array(v.tasks).length)return '';const s=alarmState();
 return '<section class="dp-alarm"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20a2 2 0 0 0 4 0"/></svg><div><b>공부 시작 알람</b><small role="status">'+E(alarmText())+'</small>'+(s.on?'<select data-alarm-lead aria-label="언제 알릴까요">'+Object.entries(alarmLeads).map(([k,n])=>'<option value="'+k+'"'+(Number(k)===Number(s.lead)?' selected':'')+'>'+n+'</option>').join('')+'</select>':'')+'</div><button type="button" role="switch" class="dp-switch" data-sd="alarm" aria-checked="'+!!s.on+'" aria-label="공부 시작 알람"></button></section>';
}
/* 할 일에 시작 시각을 정하면 같은 이름의 일정으로 적는다. 시간표·10분 표·알람이 모두 그 일정을 본다. */
function setTaskTime(id,time){change(v=>{
 const t=array(v.tasks).find(x=>x.id===id);if(!t)return;const e=effectiveEvents(selected,v).find(x=>x.title===t.title&&Number.isFinite(timeMins(x.time)));
 if(!time){if(e&&!e.routineId)v.events=array(v.events).filter(x=>x.id!==e.id);return;}
 if(e){v.events=[...array(v.events).filter(x=>x.id!==e.id),{...e,time}];return;}
 const m=/(\d+)\s*분/.exec(t.title);v.events=[...array(v.events),{id:uid(),title:t.title,time,duration:Math.max(10,Math.min(1440-timeMins(time),m?Number(m[1]):60))}];
});}
let timeSave=0;const timeLater=ms=>{clearTimeout(timeSave);timeSave=setTimeout(()=>{if(!dirty||!host?.isConnected)return;if(saving){timeLater(400);return;}void save();},ms);};
function plannerView(v,s,time,extra){
 const today=selected===todayStr(),past=selected<todayStr();
 if(plannerEmpty(v,s)&&plannerWrite!==selected&&!routineEdit)return wizard?'':'<section class="dp-ask"><strong>'+(past?'이날은 적어 둔 게 없어요':(today?'오늘':'이날')+' 뭐 할지<br>제가 짜 볼까요?')+'</strong><p>'+(past?'그날 한 것을 지금 적어 둘 수도 있어요.':'몇 가지만 고르면 할 일과 시간을 채워 드려요.')+'</p><div>'+(past?'':dpBtn('wizard','좋아요, 짜 주세요','plan','main'))+dpBtn('planner-write',past?'적어 두기':'직접 적을게요','pen')+'</div></section>';
 const list=array(v.tasks),finished=list.length>0&&list.every(t=>t.done),memo=String(v.memo||'');
 const head=finished?'<section class="dp-finish"><strong>'+(today?'오늘':'이날')+' 할 일, <span>다 했어요</span></strong><p><span>할 일 '+list.length+'개</span>'+(s.minutes?'<span>공부 '+spanText(s.minutes)+'</span>':'')+(s.done?'<span>복습 '+s.done+'문제</span>':'')+'</p></section>':plannerNow(v);
 const links=linkedEvents(selected);
 return (links.length?'<p class="dp-links">'+links.map(x=>'<span>'+E(x.title)+'</span>').join('')+'</p>':'')+head+plannerGrid(v,s)+plannerList(v)+(past?'':alarmRow(v))+plannerFilm()+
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
const focusNames={review:'복습',vocab:'단어 암기',questions:'문제 풀이',notes:'개념 정리',mixed:'균형 학습'};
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
  {id:'start',q:'몇 시부터 공부할까요?',opt:[['08:00','아침 8시'],['10:00','오전 10시'],['14:00','오후 2시'],['18:00','저녁 6시'],['20:00','저녁 8시'],['flex','시간은 유동적으로']]},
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
 const names={review:['밀린 복습','오답 다시 풀기'],vocab:['단어 암기','뜻 가리고 확인'],questions:['문제 풀이','오답 원인 정리'],notes:['핵심 개념 정리','개념 예제 확인'],mixed:['단어 · 개념 복습','문제 풀이 · 오답 정리']};
 const ratio=a.pace==='light'?.55:a.pace==='focus'?.75:.65,main=Math.max(5,Math.round(mins*ratio/5)*5),rest=mins-main;
 const exam=a.exam&&typeof a.exam==='object'?a.exam:null,days=[];
 const begin=scope==='day'?first:(first<todayStr()?todayStr():first);
 const cutoff=scope!=='day'&&exam&&exam.day<=end?shift(exam.day,-1):end;
 for(let d=begin,i=0;d<=cutoff&&i<32;d=shift(d,1),i++){
  const wd=date(d).getDay(),rule=a.days||'daily';if(scope!=='day'&&((rule==='weekdays'&&(wd===0||wd===6))||(rule==='weekends'&&wd!==0&&wd!==6)||(rule==='alternate'&&i%2)))continue;
  const existing=record('day',d),titles=names[focus].map((n,j)=>topic+' · '+n+' '+(j?rest:main)+'분'),dur=[main,rest];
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
function pushTask(v,title){if(!array(v.tasks).some(t=>t.title===title))v.tasks=[...array(v.tasks),{id:uid(),title,done:false}];}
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
function decorateHtml(v){return !decorate?'':'<section class="sd-custom"><h3>꾸미기</h3><label>테이프 무늬 <select data-custom="pattern">'+Object.entries(patterns).map(([k,n])=>'<option value="'+k+'" '+((v.pattern||'gingham')===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label><div class="sd-swatches">'+Object.entries(colors).map(([k,c])=>btn('color','', 'sd-swatch', 'data-id="'+k+'" style="--swatch:'+c+'" aria-label="'+k+' 색상" aria-pressed="'+((v.color||'sage')===k)+'"')).join('')+'</div><div class="sd-sticker-palette">'+Object.entries(stamps).map(([k,s])=>btn('sticker',s.join(' '),'','data-id="'+k+'"')).join('')+'</div><small>붙인 스티커는 ↕로 위·아래를 이동하고 ×로 지울 수 있어요.</small></section>'}
function diaryTools(){
 const icon=(action,label,expanded,shape)=>'<button type="button" class="sd-icon-tool" data-sd="'+action+'" aria-label="'+label+'" title="'+label+'" aria-expanded="'+expanded+'"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shape+'</svg></button>';
 return '<div class="sd-icon-tools" role="group" aria-label="일지 도구">'+icon('layout','속지 선택 · 꾸미기',layoutPicker,'<path d="M4 4h11a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM7 4v16M10 9h4M10 13h3"/><path d="m20 3 .7 2.3L23 6l-2.3.7L20 9l-.7-2.3L17 6l2.3-.7z"/>')+icon('wizard','계획 함께 만들기',!!wizard,'<rect x="4" y="5" width="15" height="16" rx="2"/><path d="M8 3v4m7-4v4M4 10h15m-11 5 2 2 4-4m4-10 1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>')+'</div>';
}
function diaryCustomizer(v,l){return !layoutPicker?'':'<section class="sd-customizer" aria-label="속지 선택 및 꾸미기"><div class="sd-wiz-head"><b>속지 선택 · 꾸미기</b>'+btn('layout','닫기')+'</div><h3>속지 선택</h3><div class="sd-layouts">'+['A','B','C'].map((x,i)=>btn('layout-select',modes[mode][i+1],'sd-layout-card '+x,'data-id="'+x+'" aria-pressed="'+(l===x)+'"')).join('')+'</div>'+decorateHtml(v)+'</section>';}
/* 제목은 펜글씨(나눔손글씨 펜), 본문은 고운돋움. 일간 플래너를 처음 열 때만 받는다. 못 받으면 원래 글씨로 보인다. */
function plannerFonts(){if(document.getElementById('dp-fonts'))return;const l=document.createElement('link');l.id='dp-fonts';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Nanum+Pen+Script&display=swap';document.head.append(l);}
function render(){
 if(!host||!host.isConnected)return;
 if(planner())plannerFonts();
 legacy.hidden=true;legacy.style.display='none';
 const plan=planner();let header=(plan?'<div class="dp-top">'+diaryTools():'')+'<div class="sd-nav" role="group" aria-label="일지 속지">'+['day','week','month'].map(k=>btn('mode',modes[k][0][0],mode===k?'active':'','data-id="'+k+'" aria-label="'+modes[k][0]+'" aria-pressed="'+(mode===k)+'"')).join('')+'</div>'+(plan?'</div>':'');
 const v=page().value,l=layout(),title=mode==='month'?date(selected).getFullYear()+'년 '+(date(selected).getMonth()+1)+'월':mode==='week'?week(selected).slice(5).replace('-','.')+' – '+shift(week(selected),6).slice(5).replace('-','.'):(date(selected).getMonth()+1)+'월 '+date(selected).getDate()+'일 '+dayNames[(date(selected).getDay()+6)%7];
 host.innerHTML=header+
 '<article class="sd-paper '+mode+' layout-'+l+'" style="--diary-accent:'+ (colors[v.color]||colors.sage)+'"><div class="sd-pagehead">'+btn('prev','‹','','aria-label="이전 기간"')+(plan?'<label class="dp-date"><strong>'+title+'</strong><input type="date" aria-label="날짜 이동" data-date-select value="'+selected+'"></label>':'<strong>'+title+'</strong>')+btn('next','›','','aria-label="다음 기간"')+'</div>'+(plan?(selected===todayStr()?'':'<p class="dp-back">'+btn('today','오늘로 돌아가기')+'</p>'):'<div class="sd-date-tools">'+btn('today','오늘')+'<input type="date" aria-label="날짜 이동" data-date-select value="'+selected+'">'+diaryTools()+'</div>')+diaryCustomizer(v,l)+wizardHtml()+decorations(v,'top')+(mode==='month'?monthView(v,l):mode==='week'?weekView(v,l):dayView(v,l))+(mode==='day'&&l!=='A'?oldJournal():'')+decorations(v,'bottom')+'</article><div class="sd-savebar"><span id="sd-status" role="status"></span>'+btn('save','저장하기','sd-primary')+'</div>';
 if(mode==='day'){hydrateNV(host);host.querySelectorAll('.sd-old-journal .nv[data-jd]').forEach(el=>el.addEventListener('click',()=>zvOpen('jr:'+selected)));}updateStatus();if(saving)host.querySelectorAll('button,input,textarea,select').forEach(el=>el.disabled=true);
}
const planner=()=>mode==='day'&&layout()==='A';
function setMode(next){mode=next;routineEdit=routineSelected=null;layoutPicker=decorate=false;wizard=null;render();}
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
function click(e){const pick=e.target.closest('.dp-date input,.dp-time input');if(pick){try{pick.showPicker();}catch(_){}return;}const b=e.target.closest('[data-sd]');if(!b||saving)return;const a=b.dataset.sd,id=b.dataset.id;
 if(a==='legacy-edit'){if(selected<=todayStr()&&!NEJ.on){jrDate=selected;jrMonth=selected.slice(0,7);jrOpenEditor();}return;}
 if(a.startsWith('routine-')){routineClick(a,id);return;}
 if(a==='mode'){setMode(id);return;}
 if(a==='save'){void save();return;}
 if(a==='planner-timer'){window.Ark?.focus();return;}
 if(a==='alarm'){void alarmToggle();return;}
 if(a==='planner-write'){plannerWrite=selected;render();host.querySelector('.dp-list input[name=title]')?.focus();return;}
 if(a==='planner-done'){change(v=>v.tasks=array(v.tasks).map(x=>x.id===id?{...x,done:true}:x));render();void save();return;}
 if(a==='layout'){layoutPicker=!layoutPicker;decorate=layoutPicker;if(layoutPicker)wizard=null;}
 else if(a==='layout-select'){setLayout(id);layoutPicker=decorate=false;}
 else if(a==='wizard'){layoutPicker=decorate=false;wizard=wizard?null:{step:0,answers:{},scope:mode,day:selected};}
 else if(a==='wizard-close'){wizard=null;}
 else if(a==='wizard-back'){wizard.step=Math.max(0,wizard.step-1);}
 else if(a==='wizard-answer'){const q=wizardQuestions(wizard)[wizard.step];if(q.id==='scope')wizard.scope=id;wizard.answers[q.id]=q.id==='topic'&&id!=='all'?q.topics[Number(id.slice(1))]:q.id==='exam'?null:id;wizard.step++;}
 else if(a==='wizard-apply'){const p=makePlan(wizard);if(!p.days.length)return;applyPlan(p);mode=wizard.scope;selected=p.days[0].day;wizard=null;render();void save();return;}
 else if(a==='today'){selected=todayStr();}
 else if(a==='date'){selected=b.dataset.date;setMode('day');return;}
 else if(a==='prev'||a==='next'){const n=a==='prev'?-1:1;if(mode==='month'){const d=date(month(selected));d.setMonth(d.getMonth()+n);selected=dstr(d);}else selected=shift(selected,n*(mode==='week'?7:1));}
 else if(a==='color'){change(v=>v.color=id);}
 else if(a==='sticker'){if(array(page().value.stickers).length>=16){status='한 페이지에 스티커는 최대 16개예요.';updateStatus();return;}change(v=>{v.stickers=[...array(v.stickers),{id:uid(),kind:id,slot:'top',color:v.color||'sage'}]});}
 else if(a==='sticker-remove'){change(v=>v.stickers=array(v.stickers).filter(x=>x.id!==id));}
 else if(a==='sticker-move'){change(v=>v.stickers=array(v.stickers).map(x=>x.id===id?{...x,slot:x.slot==='top'?'bottom':'top'}:x));}
 else if(a==='task-remove'){change(v=>v.tasks=array(v.tasks).filter(x=>x.id!==id));if(planner()){render();void save();return;}}
 else if(a==='event-remove'){change(v=>v.events=array(v.events).filter(x=>x.id!==id));}
 else if(a==='mood'){change(v=>v.mood=Number(id));}
 render();
}
function input(e){if(saving)return;const el=e.target;if(el.dataset.field){const k=el.dataset.field;change(v=>v[k]=k==='minutes'?Math.min(1440,Math.max(0,Number(el.value)||0)):el.value);}}
function changed(e){if(saving)return;const el=e.target;if(el.dataset.dateSelect!==undefined){if(/^\d{4}-\d{2}-\d{2}$/.test(el.value)){selected=el.value;render();}}else if(el.dataset.taskTime){if(el.value&&!Number.isFinite(timeMins(el.value)))return;setTaskTime(el.dataset.taskTime,el.value);const s=el.parentElement.querySelector('span');s.textContent=el.value||'시각';s.parentElement.classList.toggle('none',!el.value);timeLater(2500);}else if(el.dataset.alarmLead!==undefined){alarmNote='';alarmStore({...alarmState(),lead:Number(el.value)||0});render();void alarmSync();}else if(el.dataset.custom){change(v=>v[el.dataset.custom]=el.value);render();}else if(el.dataset.task){change(v=>v.tasks=array(v.tasks).map(x=>x.id===el.dataset.task?{...x,done:el.checked}:x));justDone=el.checked?{id:el.dataset.task,at:Date.now()}:null;render();if(planner())void save();}}
function submit(e){const f=e.target;if(!f.dataset.form)return;e.preventDefault();if(saving)return;const fd=new FormData(f);if(f.dataset.form.startsWith('routine')){routineSubmit(f,fd);return;}if(f.dataset.form==='wizard-topic'){const topic=text(fd.get('topic'),80).trim();if(topic&&wizard){wizard.answers.topic=topic;wizard.step++;render();}return;}if(f.dataset.form==='wizard-exam'){const title=text(fd.get('title'),80).trim(),day=text(fd.get('day'),10);if(title&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&day>=todayStr()&&wizard){wizard.answers.exam={title,day};wizard.step++;render();}return;}const title=text(fd.get('title'),180).trim();if(!title)return;
 if(f.dataset.form==='task')change(v=>v.tasks=[...array(v.tasks),{id:uid(),title,done:false}]);
 else {const when=text(fd.get('when'),20);if(!when)return;change(v=>v.events=[...array(v.events),{id:uid(),title,...(mode==='day'?{time:when}:{day:when})}]);}render();if(planner())void save();
}
function mount(box){
 if(!box||!currentSubject)return;
 if(owner!==data||book!==currentSubject){owner=data;book=currentSubject;selected=todayStr();routineEdit=routineSelected=null;mode='day';plannerWrite=null;layoutPicker=decorate=false;wizard=null;drafts=bookDrafts.get(owner)||new Map();bookDrafts.set(owner,drafts);dirty=[...drafts.values()].some(x=>x.dirty);status=dirty?'저장 대기 중':'';}
 legacy=document.createElement('div');legacy.className='sd-legacy';while(box.firstChild)legacy.append(box.firstChild);
 host=document.createElement('div');host.id='study-diary';box.append(host,legacy);
 host.addEventListener('pointerdown',routinePointer);host.addEventListener('click',click);host.addEventListener('input',input);host.addEventListener('change',changed);host.addEventListener('submit',submit);host.addEventListener('focusout',e=>{if(e.target.dataset?.taskTime&&dirty)timeLater(250);});host.addEventListener('toggle',e=>{const id=e.target.dataset?.fold;if(id&&e.target.isConnected)plannerOpen[e.target.open?'add':'delete'](id);},true);render();void alarmSync();
}
const original=renderJournal;
renderJournal=function(){original();mount(document.getElementById('journal-area'));};
window.addEventListener('beforeunload',e=>{if(unsavedBooks.size){e.preventDefault();e.returnValue='';}});
setInterval(plannerTick,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dataReady&&host?.isConnected)void alarmSync();});
window.NoahDiary={alarmOn:()=>!!alarmState().on,refresh:()=>{if(host?.isConnected&&!saving&&!host.contains(document.activeElement))render();},key,week,month,makePlan,effectiveEvents,render:()=>renderJournal()};
})();
