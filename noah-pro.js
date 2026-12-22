(()=>{'use strict';
 const C=window.NoahProCore, E=x=>escapeHtml(String(x??'')), D=id=>document.getElementById(id), A=(id,fn)=>{const e=D(id);if(e)e.onclick=fn;}, B=(id,label)=>'<button type="button" class="v-btn" id="'+id+'">'+E(label)+'</button>', card=s=>'<section class="v-card">'+s+'</section>', t=()=>todayStr(), ready=()=>dataReady&&currentSubject&&allSubjects[currentSubject]===data&&D('app-shell').style.display!=='none';
 let cleanup=()=>{};
 const clear=()=>{try{cleanup();}catch(_){}cleanup=()=>{};};
 function show(title,s,back=open){clear();Voyage.modal(title,'<div class="pro" id="pro-root">'+s+'</div>',()=>{clear();back();});const root=D('pro-root');const observer=new MutationObserver(()=>{if(!root.isConnected){observer.disconnect();if(!D('pro-root'))clear();}});observer.observe(D('v-body'),{childList:true});return root;}
 function route(k){clear();if(['backup','mission','insights','search'].includes(k))return window.ArkHarbor.dispatch(k);Voyage.close();return window.Ark.dispatch(k);}
 function need(){if(ready())return true;showToast('먼저 학습할 공책을 선택해 주세요.');return false;}
 const pages=[['safe','데이터 보호'],['tutor','AI 개인 교사'],['review','스마트 복습'],['ocr','스마트 스캔'],['plan','학습 플래너'],['errors','오답 원인 분석'],['variant','변형 문제'],['reports','학습 리포트'],['exam','모의고사 분석'],['notes','노트 템플릿'],['pdf','PDF 교재 학습'],['voice','듣기·말하기 학습'],['search','통합 검색'],['home','홈 화면 바로가기']];
 function open(){show('고급 학습 도구',card('<p>'+E(ready()?currentSubject:'공책을 선택한 후 학습 도구를 이용하세요.')+'</p>')+'<div class="pro-grid">'+pages.map(([k,l])=>B('pro-'+k,l)).join('')+'</div>',()=>window.Ark.tools());for(const [k] of pages)A('pro-'+k,()=>{if(['safe','reports','search','home'].includes(k)||need())views[k]();});}
 function profile(){try{return {level:[0,1,2].includes(+localStorage.getItem('noah-pro-level'))&&localStorage.getItem('noah-pro-level')!==null?+localStorage.getItem('noah-pro-level'):1};}catch(_){return {level:1};}}
 function context(){const r=C.period(data,t(),28);return {attempts:r.done,accuracy:r.accuracy,recentWrong:C.errors(data).total};}
 function tutor(){show('AI 개인 교사',card('<label>기본 설명 수준<select id="pro-level">'+['기초','표준','심화'].map((x,i)=>'<option value="'+i+'" '+(profile().level===i?'selected':'')+'>'+x+'</option>').join('')+'</select></label><small>설명 수준은 이 기기에만 저장합니다. 교사 화면에서 학습 통계를 보낼지 선택할 수 있어요.</small>')+B('pro-teach','문제 선택 · AI 교사'));D('pro-level').onchange=e=>{try{localStorage.setItem('noah-pro-level',e.target.value);}catch(_){showToast('설정 저장 실패');}};A('pro-teach',()=>route('teacher'));}
 function review(){const qs=data.questions.filter(q=>!q.mastered).map(q=>({q,...C.risk(q,t())})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,10);show('스마트 복습',card('<h3>우선 확인할 문제</h3><small>지연 일수·최근 30일 오답 기준. 새 문제는 제외하며 실제 복습은 기존 하루 한도와 일정에 따릅니다.</small>'+qs.map(x=>'<p>'+E(x.q.question)+' <small>우선순위 점수 '+x.score+' · 최근 오답 '+x.misses+'/'+x.attempts+'</small></p>').join('')+(qs.length?'':'<p>우선 복습할 문제가 없어요.</p>'))+B('pro-go','통합 복습 시작'));A('pro-go',()=>route('mission'));}
 function ocr(){show('스마트 스캔',card('<p>기존 여러 페이지 스캔을 사용합니다. 판독 불확실 문자, 숫자·단위·수식이 있는 결과는 원본 확인 대상으로 표시됩니다.</p>')+B('pro-go','사진·PDF 스캔'));A('pro-go',()=>route('scan'));}
 function plan(){const limit=csPrefs().fresh??10;const p=C.capacity(data,t(),limit);show('학습 플래너',card('<h3>시험까지의 학습량 미리보기</h3><p>시험일 '+E(data.goal?.examDate||'미설정')+' · 새 학습일 '+p.sessions+'일</p><p>미학습 추정 '+p.fresh+'개 · 하루 필요 '+(p.need??'—')+'개</p><p>현재 한도 '+limit+'개 · 예상 부족 '+(p.sessions?p.shortfall:'—')+'개</p><small>전체 공책의 추정치입니다. 실제 선택 단원과 요일은 기존 플래너에서 적용하세요.</small>')+B('pro-go','요일·시험일 설정'));A('pro-go',()=>route('plan'));}
 const names={vocab:'단어 부족',concept:'개념 부족',slip:'실수',choice:'선지 이해 못함',text:'문제·지문 이해 못함',trap:'헷갈림',time:'시간 부족',grammar:'문법 부족',guess:'찍음'};
 function errors(){const r=C.errors(data,t());show('오답 원인 분석',card('<h3>오답 경험 '+r.total+'문제</h3>'+r.rows.map(([k,v])=>'<p>'+E(names[k]||k)+' · '+v+'개</p><progress max="'+Math.max(r.total,1)+'" value="'+v+'"></progress>').join('')+'<small>복수 원인은 중복 집계합니다. 미분류 문제는 기존 오답노트에서 직접 분류할 수 있어요.</small>')+B('pro-go','원인별 오답노트'));A('pro-go',()=>route('errors'));}
 function variant(){const items=window.NoahVariantCore.weakSources(data,t(),window.NoahTutorEvidence).slice(0,30);const owner=data;show('변형 문제',card('<p>원본을 최대 8개 선택하세요. 생성 결과는 기존 미리보기에서 검토한 후 저장합니다.</p>'+items.map((q,i)=>'<label class="pro-check"><input type="checkbox" value="'+i+'" '+(i<3?'checked':'')+'>'+E(q.question)+'</label>').join('')+(items.length?'':'<p>오답 기록이 없어요.</p>'))+B('pro-go','선택 문항으로 생성'));A('pro-go',()=>{const picked=[...D('pro-root').querySelectorAll('input:checked')].map(e=>items[+e.value]);if(!picked.length||picked.length>8||data!==owner)return showToast('1~8개 문제를 선택해 주세요.');Voyage.close();openVariantGen(picked,{recheck:true});});}
 function reports(){
  const reportBooks=()=>Object.fromEntries(Object.entries(allSubjects).map(([name,b])=>[name,name===currentSubject?data:b]));
  const today=t(),rows=C.reportRows(reportBooks(),today),csv=C.reportCsv(rows,today);
  const pct=x=>x===null?'—':x+'%',diff=x=>x===null?'—':(x>0?'+':'')+x+'%p';
  const root=show('학습 리포트',card('<h3>기간별 풀이 현황</h3><small>일별 기록 기준 · 이전 동일 기간과 비교 · 기록 없음은 —</small>')+rows.map(r=>card('<b>'+E(r.name)+' · '+r.n+'일</b><p>'+r.done+'회 풀이 · '+r.active+'일 학습 · 정답률 '+pct(r.accuracy)+'</p><small>이전 '+r.prior.done+'회 · 정답률 '+pct(r.prior.accuracy)+' · 변화 '+diff(r.delta)+'</small>'+(r.excluded+r.prior.excluded?'<p>형식이 잘못된 집계 '+(r.excluded+r.prior.excluded)+'개는 제외했어요.</p>':''))).join('')+B('pro-csv','CSV 내보내기')+B('pro-go','28일 상세 분석'));
  A('pro-csv',()=>{if(!root.isConnected)return;if(t()!==today||C.reportCsv(C.reportRows(reportBooks(),today),today)!==csv){reports();showToast('학습 기록이 변경되어 새로 표시했어요. 다시 내보내 주세요.');return;}const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='NoahNote-report-'+today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);});A('pro-go',()=>route('insights'));
 }
 function exam(){const x=(data.exams||[]).at(-1),K=window.NoahExamSafe,r=K?.analysis(x);show('모의고사 분석',card(x&&r?'<h3>최근 시험 · '+E(x.day)+'</h3><p>정답 '+r.correct+'/'+r.total+' · 평균 '+(r.avg===null?'—':r.avg.toFixed(1)+'초')+'</p><p>미응답 '+r.blank+' · 추측 '+r.guess+' · 평균 이상 소요 오답 '+r.slow+'</p><small>실제 시간 기록이 있는 '+r.timed+'문항의 평균입니다.</small>'+r.wrong.slice(0,5).map(w=>'<p>'+E(w.question)+' <small>'+(Number.isFinite(w.sec)&&w.sec>0?w.sec+'초':'시간 미기록')+'</small></p>').join(''):'<p>모의고사 기록이 없어요.</p>')+B('pro-go','모의고사 시작·기록'));A('pro-go',()=>route('exam'));}
 async function storeNote(owner,root,title,content,att=[]){if(data!==owner||!root.isConnected||loadFailed||storageBlocked||Rescue.lock())throw Error('공책 또는 저장 상태를 확인하세요.');const book=currentSubject,note={id:crypto.randomUUID(),part:'학습 자료',title:title.trim().slice(0,200),content,createdAt:t(),att};if(!await sharedCommitNote(owner,book,note,()=>root.isConnected&&data===owner&&currentSubject===book&&!Rescue.lock()))throw Error('저장하지 못했어요. 기존 자료는 유지됩니다.');return note;}
 function notes(){const owner=data,book=currentSubject;const root=show('노트 템플릿',card('<label>제목<input id="pro-title" maxlength="200"></label><label>형식<select id="pro-template"><option value="concept">개념 정리</option><option value="compare">비교표</option><option value="formula">공식·계산</option><option value="wrong">오답 정리</option></select></label><textarea id="pro-note" rows="10" maxlength="50000"></textarea><p id="pro-note-length"></p><div class="pro-grid">'+B('pro-template-append','선택 템플릿 이어붙이기')+B('pro-preview','미리보기')+'</div><div id="pro-note-preview" hidden></div>')+B('pro-save','요점 저장 후 편집'));const templates={concept:'핵심 개념\n\n정의\n\n예시\n\n확인 질문',compare:'항목 | 특징 | 차이점\n----- | ----- | -----\n     |     |',formula:'공식\n\n단위·변수\n\n풀이 단계\n\n검산',wrong:'틀린 이유\n\n정답의 근거\n\n다음에 확인할 것'};let kind='concept';const note=D('pro-note');note.value=templates.concept;
    function count(){D('pro-note-length').textContent=note.value.length+' / 50,000자';D('pro-note-preview').hidden=true;}note.oninput=count;count();
    D('pro-template').onchange=e=>{const field=D('pro-note');if(Object.values(templates).includes(field.value)||!field.value){kind=e.target.value;field.value=templates[kind];count();}else showToast('작성 내용은 유지했어요. 이어붙이기를 누르면 선택 템플릿을 추가해요.');};
    A('pro-template-append',()=>{const addition=templates[D('pro-template').value];if(!addition||note.value.length+addition.length+2>50000)return showToast('노트 최대 길이를 확인하세요.');note.value+=(note.value?'\n\n':'')+addition;count();});
    A('pro-preview',()=>{const x=D('pro-note-preview');x.hidden=!x.hidden;x.textContent=note.value;});A('pro-save',async()=>{const b=D('pro-save'),title=D('pro-title').value,content=D('pro-note').value;if(b.disabled||data!==owner||currentSubject!==book||!root.isConnected)return;if(!title.trim()||!content.trim())return showToast('제목과 내용을 입력하세요.');b.disabled=true;try{const n=await storeNote(owner,root,title,content);if(root.isConnected&&data===owner){Voyage.close();openNoteEdit(n.id);showToast('저장했어요.');}}catch(e){showToast(e.message);}finally{b.disabled=false;}});}
 function pdf(){
  const owner=data,book=currentSubject,K=window.NoahPdfQuick;
  const root=show('PDF 교재 학습',card('<label>PDF 선택 (30MB 이하)<input id="pro-file" type="file" accept="application/pdf,.pdf"></label><p id="pro-pdf-status" role="status">페이지를 선택해 원문과 추출된 텍스트를 확인하세요.</p><div class="pro-grid">'+B('pro-prev','이전 페이지')+B('pro-next','다음 페이지')+'</div><canvas id="pro-canvas" hidden></canvas><label>추출 텍스트<textarea id="pro-text" rows="8"></textarea></label><small>이미지형 PDF는 기존 OCR 스캔을 사용하세요. 페이지와 텍스트만 노트에 저장합니다.</small>')+B('pro-save','현재 페이지를 요점으로 저장'));
  const st=D('pro-pdf-status'),field=D('pro-text'),save=D('pro-save'),file=D('pro-file'),prev=D('pro-prev'),next=D('pro-next');
  let cv=D('pro-canvas'),doc=null,page=1,token=0,task=null,filename='',job=null,pendingJob=null,busy=false,rendered=false,closed=false;
  const alive=()=>!closed&&root.isConnected&&data===owner&&currentSubject===book;
  const valid=k=>alive()&&k===token;
  function ensure(k){if(!valid(k))throw Error('작업 화면이 바뀌었어요.');}
  function controls(){file.disabled=!K||busy;prev.disabled=busy||!doc||page<=1;next.disabled=busy||!doc||page>=doc.numPages;save.disabled=busy||!rendered||!alive();field.disabled=busy||!rendered;}
  const dispose=j=>{if(j)void j.destroy();};
  function release(){token++;rendered=false;try{task?.cancel();}catch(_){}const old=job,pending=pendingJob;task=job=pendingJob=doc=null;dispose(old);if(pending!==old)dispose(pending);cv.width=cv.height=0;}
  cleanup=()=>{closed=true;release();};
  controls();if(!K){st.textContent='PDF 모듈을 다시 불러와 주세요.';return;}
  async function run(fn){if(busy||!alive())return;busy=true;controls();try{await fn();}catch(e){if(alive())st.textContent=((e?.code==='PDF_ENGINE'||e?.name==='PasswordException'||e?.name==='InvalidPDFException')?K.explainError(e):(e.message||'PDF 작업 실패'))+(rendered?' · 이전 페이지는 유지했어요.':'');}finally{busy=false;if(alive())controls();}}
  async function render(d,n,k){
   ensure(k);st.textContent='페이지 불러오는 중…';
   const p=await K.getPage(d,n);ensure(k);
   const v0=p.getViewport({scale:1}),v=p.getViewport({scale:K.scale(v0.width,v0.height)});
   // Paint a new detached canvas; keep the previous page until the replacement is valid.
   const tmp=document.createElement('canvas');let accepted=false;tmp.width=Math.max(1,Math.ceil(v.width));tmp.height=Math.max(1,Math.ceil(v.height));
   try{
    const ctx=tmp.getContext('2d');if(!ctx)throw Error('페이지 이미지 공간이 부족해요.');ctx.fillStyle='#fff';ctx.fillRect(0,0,tmp.width,tmp.height);
    task=p.render({canvasContext:ctx,viewport:v});await K.waitRender(task);ensure(k);
    let txt='',textFailed=false;try{txt=K.text(await K.readText(p));}catch(_){textFailed=true;}
    ensure(k);
    // No async gap between the canvas swap and matching page/text assignment.
    const old=cv;tmp.id=old.id;tmp.hidden=false;old.replaceWith(tmp);cv=tmp;accepted=true;old.width=old.height=0;
    field.value=txt;page=n;rendered=true;st.textContent=n+' / '+d.numPages+' 페이지'+(txt?'':textFailed?' · 텍스트 추출 실패, 원본 저장 가능':' · 텍스트 없음, 이미지 OCR 사용 가능');
   }finally{task=null;if(!accepted)tmp.width=tmp.height=0;try{p.cleanup?.();}catch(_){}}
  }
  file.onchange=()=>run(async()=>{
   const f=file.files[0];file.value='';if(!f)return;
   const k=++token;st.textContent='PDF 불러오는 중…';
   if(!await K.validFile(f))throw Error('유효한 30MB 이하 PDF를 선택하세요.');
   ensure(k);const lib=await loadPdfJs();ensure(k);
   const bytes=await K.readBytes(f);ensure(k);
   const candidate=K.openTask(lib,bytes);pendingJob=candidate;
   try{
    const loaded=await candidate.promise;ensure(k);
    await render(loaded,1,k);ensure(k);
    const old=job;job=candidate;doc=loaded;filename=f.name;pendingJob=null;dispose(old);
   }finally{if(pendingJob===candidate){pendingJob=null;await candidate.destroy();}}
  });
  prev.onclick=()=>run(async()=>{if(doc&&page>1)await render(doc,page-1,++token);});
  next.onclick=()=>run(async()=>{if(doc&&page<doc.numPages)await render(doc,page+1,++token);});
  save.onclick=()=>run(async()=>{
   if(!rendered||!doc)return;const k=token,title=filename+' · '+page+'쪽',txt=field.value,id=crypto.randomUUID(),ar=cv.height/cv.width,canvas=cv;
   await K.savePage({id,title,txt,ar,current:()=>valid(k)&&rendered&&cv===canvas,capture:()=>K.encodePage(canvasToJpeg(canvas,.86)),put:(id,blob)=>AttDB.put(id,blob),store:(title,txt,att)=>storeNote(owner,root,title,txt,att),remove:id=>AttDB.del(id),referenced:id=>window.ArkHarborCore?.attachmentRefs(allSubjects).includes(id)});
   if(valid(k)){st.textContent='페이지를 요점에 저장했어요.';showToast('페이지를 요점에 저장했어요.');}
  });

 }
 function voice(){
  const owner=data,book=currentSubject,bank=window.NoahTutorEvidence.uniqueQuestions(owner).slice(0,500),responses=new Map();
  const root=show('듣기·말하기 학습',card('<label>언어<select id="pro-lang"><option value="en-US">영어</option><option value="ko-KR">한국어</option></select></label><label>읽기 속도<input type="range" id="pro-rate" min=".5" max="1.5" step=".1" value=".9"></label><p id="pro-vpos"></p><p id="pro-vquestion" hidden></p><p id="pro-vanswer" hidden></p><div class="pro-grid">'+B('pro-speak','문제 듣기')+B('pro-reveal','문제·정답 보기')+B('pro-prev','이전')+B('pro-next','다음')+'</div><label>내 답<input id="pro-response" maxlength="1000"></label>'+B('pro-voice-check','입력한 답 확인')+'<p id="pro-voice-feedback" role="status"></p>'+B('pro-record','음성으로 답 입력')+'<p id="pro-voice-status" role="status"></p><small>음성 인식은 브라우저에 따라 외부 음성 서비스를 사용할 수 있습니다. 이 연습은 학습 점수에 반영하지 않아요.</small>'));
  const R=window.SpeechRecognition||window.webkitSpeechRecognition,field=D('pro-response'),record=D('pro-record'),speak=D('pro-speak'),status=D('pro-voice-status'),lang=D('pro-lang'),rate=D('pro-rate'),layer=D('v-layer');
  let index=0,rec=null,utterance=null,revision=0,closed=false,timer=null,watch=null;
  const alive=()=>!closed&&root.isConnected&&!layer.hidden&&data===owner&&currentSubject===book;
  const visible=()=>alive()&&!document.hidden;
  function cancel(message=''){
   revision++;clearTimeout(timer);clearInterval(watch);timer=watch=null;
   const previous=rec,spoken=utterance;rec=utterance=null;
   if(previous){previous.onresult=previous.onerror=previous.onend=null;try{previous.abort();}catch(_){}}
   if(spoken){spoken.onstart=spoken.onend=spoken.onerror=null;try{window.speechSynthesis?.cancel();}catch(_){}}
   if(alive()){record.textContent='음성으로 답 입력';speak.textContent='문제 듣기';status.textContent=message;}
  }
  function arm(token,ms,message){
   timer=setTimeout(()=>{if(revision===token)cancel(message);},ms);
   watch=setInterval(()=>{if(revision===token&&!visible())cancel();},500);
  }
  const suspend=()=>{const active=!!(rec||utterance);cancel(active?'음성 학습이 중단됐어요. 입력한 답은 유지됩니다.':'');},visibility=()=>{if(document.hidden)suspend();};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',suspend);
  cleanup=()=>{cancel();closed=true;document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',suspend);};
  function render(){cancel();D('pro-vpos').textContent=bank.length?(index+1)+' / '+bank.length:'문제가 없어요.';D('pro-vquestion').hidden=D('pro-vanswer').hidden=true;field.value=responses.get(bank[index]?.id)||'';D('pro-voice-feedback').textContent='';D('pro-prev').disabled=index===0;D('pro-next').disabled=index>=bank.length-1;speak.disabled=!bank.length||!window.speechSynthesis||!window.SpeechSynthesisUtterance;record.disabled=!bank.length||!R;D('pro-reveal').disabled=!bank.length;if(!R)status.textContent='음성 인식을 지원하지 않아 직접 입력할 수 있어요.';}
  render();
  A('pro-prev',()=>{if(alive()&&index>0){responses.set(bank[index].id,field.value);index--;render();}});A('pro-next',()=>{if(alive()&&index<bank.length-1){responses.set(bank[index].id,field.value);index++;render();}});
  lang.onchange=()=>cancel();rate.onchange=()=>cancel();field.oninput=()=>{if(rec)cancel('직접 입력을 이어갈 수 있어요.');D('pro-voice-feedback').textContent='';};
  A('pro-voice-check',()=>{if(!alive()||!bank[index])return;const q=bank[index],result=window.NoahStudioCore.matchAnswer(field.value,q);D('pro-voice-feedback').textContent=result==='unknown'?'답을 입력하세요.':result==='match'?'저장된 정답과 일치합니다.':'정답과 직접 비교하세요. 표현이 다르다고 반드시 오답은 아닙니다.';if(result!=='unknown')D('pro-reveal').click();});
  A('pro-speak',()=>{
   if(!visible()||!bank[index]||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
   if(utterance){cancel('재생을 중지했어요.');return;}
   cancel();const token=revision,position=index;
   try{
    const u=new window.SpeechSynthesisUtterance([bank[index].question,...Object.entries(bank[index].choices||{}).map(([k,v])=>k+'. '+v)].join('. '));utterance=u;u.lang=lang.value;u.rate=Math.max(.5,Math.min(1.5,+rate.value||.9));
    const valid=()=>visible()&&revision===token&&index===position&&utterance===u;
    speak.textContent='재생 중지';status.textContent='음성을 준비하고 있어요.';
    u.onstart=()=>{if(valid())status.textContent='문제 재생 중…';};
    u.onend=()=>{if(utterance===u&&revision===token){utterance=null;u.onstart=u.onend=u.onerror=null;cancel('재생이 끝났어요.');}};
    u.onerror=()=>{if(utterance===u&&revision===token)cancel('음성 재생에 실패했어요. 다시 시도하세요.');};
    arm(token,90000,'음성 재생 시간이 초과됐어요. 다시 시도하세요.');window.speechSynthesis.speak(u);
   }catch(_){cancel('음성 재생에 실패했어요.');}
  });
  A('pro-reveal',()=>{const q=bank[index];if(!alive()||!q)return;D('pro-vquestion').textContent=q.question;D('pro-vanswer').textContent='정답: '+(q.choices?.[q.answer]||q.answer);D('pro-vquestion').hidden=D('pro-vanswer').hidden=false;});
  A('pro-record',()=>{if(!visible()||!R||!bank[index])return;if(rec){cancel('음성 인식을 취소했어요.');return;}cancel();const token=revision,position=index,initial=field.value;try{
   const current=new R();rec=current;current.lang=lang.value;current.continuous=false;current.interimResults=false;record.textContent='음성 인식 취소';status.textContent='음성 인식 중…';
   const valid=()=>visible()&&revision===token&&index===position&&rec===current;
   current.onresult=e=>{
    if(rec!==current||revision!==token)return;if(!valid()){cancel();return;}
    if(field.value!==initial){cancel('입력한 답을 그대로 유지했어요.');return;}
    const results=e?.results,start=Number.isSafeInteger(e?.resultIndex)&&e.resultIndex>=0?e.resultIndex:0,parts=[];
    for(let j=start;j<(results?.length||0);j++){const result=results[j],value=result?.[0]?.transcript;if(result?.isFinal===true&&typeof value==='string'&&value.trim())parts.push(value.trim());}
    if(!parts.length)return;
    field.value=(initial+(initial&&!/\s$/.test(initial)?' ':'')+parts.join(' ')).slice(0,1000);cancel('음성 답변을 입력했어요.');
   };
   current.onerror=e=>{if(rec===current&&revision===token)cancel(e?.error==='not-allowed'?'마이크 권한을 확인하거나 직접 입력하세요.':e?.error==='no-speech'?'음성을 감지하지 못했어요. 다시 시도하세요.':'음성 인식에 실패했어요. 직접 입력하거나 다시 시도하세요.');};
   current.onend=()=>{if(rec===current&&revision===token){rec=null;current.onresult=current.onerror=current.onend=null;cancel('인식된 답변이 없어요. 다시 시도하거나 직접 입력하세요.');}};
   arm(token,60000,'음성 인식 시간이 초과됐어요. 직접 입력하거나 다시 시도하세요.');current.start();
  }catch(_){cancel('마이크 권한을 확인하세요.');}});
 }
 function search(){
   const root=show('통합 검색',card('<input id="pro-query" type="search" placeholder="공책·단어·개념 검색" maxlength="160"><small>정확한 단어 및 등록된 한영 용어를 함께 찾습니다.</small><div id="pro-results"></div>')+B('pro-go','기존 상세 검색'));
   const input=D('pro-query'),out=D('pro-results');let delay;
   const stale=()=>showToast('원본이 수정 또는 삭제되었어요. 다시 검색해 주세요.');
   function draw(){if(!root.isConnected)return;const hits=C.search(allSubjects,input.value);out.innerHTML=hits.map((r,i)=>B('pro-hit-'+i,r.name+' · '+r.title+(r.related?' (연관어)':''))).join('')||(input.value.trim()?'<p>검색 결과가 없어요.</p>':'');
     hits.forEach((r,i)=>A('pro-hit-'+i,()=>{if(!root.isConnected)return;if(!dataReady||loadFailed||storageBlocked||Rescue.lock()||!Object.hasOwn(allSubjects,r.name)||!C.searchCurrent(allSubjects,r))return stale();
       Voyage.close();if(!ready()||currentSubject!==r.name)selectSubject(r.name);
       const q=C.searchCurrent(allSubjects,r);if(!ready()||currentSubject!==r.name||!q)return stale();
       if(r.type==='note')openNoteEdit(q.id);else Voyage.teacher(q,search);
     }));
   }
   input.oninput=()=>{clearTimeout(delay);out.replaceChildren();delay=setTimeout(draw,130);};cleanup=()=>clearTimeout(delay);A('pro-go',()=>route('search'));
 }
 function safe(){
  const root=show('데이터 보호',card('<p>공책 '+Object.keys(allSubjects).length+'개 · 첨부 이미지 확인 · 기존 자동 백업 확인</p><p id="pro-checkstatus" role="status"></p>')+B('pro-check','첨부 파일과 백업 점검')+B('pro-backup','백업 검증·복원')+B('pro-account','로그인·계정 백업'));
  const b=D('pro-check'),status=D('pro-checkstatus');let running=false;
  A('pro-check',async()=>{
   if(running||!root.isConnected)return;running=true;b.disabled=true;
   const books=allSubjects,scope=syncRetryScope(),refs=ArkHarborCore.attachmentRefs(books),refKey=JSON.stringify(refs);let stored=0,visibleOnly=0,unreadable=0,i=0;
   const active=()=>root.isConnected&&!D('v-layer').hidden;
   const current=()=>{const now=syncRetryScope();return active()&&allSubjects===books&&now.epoch===scope.epoch&&now.pw===scope.pw;};
   const guard=()=>{if(!current())throw Error('check context changed');};
   async function read(work){let timer;try{return await Promise.race([Promise.resolve().then(work),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('check timeout')),10000);})]);}finally{clearTimeout(timer);}}
   try{
    for(const id of refs){guard();const durable=await read(()=>AttDB.getPersistent(id));guard();if(durable?.size>0)stored++;else{const visible=await read(()=>AttDB.get(id));guard();if(visible?.size>0)visibleOnly++;else unreadable++;}status.textContent='첨부 확인 '+(++i)+' / '+refs.length;}
    const snaps=await read(()=>SnapDB.all());guard();if(JSON.stringify(ArkHarborCore.attachmentRefs(allSubjects))!==refKey)throw Error('check references changed');
    status.textContent='첨부 '+refs.length+'개 · 영구 저장 읽기 확인 '+stored+'개 · 영구 저장 미확인(읽을 수 있는 사본 있음) '+visibleOnly+'개 · 읽기 불가 '+unreadable+'개 · 조회된 로컬 스냅샷 '+snaps.length+'개. 원본 일치와 전체 백업 무결성은 별도 검증이 필요해요.';
   }catch(_){if(active())status.textContent='점검을 완료하지 못했어요. 공책·계정·저장소 상태를 확인하고 다시 시도하세요.';}
   finally{running=false;if(active())b.disabled=false;}
  });
  A('pro-backup',()=>route('backup'));A('pro-account',()=>{clear();Voyage.accountView();});
 }
 function home(){const m=ArkCore.aggregate(allSubjects,t());show('홈 화면 바로가기',card('<h3>오늘의 학습</h3><p>예정 복습 '+m.due+'개 · 풀이 '+m.done+'회</p>'+Object.entries(allSubjects).filter(([,b])=>b.goal?.examDate).map(([n,b])=>'<p>'+E(n)+' · '+E(b.goal.examDate)+'</p>').join('')+'<small>지원하는 설치형 브라우저에서 앱 아이콘 길게 누르기 바로가기를 이용할 수 있습니다. iOS 네이티브 위젯은 별도 앱이 필요합니다.</small>')+B('pro-review-go','복습')+B('pro-scan-go','스캔')+B('pro-report-go','리포트'));A('pro-review-go',()=>route('mission'));A('pro-scan-go',()=>route('scan'));A('pro-report-go',reports);}
 let quickRunning=false;
 function quick(){
  if(quickRunning||!ready()||loadFailed||storageBlocked||Rescue.lock())return false;
  try{
   const u=new URL(location.href),k=u.searchParams.get('quick');
   if(!['review','scan','report'].includes(k)||u.searchParams.has('share')||u.searchParams.has('group')||!D('v-layer')?.hidden||D('aipanel')?.style.display==='flex')return false;
   quickRunning=true;
   if(k==='report')reports();else route(k==='review'?'mission':'scan');
   const opened=k==='scan'?D('panel-scaninput')?.classList.contains('active'):!D('v-layer')?.hidden;
   if(opened){u.searchParams.delete('quick');history.replaceState(null,'',u);return true;}
   return false;
  }catch(_){return false;}finally{quickRunning=false;}
 }
 window.addEventListener('pageshow',()=>quick());
 const views={safe,tutor,review,ocr,plan,errors,variant,reports,exam,notes,pdf,voice,search,home};
 window.NoahPro={open,profile,context,quick};
})();
