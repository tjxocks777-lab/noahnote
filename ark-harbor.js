/* ARK I · 학습 도구. Local features; no external AI or API calls. */
(function(){
 'use strict';
 const C=window.ArkHarborCore, A=window.ArkCore,P=window.NoahProCore, $=id=>document.getElementById(id), E=v=>escapeHtml(String(v??'')), Attr=v=>escapeAttr(String(v??'')), today=todayStr;
 const books=()=>allSubjects||{}, body=()=>$('v-body'), active=()=>!$('v-layer').hidden, root=()=>body().querySelector('.harbor');
 const wrap=h=>'<div class="ark-contents harbor">'+h+'</div>', card=h=>'<section class="ark-card harbor-card">'+h+'</section>';
 const show=(title,h,back)=>Voyage.modal(title,wrap(h),back), btn=(id,label,kind='')=>'<button type="button" class="ark-button '+kind+'" id="'+id+'">'+E(label)+'</button>';
 const click=(id,fn)=>{const x=$(id);if(x)x.onclick=fn;};
 function visual(parent,source){
   if(!parent||!source||!noteHasVisual(source))return;
   const el=document.createElement('div');el.className='nv harbor-visual';el._arkSource=source;parent.append(el);hydrateNV(parent);
 }
 const progress=(n,d)=>'<div class="ark-progress"><i style="width:'+Math.max(0,Math.min(100,d?100*n/d:0))+'%"></i></div>';
 const fmt=n=>Number(n||0).toLocaleString('ko-KR'), uid=()=>crypto.randomUUID?.()||'h-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 const get=(k)=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}, put=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const KEY='noah-ark-harbor-session-v1';
 function refreshAllUI(){
   try{if($('subject-picker').style.display!=='none')renderSubjectList();}catch(e){console.warn('harbor picker refresh',e);}
   try{if($('app-shell').style.display!=='none'&&currentSubject&&data===books()[currentSubject])renderReviewHome();}catch(e){console.warn('harbor review refresh',e);}
   window.Ark.refresh();
 }
 const options=(names,pick='')=>'<option value="">전체 공책</option>'+names.map(n=>'<option value="'+Attr(n)+'" '+(n===pick?'selected':'')+'>'+E(n)+'</option>').join('');
 const glyph={mission:'M4 12h16M12 4v16M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',insights:'M3 18h18M5 16V9m7 7V4m7 12v-5',cloze:'M4 5h16v14H4zM8 10h8m-8 4h3m3 0h3',backup:'M12 3l8 3v7c0 5-8 8-8 8s-8-3-8-8V6zM8 12l3 3 5-6'};
 const icon=k=>'<svg class="harbor-icon" aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyph[k]+'"/></svg>';
 const actions=[['mission','통합 복습','공책 통합 복습'],['search','통합 검색','문제 · 요점 · 개념 · 일지'],['insights','학습 분석','28일 기록 · 예정'],['cloze','원문 암기 카드','인터넷 없이 만들기'],['backup','안전한 보관함','백업 파일 점검']];
 function action(k,label,sub){return '<button class="harbor-action" type="button" data-harbor="'+k+'">'+icon(k)+'<span><b>'+label+'</b><small>'+sub+'</small></span><span class="harbor-chevron" aria-hidden="true">›</span></button>';}
 function dashboard(){
   const p=C.queue(books(),today(),15),s=sessionGet(),done=p.rows.reduce((n,r)=>n+r.done,0);
   return '<section class="harbor-dashboard"><div class="harbor-top"><div><h3>학습 도구</h3><small>오늘의 복습, 자료 탐색과 기록을 한곳에서.</small></div><span class="harbor-compass" aria-hidden="true">'+icon('mission')+'</span></div><button type="button" class="harbor-mission" data-harbor="mission"><div><small>'+(s?(s.cursor===s.items.length?'완료한 복습':'이어서 복습'):'오늘 통합 복습')+'</small><strong>'+(s?(s.cursor===s.items.length?s.results.length:s.items.length-s.cursor):p.available)+'<em>개</em></strong><span>'+(s?(s.cursor===s.items.length?'이번 학습 결과를 확인하세요':'저장된 학습 묶음 이어가기'):done?'오늘 '+fmt(done)+'개 학습 완료':'복습할 문제를 선택하세요')+'</span></div><span class="harbor-launch">'+(s?(s.cursor===s.items.length?'결과 보기':'이어서'):'시작')+' <span aria-hidden="true">›</span></span></button><div class="harbor-actions">'+actions.slice(1).map(x=>action(...x)).join('')+'</div></section>';
 }
 function bind(el){el?.querySelectorAll('[data-harbor]').forEach(b=>b.onclick=()=>dispatch(b.dataset.harbor));}
 function dispatch(k){if(!dataReady)return showToast('공책을 불러오는 중이에요.');if(k==='mission')return mission();if(k==='search')return search();if(k==='insights')return insights();if(k==='cloze')return cloze();if(k==='backup')return backup();}
 // Session only contains stable notebook and item IDs; grades are the original question records.
 function sessionGet(){const s=get(KEY);if(!s||s.day!==today()||typeof s.id!=='string'||!Array.isArray(s.items)||s.items.length>60||!Number.isInteger(s.cursor)||s.cursor<0||s.cursor>s.items.length||!Array.isArray(s.results)||s.results.length>s.items.length||s.items.some(x=>!x||typeof x.book!=='string'||!['string','number'].includes(typeof x.id))||s.results.some(x=>!x||typeof x.book!=='string'||!['string','number'].includes(typeof x.id)||typeof x.ok!=='boolean'))return null;return s;}
 function resolve(item){const book=Object.hasOwn(books(),item?.book)?books()[item.book]:null,q=book?.questions?.find(q=>q?.id===item.id);return {book,q};}
 let planPrefs={limit:15,scope:''};
 function mission(){
   const names=Object.keys(books()),s=sessionGet();
   show('통합 복습', '<div class="harbor-hero"><h2>통합 복습 계획</h2><p>이미 복습한 문제는 제외하고, 예정 복습과 오답을 우선해 오늘의 분량을 나눠요.</p></div>'+
     (s?card('<h3>진행 중인 복습</h3><p>'+s.cursor+' / '+s.items.length+'개 진행 · 정답 '+s.results.filter(x=>x.ok).length+'개</p>'+progress(s.cursor,s.items.length)+'<div class="ark-row">'+btn('h-resume',s.cursor>=s.items.length?'결과 확인':'이어서 학습','primary')+btn('h-end','이 묶음 종료')+'</div>'):'')+
     card('<h3>오늘의 분량 선택</h3><div class="ark-grid-two"><label>한 번에 풀 문제 수<select id="h-limit">'+[5,10,15,20,30,60].map(n=>'<option value="'+n+'" '+(n===planPrefs.limit?'selected':'')+'>'+n+'개</option>').join('')+'</select></label><label>학습 범위<select id="h-plan-scope">'+options(names,planPrefs.scope)+'</select></label></div><div id="h-plan-list"></div><div id="h-plan-status" role="status" class="ark-status"></div>'+btn('h-start','통합 복습 시작','primary')+'<p class="ark-hint">각 공책의 하루 한도와 많이 맞힌 문제 한도를 존중해요. 정답을 확인하고 직접 채점하면 기존 누적 학습 및 복습 일정에 실제 반영됩니다.</p>'));
   click('h-resume',()=>run(s));click('h-end',()=>showConfirmModal('현재 학습 묶음을 종료할까요? 이미 저장된 학습 기록은 그대로 유지됩니다.',()=>{put(KEY,null);mission();window.Ark.refresh();}));
   const lim=$('h-limit'),scope=$('h-plan-scope'),box=$('h-plan-list'),start=$('h-start');let plan;
   function draw(){planPrefs={limit:+lim.value,scope:scope.value};plan=C.queue(books(),today(),planPrefs.limit,planPrefs.scope?[planPrefs.scope]:null);
     const by=new Map();for(const item of plan.items){const x=by.get(item.book)||{n:0,why:{}};x.n++;x.why[item.reason]=(x.why[item.reason]||0)+1;by.set(item.book,x);}
     box.innerHTML='<div class="harbor-plan-summary"><strong>'+plan.items.length+'<small>개 배정</small></strong><div>가능한 복습 '+plan.available+'개<br><small>이번 묶음에 포함하지 않은 예정 항목 '+plan.deferred+'개</small></div></div>'+
       (plan.rows.length?plan.rows.map(r=>{const p=by.get(r.name);return '<div class="harbor-plan-row"><div><b>'+E(r.name)+'</b><small>'+fmt(r.done)+' / '+fmt(r.daily)+' 오늘 한도'+(r.auto?' (시험일 자동 배분)':'')+' · 예정 '+r.due+'개'+(r.exam!==null&&r.exam>=0?' · D-'+r.exam:'')+'</small>'+((p&&Object.keys(p.why).length)?'<small>'+Object.entries(p.why).map(([k,n])=>E(k)+' '+n).join(' · ')+'</small>':'')+'</div><strong>'+ (p?.n||0) +'개</strong></div>'}).join(''):'<p>먼저 공책과 문제를 추가해 주세요.</p>');
     start.disabled=!plan.items.length||!!s;
     $('h-plan-status').textContent=s?'진행 중인 학습을 먼저 끝내거나 종료해 주세요.':plan.items.length?'':'오늘 예정된 학습이 없거나 하루 한도를 채웠어요. 기존 공책에서 자유 학습을 할 수 있어요.';
   }
   lim.onchange=scope.onchange=draw;draw();
   start.onclick=()=>{if(!plan.items.length||sessionGet())return mission();const newSession={id:uid(),day:today(),createdAt:Date.now(),items:plan.items,cursor:0,results:[],skipped:0};
     if(!put(KEY,newSession)){$('h-plan-status').textContent='이 기기에 학습 묶음을 저장하지 못했어요.';return;}refreshAllUI();run(newSession);
   };
 }
 function sameSession(s){const current=sessionGet();return current?.id===s.id&&current.cursor===s.cursor;}
 function run(s){
   if(!s||s.day!==today())return mission();
   const disk=sessionGet();if(!disk||disk.id!==s.id)return mission();
   s=disk;
   // Skip items removed, moved, already graded today, or rescheduled elsewhere. Never make a duplicate record.
   let item,book,q;
   while(s.cursor<s.items.length){
     item=s.items[s.cursor];({book,q}=resolve(item));
     if(q&&C.canGrade(book,q,s.day))break;
     s.cursor++;s.skipped=(s.skipped||0)+1;
   }
   if(!put(KEY,s)){showToast('학습 묶음 저장 실패');return mission();}
   if(s.cursor>=s.items.length)return result(s);
   const current=q,questionSnapshot=JSON.stringify([q.question,q.answer,q.choices]),opts=Object.entries(q.choices||{}).filter(([k,v])=>['A','B','C','D','E'].includes(k)&&typeof v==='string'&&v.trim());
   const answer=String(q.answer||''),mc=opts.some(([k])=>k===answer.trim().toUpperCase()),reason=item.reason;
   const stale=!C.clozeCurrent(book,q);
   show('통합 복습',card('<div class="harbor-review-meta"><span>'+E(item.book)+' · '+E(q.part||'기타')+'</span><b>'+(s.cursor+1)+' / '+s.items.length+'</b></div>'+progress(s.cursor,s.items.length)+'<div class="harbor-tag">'+E(reason)+'</div><h2 class="harbor-review-question">'+E(q.question)+'</h2>'+(stale?'<p class="harbor-warning">이 원문 암기 카드는 원본 요점이 바뀌거나 삭제됐어요. 정답을 확인해 주세요.</p>':''))+
     (mc?'<div class="harbor-choices">'+opts.map(([k,v],i)=>'<button type="button" class="harbor-choice" data-h-choice="'+i+'"><b>'+k+'</b><span>'+E(v)+'</span></button>').join('')+'</div>':card('<label>먼저 머릿속으로 답을 떠올리거나 직접 적어 보세요<textarea id="h-answer-draft" rows="3" placeholder="나의 답 (저장하지 않음)"></textarea></label>'+btn('h-reveal','정답 확인','primary')))+
     '<div id="h-solution"></div><p class="ark-status" id="h-grade-status" role="status"></p><div class="ark-row">'+btn('h-skip','이 항목 건너뛰기')+btn('h-pause','잠시 중단')+'</div>',mission);
   const solution=$('h-solution'),status=$('h-grade-status'),started=performance.now();let busy=false,revealed=false;
   const answerText=mc?q.choices[answer.trim().toUpperCase()]:q.answer;
   function lockUI(disabled){body().querySelectorAll('[data-h-choice],#h-reveal,#h-yes,#h-no,#h-skip,#h-pause').forEach(el=>el.disabled=disabled);}
   function reveal(picked=null){
     if(revealed||busy)return;revealed=true;body().querySelectorAll('[data-h-choice],#h-reveal').forEach(el=>el.disabled=true);
     const ok=picked===null?null:picked===answer.trim().toUpperCase();
     const typed=$('h-answer-draft')?.value.trim()||'';
     solution.innerHTML=card('<div class="harbor-verdict '+(ok===false?'wrong':'')+'">'+(ok===null?'정답':ok?'정답이에요':'한 번 더 기억해요')+'</div>'+(typed?'<p class="ark-hint">내 답 · '+E(typed)+'</p>':'')+'<h2 class="harbor-review-question">'+E(answerText)+'</h2>'+(expText(q)?'<div class="ark-quote">'+E(expText(q))+'</div>':'')+'<div id="h-answer-visual"></div><p class="ark-hint">기존 복습 일정에 기록할까요? '+(ok===null?'직접 판단해 주세요.':'선택한 보기 기준으로 채점합니다.')+'</p>'+(ok===null?'<div class="ark-grid-two">'+btn('h-no','다시 볼래요')+btn('h-yes','기억했어요','primary')+'</div>':btn('h-yes','기록하고 계속','primary')));
     visual($('h-answer-visual'),q.exp||q);
     click('h-yes',()=>grade(ok??true,picked));click('h-no',()=>grade(false,picked));solution.scrollIntoView({block:'nearest'});
   }
   body().querySelectorAll('[data-h-choice]').forEach(b=>b.onclick=()=>{b.classList.add('picked');reveal(opts[+b.dataset.hChoice][0]);});
   click('h-reveal',()=>reveal());
   click('h-pause',mission);
   click('h-skip',()=>{if(busy)return;if(!sameSession(s))return mission();s.cursor++;s.skipped=(s.skipped||0)+1;if(put(KEY,s))run(s);else status.textContent='묶음 저장 실패';});
   async function grade(good,picked){
     if(busy)return;busy=true;lockUI(true);status.textContent='복습 기록을 저장하고 있어요…';
     const commit=async()=>{
       if(!sameSession(s)||today()!==s.day)return '새로운 학습 기록이 있어요. 통합 복습를 다시 열어 주세요.';
       const latest=resolve(item);if(latest.q!==current||latest.book!==book||!C.canGrade(book,current,s.day)||courseLast(current)>=s.day||JSON.stringify([current.question,current.answer,current.choices])!==questionSnapshot)return '다른 화면에서 문제가 바뀌었어요. 다시 열어 주세요.';
       if(loadFailed||storageBlocked||Rescue.lock())return '저장소를 확인하는 중이에요. 복구 상태를 먼저 확인해 주세요.';
       const oldQ=JSON.parse(JSON.stringify(current)),oldH=book.history,oldP=book.todayProgress,oldDaily=book.harborDaily;
       try{
         C.freezeDaily(book,s.day);
         if(!courseGrade(current,good,s.day,Date.now()))return '오늘 이미 학습한 문제예요.';
         const sec=mc&&!document.hidden?(performance.now()-started)/1000:0;
         coachRecord(current,s.day,good,sec,good?'':picked,book.questions);
         if(good){const exam=book.goal?.auto&&C.validDate(book.goal?.examDate)?Math.round((Date.parse(book.goal.examDate)-Date.parse(s.day))/86400000):null;coachSchedule(current,s.day,exam);}
         C.record(book,current,good,s.day);
         if(!await persistBlob())throw Error('저장에 실패했어요. 다시 시도할 수 있어요.');
       }catch(e){
         // Only restore this item's data. No other notebook is replaced.
         for(const k of Object.keys(current))if(!Object.hasOwn(oldQ,k))delete current[k];Object.assign(current,oldQ);
         if(oldH===undefined)delete book.history;else book.history=oldH;
         if(oldP===undefined)delete book.todayProgress;else book.todayProgress=oldP;
         if(oldDaily===undefined)delete book.harborDaily;else book.harborDaily=oldDaily;
         return e.message||'저장 실패';
       }
       s.results.push({book:item.book,id:item.id,ok:!!good});s.cursor++;
       if(!put(KEY,s)){refreshAllUI();return '학습은 저장됐지만 항해 묶음은 저장하지 못했어요. 다시 열면 이미 푼 문제를 건너뛰어요.';}
       refreshAllUI();
       return '';
     };
     let error;
     try{
       if(navigator.locks?.request)error=await navigator.locks.request('noah-ark-harbor-write',{ifAvailable:true},lock=>lock?commit():'다른 창에서 복습 중이에요. 잠시 뒤 다시 시도하세요.');
       else error=await commit();
     }catch(e){error=e.message||'기록 실패';}
     busy=false;if(!status.isConnected)return;
     if(error){status.textContent=error;body().querySelectorAll('#h-yes,#h-no,#h-pause').forEach(el=>el.disabled=false);return;}
     run(s);
   }
 }
 function result(s){
   const graded=s.results||[],correct=graded.filter(x=>x.ok).length,wrong=graded.filter(x=>!x.ok),by=new Map();
   for(const x of graded){const r=by.get(x.book)||{n:0,ok:0};r.n++;r.ok+=Number(!!x.ok);by.set(x.book,r);}
   show('통합 복습 완료','<div class="harbor-hero finished"><h2>복습 결과</h2><strong class="harbor-big">'+correct+' / '+graded.length+'</strong><small>이번 묶음의 정답 수</small></div>'+
     card('<div class="harbor-plan-summary"><strong>'+graded.length+'<small>개 기록</small></strong><div>정답 '+correct+'개 · 오답 '+wrong.length+'개<br><small>건너뛴 항목 '+(s.skipped||0)+'개</small></div></div>'+[...by].map(([n,r])=>'<div class="harbor-plan-row"><div><b>'+E(n)+'</b>'+progress(r.ok,r.n)+'</div><strong>'+r.ok+' / '+r.n+'</strong></div>').join('')+'<p>학습 기록은 이미 저장되어 있어요. 오답 다시 풀기는 연습 모드라 맞힌 횟수나 복습 횟수를 중복으로 올리지 않습니다.</p><div class="ark-row">'+(wrong.length?btn('h-retry','오답만 다시 풀기'):'')+btn('h-complete','항해일지로 돌아가기','primary')+'</div>'),mission);
   click('h-retry',()=>{const qs=wrong.map(x=>resolve(x).q).filter(Boolean);if(!qs.length)return showToast('다시 풀 문제가 없어요.');Voyage.practice(qs,0,0,()=>result(s));});
   click('h-complete',()=>{put(KEY,null);window.Ark.refresh();window.Ark.overview(true);});
 }

 /* Global search: no network, grouped results and exact source navigation. */
 let searchPrefs={q:'',kind:'all',scope:''};
 function search(pref=null){
   if(pref)searchPrefs={...searchPrefs,...pref};
   const names=Object.keys(books());
   show('통합 검색',card('<h2>어디에 적어 두었더라?</h2><label for="h-query">공책, 용어, 제목, 정답, 본문, 일지</label><input type="search" id="h-query" value="'+Attr(searchPrefs.q)+'" placeholder="예: 형용사, CT, 복습 개념" maxlength="160"><div class="ark-grid-two"><label>자료 유형<select id="h-search-kind"><option value="all">모든 자료</option><option value="note">요점</option><option value="question">문제와 암기 카드</option><option value="concept">개념 카드</option><option value="journal">학습 일지</option></select></label><label>공책<select id="h-search-scope">'+options(names,searchPrefs.scope)+'</select></label></div><div class="harbor-search-status" role="status" id="h-search-status"></div>')+'<div id="h-search-results"></div>');
   const input=$('h-query'),kind=$('h-search-kind'),scope=$('h-search-scope'),list=$('h-search-results'),status=$('h-search-status');kind.value=searchPrefs.kind;let delay;
   function draw(){if(!input.isConnected)return;searchPrefs={q:input.value,kind:kind.value,scope:scope.value};const q=searchPrefs.q.trim();if(!q){status.textContent='검색어를 입력하면 이 기기의 공책을 찾습니다.';list.innerHTML='';return;}
     const r=C.search(books(),q,kind.value,scope.value),refs=r.items.map(x=>C.captureDetail(books(),x));
     const query=input.value,kindValue=kind.value,scopeValue=scope.value;
     status.textContent='검색 결과 '+fmt(r.total)+'개'+(r.total>r.items.length?' · 상위 '+r.items.length+'개 표시':'');
     list.innerHTML=r.items.map((x,i)=>'<button type="button" class="harbor-result" data-h-result="'+i+'"><small>'+E(x.book)+' / '+E(x.part)+' · '+({note:'요점',question:'문제',concept:'개념',journal:'일지'}[x.type])+'</small><strong>'+E(x.title)+'</strong><span>'+E(x.snippet)+'</span></button>').join('')||card('<p>일치하는 자료가 없어요. 다른 검색어로 찾아보세요.</p>');
     list.querySelectorAll('[data-h-result]').forEach(b=>b.onclick=()=>{if(!b.isConnected||!input.isConnected)return;if(input.value!==query||kind.value!==kindValue||scope.value!==scopeValue){clearTimeout(delay);draw();return;}const i=+b.dataset.hResult;if(!P.searchCurrent(books(),r.items[i]))return staleDetail();detail(refs[i]);});
   }
   input.oninput=()=>{clearTimeout(delay);list.replaceChildren();delay=setTimeout(draw,130);};kind.onchange=scope.onchange=()=>{clearTimeout(delay);draw();};draw();
 }
 function currentDetail(ref){return dataReady&&!loadFailed&&!storageBlocked&&!Rescue.lock()?C.currentDetail(books(),ref):null;}
 function staleDetail(){showToast('원본이 수정 또는 삭제되었어요. 다시 검색해 주세요.');search();}
 function openBook(ref,fn){
   if(!currentDetail(ref))return staleDetail();
   Voyage.close();if(currentSubject!==ref.book||$('app-shell').style.display==='none')selectSubject(ref.book);
   const live=currentDetail(ref);
   if(!live||data!==live.book||currentSubject!==ref.book)return staleDetail();
   fn(live.item);
 }
 function detail(x){
   const current=currentDetail(x);if(!current)return staleDetail();
   const b=current.book;
   function bindAction(id,fn){const panel=root();click(id,()=>{if(!panel?.isConnected||root()!==panel||!active())return;const live=currentDetail(x);if(!live)return staleDetail();fn(live.item);});}
   if(x.type==='note'){
     const n=current.item;
     const related=P.searchUnique(b.questions).filter(q=>C.gradeable(q)&&String(q.srcNote??q.sourceId??'')===String(n.id)).slice(0,20);
     const relatedRefs=related.map(q=>C.captureDetail(books(),{book:x.book,type:'question',id:q.id}));
     show('요점 · '+String(n.title||'제목 없음'),card('<div class="harbor-tag">'+E(x.book)+' · '+E(n.part||'기타')+'</div><h2>'+E(n.title||'제목 없음')+'</h2><div class="harbor-note-text">'+E(n.content||'(텍스트 없음)')+'</div>'+(noteHasVisual(n)?'<div id="h-note-visual"></div>':'')+'<div class="ark-row">'+btn('h-edit-note','원래 공책 열기','primary')+btn('h-note-cloze','원문 암기 카드 만들기')+'</div>')+(related.length?card('<h3>이 원문과 연결된 문제</h3>'+related.map((q,i)=>'<button class="ark-book" type="button" data-h-related="'+i+'"><strong>'+E(q.question)+'</strong><small>'+E(q.part||'기타')+'</small></button>').join('')):''),()=>search());
     visual($('h-note-visual'),n);
     bindAction('h-edit-note',()=>openBook(x,live=>openNoteEdit(live.id)));bindAction('h-note-cloze',live=>cloze(x.book,live.id));
     const panel=root();body().querySelectorAll('[data-h-related]').forEach(btn=>btn.onclick=()=>{if(!panel?.isConnected||root()!==panel||!active())return;if(!currentDetail(x))return staleDetail();detail(relatedRefs[+btn.dataset.hRelated]);});
   }else if(x.type==='question'){
     const q=current.item;
     show('문제 미리보기',card('<div class="harbor-tag">'+E(x.book)+' · '+E(q.part||'기타')+'</div><h2 class="harbor-review-question">'+E(q.question)+'</h2>'+Object.entries(q.choices||{}).map(([k,v])=>'<p>'+E(k)+'. '+E(v)+'</p>').join('')+'<details class="harbor-details"><summary>정답 및 해설 확인</summary><h3>'+E(q.choices?.[q.answer]||q.answer)+'</h3><p class="harbor-note-text">'+E(expText(q))+'</p><div id="h-exp-visual"></div></details>'+(C.clozeCurrent(b,q)?'':'<p class="harbor-warning">원문이 변경되었거나 삭제됐어요.</p>')+'<p>다음 복습 · '+E(q.nextReviewDate||'미정')+'</p><div class="ark-row">'+btn('h-prac-one','연습하기','primary')+btn('h-edit-q','원래 문제 수정 화면')+'</div>'),()=>search());
     visual($('h-exp-visual'),q.exp||q);
     bindAction('h-prac-one',live=>Voyage.practice([{question:live.question,answer:live.answer,choices:{...live.choices},explanation:expText(live)}],0,0,()=>detail(x)));
     bindAction('h-edit-q',()=>openBook(x,live=>{document.querySelector('.tab-btn[data-tab="memo"]')?.click();if(currentDetail(x))ieOpen(live.id);else staleDetail();}));
   }else if(x.type==='journal'){
     const j=current.item;
     show('학습 일지',card('<div class="harbor-tag">'+E(x.book)+'</div><h2>'+E(x.id)+'</h2><div class="harbor-note-text">'+E(j.text||j.content||'(텍스트 없음)')+'</div>'+(noteHasVisual(j)?'<div id="h-journal-visual"></div>':'')+btn('h-edit-journal','원래 일지 열기','primary')),()=>search());
     visual($('h-journal-visual'),j);
     bindAction('h-edit-journal',()=>openBook(x,()=>{jrDate=x.id;jrMonth=x.id.slice(0,7);document.querySelector('.tab-btn[data-tab="memo"]')?.click();document.querySelector('[data-listview="journal"]')?.click();renderJournal();}));
   }else{
     const c=current.item,sourceRef=C.conceptSource(books(),x),verified=!!sourceRef;
     show('개념 카드',card('<div class="harbor-tag">'+E(x.book)+' · '+E(c.part||'기타')+'</div><h2>'+E(c.topic)+'</h2><div class="harbor-note-text">'+E(c.detail)+'</div><div class="ark-quote">'+E(c.quote)+'</div><p>'+(verified?'원문 확인됨':'원본 수정 또는 삭제 가능')+'</p>'+btn('h-concept-source','원문 열기','primary')),()=>search());
     $('h-concept-source').disabled=!sourceRef;
     bindAction('h-concept-source',()=>{if(!C.conceptSource(books(),x)||!currentDetail(sourceRef))return staleDetail();detail(sourceRef);});
   }
 }
 /* Calendar analytics uses existing event history and focus minutes; forecasts are a frozen snapshot. */
 let insightScope='';
 function insights(){
   const names=Object.keys(books());if(insightScope&&!Object.hasOwn(books(),insightScope))insightScope='';
   show('학습 분석','<div class="harbor-hero"><h2>학습 기록</h2><p>실제 풀이와 기록한 집중 시간만 집계해요.</p></div>'+card('<label>분석 범위<select id="h-insight-scope">'+options(names,insightScope)+'</select></label><div id="h-insight-content"></div>'));
   const scope=$('h-insight-scope'),out=$('h-insight-content');
   function draw(){insightScope=scope.value;const selected=scope.value?{[scope.value]:books()[scope.value]}:books(),days=C.calendar(selected,today(),28),forecast=C.forecast(selected,today(),14),sum=days.reduce((a,d)=>({done:a.done+d.done,correct:a.correct+d.correct,focus:a.focus+d.focus,active:a.active+Number(d.done>0||d.focus>0)}),{done:0,correct:0,focus:0,active:0}),max=Math.max(1,...days.map(d=>d.done)),fmax=Math.max(1,...forecast.days.map(d=>d.due));let streak=0;
     for(let i=days.length-1;i>=0;i--){if(days[i].done||days[i].focus)streak++;else if(i!==days.length-1)break;}
     out.innerHTML='<div class="harbor-insight-metrics"><div><small>28일 문제 풀이</small><strong>'+fmt(sum.done)+'</strong></div><div><small>28일 정답률</small><strong>'+(sum.done?Math.round(sum.correct/sum.done*100)+'%':'—')+'</strong></div><div><small>집중 시간</small><strong>'+fmt(sum.focus)+'분</strong></div><div><small>학습한 날</small><strong>'+sum.active+'일</strong></div></div><h3>28일 학습 달력</h3><p class="ark-hint">최근 28일 · '+(streak?streak+(streak===28?'일 이상':'일')+' 연속 활동 (오늘 또는 어제까지)':'연속 기록 없음')+'</p><div class="harbor-calendar">'+days.map((d,i)=>{const level=d.done||d.focus?Math.min(4,Math.max(1,Math.ceil(4*Math.max(d.done/max,Math.min(1,d.focus/60))))):0;return '<button type="button" class="harbor-day level-'+level+'" data-h-day="'+i+'" aria-label="'+d.date+', 문제 '+d.done+'개, 집중 '+d.focus+'분"><small>'+d.date.slice(5).replace('-','/')+'</small><b>'+d.done+'</b></button>';}).join('')+'</div><div id="h-day-detail" class="harbor-day-detail" role="status">날짜를 눌러 세부 기록을 확인할 수 있어요.</div><h3>향후 14일 복습 예정</h3><p class="ark-hint">지금 저장된 다음 복습일 기준이에요. 학습하면 일정이 바뀔 수 있고, 새 자료가 추가될 수 있어요.</p><div class="harbor-plan-summary"><strong>'+forecast.backlog+'<small>개 밀린/오늘 복습</small></strong><div>복습일 미정 '+forecast.undated+'개<br><small>15일 이후 '+forecast.later+'개</small></div></div><div class="harbor-forecast">'+forecast.days.map(d=>'<div><small>'+d.date.slice(5).replace('-','/')+'</small>'+progress(d.due,fmax)+'<b>'+d.due+'</b></div>').join('')+'</div><h3>공책별 학습 상태</h3>'+A.aggregate(selected,today()).rows.map(r=>{const accuracy=globalThis.NoahProCore.period(selected[r.name],today(),Number.MAX_SAFE_INTEGER).accuracy;return '<div class="harbor-plan-row"><div><b>'+E(r.name)+'</b>'+progress(r.mastered,r.total)+'<small>3번 이상 맞힘 '+r.mastered+' / '+r.total+' · 어려운 문제 '+r.weak+'</small></div><div class="harbor-accuracy"><small>누적 정답률</small><strong>'+(accuracy===null?'—':accuracy+'%')+'</strong></div></div>';}).join('');
     out.querySelectorAll('[data-h-day]').forEach(b=>b.onclick=()=>{const d=days[+b.dataset.hDay];out.querySelectorAll('[data-h-day]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('h-day-detail').textContent=d.date+' · 풀이 '+d.done+'개 · 정답 '+d.correct+'개 · 집중 '+d.focus+'분';});
   }scope.onchange=draw;draw();
 }

 /* User-authored, source-exact fill-in cards; no API, no automatic grading of free text. */
 function cloze(initialBook='',initialNote=null){
   const names=Object.keys(books()),cur=Object.hasOwn(books(),initialBook)?initialBook:names.includes(currentSubject)?currentSubject:names[0]||'';
   show('원문 암기 카드',card('<h2>읽은 내용을 내 문제로.</h2><p>요점의 정확한 문장에서 중요한 단어를 직접 가려 암기 카드로 저장해요. AI 사용 없이 오프라인에서도 작동합니다.</p><label>공책<select id="h-cloze-book">'+names.map(n=>'<option '+(n===cur?'selected':'')+' value="'+Attr(n)+'">'+E(n)+'</option>').join('')+'</select></label><label>요점<select id="h-cloze-note"></select></label><div id="h-cloze-source"></div>')+card('<label>원문 구절 (5~1,000자)<textarea id="h-cloze-quote" rows="4" maxlength="1000" placeholder="원문에서 문장을 복사하거나 위에서 선택"></textarea></label><label>가릴 정확한 단어 또는 표현<input id="h-cloze-term" maxlength="80" type="text" placeholder="원문에 실제로 있는 표현"></label><div id="h-cloze-preview"></div><p id="h-cloze-status" class="ark-status" role="status"></p>'+btn('h-cloze-save','암기 카드 저장','primary')+'<p class="ark-hint">현재 문장과 단어가 원문 안에 정확히 존재하는지 확인합니다. 같은 문장의 같은 빈칸은 중복 저장하지 않아요.</p>'));
   const bookEl=$('h-cloze-book'),noteEl=$('h-cloze-note'),source=$('h-cloze-source'),quote=$('h-cloze-quote'),term=$('h-cloze-term'),preview=$('h-cloze-preview'),status=$('h-cloze-status'),save=$('h-cloze-save');
   let ns=[],draft=null,sourceRef=null,saving=false;
   function listNotes(preset){ns=P.searchUnique(books()[bookEl.value]?.notes).filter(n=>n&&typeof n.content==='string'&&n.content.trim().length>=5);
     noteEl.innerHTML=ns.map((n,i)=>'<option value="'+i+'" '+(String(n.id)===String(preset)?'selected':'')+'>'+E(n.title||'제목 없음')+' · '+E(n.part||'기타')+'</option>').join('');
     drawSource();
   }
   function drawSource(){
     const n=noteEl.value===''?null:ns[+noteEl.value];sourceRef=n?C.captureDetail(books(),{book:bookEl.value,type:'note',id:n.id}):null;quote.value='';term.value='';
     if(!n||!sourceRef||sourceRef.source!==n){sourceRef=null;source.innerHTML='<p>원문을 확인할 수 없어요. 요점을 다시 선택해 주세요.</p>';validate();return;}
     // Every suggestion is a contiguous, exact substring of original note content.
     const sentences=n.content.split(/(?<=[.!?。！？])\s+|\r?\n/).map(s=>s.trim()).filter(s=>s.length>=5&&s.length<=1000).slice(0,16);
     source.innerHTML='<details class="harbor-details" open><summary>원문에서 구절 선택</summary><textarea id="h-readonly-note" rows="5" readonly>'+E(n.content.slice(0,40000))+'</textarea>'+btn('h-pick-selection','선택한 구절 가져오기')+'<div class="harbor-sentences">'+sentences.map((s,i)=>'<button class="ark-book" type="button" data-h-sentence="'+i+'">'+E(s.length>90?s.slice(0,90)+'…':s)+'</button>').join('')+'</div></details>';
     click('h-pick-selection',()=>{if(saving||!status.isConnected)return;const el=$('h-readonly-note'),s=el.value.slice(el.selectionStart,el.selectionEnd);if(!s||s.length>1000){status.textContent='원문 텍스트에서 1,000자 이하 구절을 선택해 주세요.';return;}quote.value=s;validate();});
     source.querySelectorAll('[data-h-sentence]').forEach(b=>b.onclick=()=>{if(saving||!status.isConnected||!b.isConnected)return;quote.value=sentences[+b.dataset.hSentence];validate();term.focus();});validate();
   }
   function validate(){const live=currentDetail(sourceRef);const n=live?.item;draft=C.cloze(n,quote.value,term.value);preview.innerHTML=draft?'<div class="harbor-preview"><small>암기 카드 미리보기</small><h3>'+E(draft.question)+'</h3><details><summary>정답 보기</summary><b>'+E(draft.answer)+'</b></details></div>':'';save.disabled=saving||!draft;status.textContent=sourceRef&&!live?'원문이 변경됐어요. 요점을 다시 선택해 주세요.':draft?'원문과 일치하는 카드예요.':quote.value&&term.value?'원문과 단어를 정확히 확인해 주세요.':'';}
   bookEl.onchange=()=>listNotes(null);noteEl.onchange=drawSource;quote.oninput=term.oninput=validate;listNotes(initialNote);
   save.onclick=async()=>{
     if(saving||!status.isConnected)return;
     const live=currentDetail(sourceRef),b=live?.book,q=C.cloze(live?.item,quote.value,term.value);
     if(!b||sourceRef.book!==bookEl.value||sourceRef.source!==ns[+noteEl.value]||!q)return validate();
     if(b.questions?.some(x=>x&&x.src==='ark-cloze'&&String(x.srcNote)===String(q.srcNote)&&x.question===q.question&&x.answer===q.answer)){status.textContent='이미 같은 카드가 이 공책에 있어요.';return;}
     const next={...q,id:uid(),createdAt:today(),nextReviewDate:today()};b.questions=b.questions||[];b.questions.push(next);saving=true;save.disabled=true;for(const field of [bookEl,noteEl,quote,term])field.disabled=true;
     let saved=false;try{saved=await persistBlob();}catch(_){}finally{saving=false;for(const field of [bookEl,noteEl,quote,term])field.disabled=false;}
     if(saved){if(status.isConnected){status.textContent='암기 카드를 저장했어요. 통합 복습에서 학습할 수 있어요.';term.value='';preview.innerHTML='';draft=null;}refreshAllUI();showToast('암기 카드 저장 완료');}
     else{const i=b.questions.indexOf(next);if(i>=0)b.questions.splice(i,1);if(status.isConnected){validate();status.textContent='저장 실패 · 다시 시도해 주세요.';}}
   };
 }

 /* Read-only backup audit and strict export. No restore or upload is performed here. */
 const MAX_BACKUP=48*1024*1024;
 let auditSequence=0;
 function backup(){
   const refs=C.attachmentRefs(books()),counts=A.aggregate(books(),today()),last=lsGet(BAK_META)||'아직 기록 없음';
   show('안전한 보관함','<div class="harbor-hero"><h2>백업 및 복원</h2><p>백업 파일을 점검하고 별도 사본을 만들어 두세요.</p></div>'+
     card('<h3>현재 이 기기의 자료</h3><div class="harbor-insight-metrics"><div><small>공책</small><strong>'+counts.rows.length+'</strong></div><div><small>문제</small><strong>'+fmt(counts.total)+'</strong></div><div><small>요점</small><strong>'+fmt(counts.notes)+'</strong></div><div><small>첨부 참조</small><strong>'+fmt(refs.length)+'</strong></div></div><p>마지막 파일 백업 기록 · '+E(last)+'</p><p class="ark-hint">이 기기에 첨부가 모두 있는지 확인한 뒤 사본을 저장해요. 평문 JSON이므로 개인 자료는 안전한 곳에 보관하세요.</p>'+btn('h-export-checked','첨부 포함 검증 백업 저장','primary')+'<div id="h-export-status" class="ark-status" role="status"></div>')+
     card('<h3>기존 백업 파일 점검</h3><p>파일을 선택해 유효한 공책 구조, 자료 수, 첨부 누락 여부를 확인합니다. 검사는 기기 안에서 이루어지며 현재 공책을 변경하거나 외부로 전송하지 않습니다.</p>'+btn('h-audit-choose','백업 파일 선택')+'<input type="file" id="h-audit-file" accept=".json,application/json" hidden><div id="h-audit-output" role="status"></div>')+
     card('<h3>복구 및 계정 백업</h3><p>기존 복구 기능에서 이전 저장본을 별도 공책으로 복원하거나 암호화 계정 백업을 사용할 수 있어요.</p><div class="ark-grid-two">'+btn('h-open-recover','이전 공책 찾기')+btn('h-open-account','계정 백업')+'</div>'));
   click('h-audit-choose',()=>$('h-audit-file').click());
   $('h-audit-file').onchange=async e=>{const f=e.target.files?.[0],out=$('h-audit-output');if(!f)return;e.target.value='';const auditToken=String(++auditSequence);out.dataset.auditToken=auditToken;out.textContent='백업 파일을 확인하고 있어요…';if(f.size>MAX_BACKUP){out.textContent='48MB보다 큰 백업은 이 화면에서 검사하지 않습니다.';return;}
     try{const obj=JSON.parse(await f.text());if(!out.isConnected)return;const check=await C.inspectFile(obj),a=check.audit||C.audit(obj),integrity=check.integrity||'invalid';if(!out.isConnected||out.dataset.auditToken!==auditToken)return;
     const hardFail=['mismatch','invalid','unavailable'].includes(integrity),integrityLabel={verified:'SHA-256 내용 검증값 일치',mismatch:'SHA-256 검증값 불일치 · 파일 내용이 달라졌어요.',legacy:'기존 형식 · SHA-256 검증값 없음',invalid:'검증값 형식 오류',unavailable:'이 브라우저는 SHA-256 검증을 수행하지 못했어요.'}[integrity];
     out.innerHTML='<div class="harbor-audit '+(a.complete&&!hardFail?'good':'warn')+'"><h3>'+(hardFail?'내용 검증 실패':a.complete?'구조 및 첨부 참조 검사 통과':a.valid?'주의 사항이 있어요':'백업 형식 오류')+'</h3><small>'+E(f.name)+' · '+(f.size/1024).toFixed(1)+'KB</small><p>'+E(integrityLabel)+'</p>'+a.errors.concat(a.warnings).map(x=>'<p>'+E(x)+'</p>').join('')+'</div>'+a.rows.map(r=>'<div class="harbor-plan-row"><div><b>'+E(r.name)+'</b><small>문제 '+r.questions+' · 요점 '+r.notes+' · 개념 '+r.concepts+' · 집중 '+r.focus+'</small></div><small>'+(Object.hasOwn(books(),r.name)?'현재에도 존재':'현재에 없음')+'</small></div>').join('')+'<p class="ark-hint">참조된 첨부 '+a.attachmentCount+'개 · 누락/형식 오류 '+a.missing.length+'개. 이미지 형식과 구조를 확인합니다. 검증값은 내용 변경을 탐지할 뿐 작성자 인증은 아니며, 실제 복원이나 이미지 디코딩은 하지 않았습니다.</p>'+(check.ok?btn('h-import-copy','현재 공책 유지하고 복원 준비','primary'):'');
     if(check.ok)click('h-import-copy',async()=>{Voyage.close();await Rescue.fromFile(check.object);});}
     catch{if(out.isConnected&&out.dataset.auditToken===auditToken)out.textContent='JSON 파일을 읽을 수 없어요.';}};
   click('h-export-checked',async e=>{
     const b=e.currentTarget,s=$('h-export-status');b.disabled=true;
     try{
       if(loadFailed||storageBlocked||Rescue.lock())throw Error('저장 상태를 확인한 후 다시 시도해 주세요.');
       s.textContent='현재 공책의 사본을 만들고 있어요…';
       const subjectCopy=JSON.parse(JSON.stringify(books())),obj={app:'noah-note',version:1,savedAt:new Date().toISOString(),subjects:subjectCopy,lastSubject,att:{}};
       const ids=C.attachmentRefs(subjectCopy);let size=0;
       for(const id of ids){const blob=await AttDB.get(id);if(!blob)throw Error('현재 기기에 없는 첨부가 있어요. 원래 기기에서 첨부를 동기화한 뒤 다시 시도하세요.');size+=blob.size;if(size>MAX_BACKUP*.7)throw Error('첨부 자료가 커서 이 검증 백업의 48MB 한도를 넘어요. 기존 백업 기능을 이용해 주세요.');obj.att[id]=await b64FromBlob(blob);}
       const a=C.audit(obj);if(!a.valid||a.missing.length)throw Error(a.errors.concat(a.warnings).join(' · ')||'첨부 검사 실패');
       if(new Blob([JSON.stringify(obj)]).size>MAX_BACKUP)throw Error('백업 크기가 48MB를 넘어요.');
       let fingerprint=null;try{fingerprint=await C.digest(obj);}catch(_){}
       if(fingerprint)obj.integrity={algorithm:'SHA-256',format:'ARK-canonical-v1',digest:fingerprint};
       const text=JSON.stringify(obj),file=new Blob([text],{type:'application/json'});if(file.size>MAX_BACKUP)throw Error('백업 크기가 48MB를 넘어요.');
       if(!s.isConnected)return;const link=document.createElement('a'),url=URL.createObjectURL(file);link.href=url;link.download='NoahNote-checked-backup-'+today()+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);lsSet(BAK_META,today());backupLastText();s.textContent='백업 다운로드를 시작했어요. 실제 다운로드 파일을 다른 위치에 보관해 주세요.'+(fingerprint?' SHA-256 검증값 포함.':' 이 브라우저에서는 SHA-256 검증값을 생성하지 못했어요.')+(a.warnings.length?' 주의: '+a.warnings.join(' · '):'');
     }catch(err){if(s.isConnected)s.textContent=err.message||'백업 실패';}finally{if(b.isConnected)b.disabled=false;}
   });
   click('h-open-recover',()=>{Voyage.close();if($('app-shell').style.display!=='none')$('switch-subject-btn').click();const el=$('rescue');el.open=true;el.scrollIntoView({block:'start',behavior:'smooth'});$('re-check')?.focus({preventScroll:true});});
   click('h-open-account',()=>Voyage.accountView());
 }
 document.addEventListener('keydown',e=>{
   if(!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='k'||e.altKey||e.shiftKey||!dataReady||active()||$('cover-screen').style.display!=='none')return;
   if(document.activeElement?.matches('textarea,input,[contenteditable=true]')||document.getElementById('note-editor')?.style.display==='block')return;
   e.preventDefault();search();
 });
 window.ArkHarbor={dashboard,bind,dispatch,mission,search,insights,cloze,backup};
 window.Ark?.refresh();
})();
