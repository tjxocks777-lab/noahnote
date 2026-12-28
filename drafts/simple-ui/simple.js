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
/* 복습 */
function review(){
 const h=$('#cs-home');if(!h||$('#s-ways'))return;const b=el('<button type="button" class="s-more" id="s-ways"><u>다른 방법으로 공부하기</u></button>');h.after(b);
 b.onclick=()=>{const m=(k,i)=>{const e=$('#rv-modes [data-mode='+k+']');if(!e||e.hidden||e.style.display==='none'||e.disabled)return null;return[i,{quiz:'문제 풀이',test:'단어시험과 게임',blank:'빈칸 채우기',flash:'플래시 카드'}[k],'',press(e)];};
  const w=$('#rv-wrong');sheet('다른 방법으로 공부하기',[['range','범위 골라서','단원과 하루 양을 정해요',press('#cs-setup')],w&&!w.hidden?['wrong','틀린 문제만','',press(w),$('#rv-wrong-n')?.textContent+'개']:null,m('flash','flash'),m('test','game'),m('quiz','quiz'),m('blank','blank'),['exam','실전 모의고사','시간을 재고 풀어요',press('#v-exam')],$('#v-coach')?['coach','학습 코치','약한 곳을 알려 줘요',press('#v-coach')]:null]);};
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
