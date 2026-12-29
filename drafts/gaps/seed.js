/* 단어마다 다른 복습 간격 시험판 예시 공책 (v20261230-C). 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const N='토익 예시',P=globalThis.NoahReviewPriority;
/* o 맞힘, s 느리게 맞힘, x 틀림. 기록을 앱과 같은 계산으로 하루씩 쌓아 오늘 복습에 나오게 한다 */
const OLD=[['negotiate','협상하다','ooo'],['invoice','송장','oo'],['deadline','마감일','oooo'],['itinerary','여행 일정표','xxoo'],['facilitate','용이하게 하다','xoxo'],['deteriorate','악화되다','xxxo'],['consecutive','연속적인','sss'],['warranty','보증','oooox'],['obsolete','구식의','oxoo']];
const NEW=[['audit','감사, 회계 검사'],['banquet','연회'],['fragile','깨지기 쉬운'],['merger','합병'],['prior','이전의'],['enclosed','동봉된']];
const LADDER=[1,1,3,7,14,30,60,120],gap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5),past=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?addDays(d,-1):d;
function grown(q,seq,d){
 const play=start=>{const x={...q,recall:[]};let t=start;for(const c of seq){
   x.studyStart||=t;x.studyDay=t;x.lastReviewed=Date.parse(t+'T03:00:00Z');x.recall=[...x.recall,[t,c==='x'?0:1,c==='s'?14:3,c==='s'?1:0,'']].slice(-6);
   if(c==='x'){Object.assign(x,{lastWrong:t,wrongCount:x.wrongCount+1,correctCount:0,mastered:false,box:0});t=addDays(t,1);}
   else{x.correctCount++;x.mastered=x.correctCount>=3;x.box=x.mastered?2:1;const r=P.memory(x,t,c==='s');x.mem=r.mem;t=addDays(t,r.days);}
   x.nextReviewDate=t;}return x;};
 const first=play('2026-01-05');return play(addDays(d,-gap('2026-01-05',first.nextReviewDate)));
}
function later(s){
 for(const q of s.questions){for(const k of ['studyStart','studyDay','lastWrong','nextReviewDate','retryOkOn','gameMissDay','guessDay'])if(q[k])q[k]=past(q[k]);if(typeof q.lastReviewed==='number')q.lastReviewed-=864e5;if(Array.isArray(q.recall))q.recall=q.recall.map(([d,...x])=>[past(d),...x]);if(q.mem)q.mem=[q.mem[0],q.mem[1],past(q.mem[2]),q.mem[3]];}
 s.goal={...s.goal,examDate:past(s.goal.examDate)};for(const k of ['history','todayProgress','harborDaily'])delete s[k];s.history={};
}
const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');if(!localStorage.getItem('nn-paper'))localStorage.setItem('nn-paper','grid');}catch(_){}
 const u=new URL(location.href).searchParams,d=todayStr();
 if(!allSubjects[N]){
  const s=Object.assign(emptySubjectData(),{intervalMigrated:true,masterAt3:true}),mk=([w,m],i,part)=>({id:part+i,type:'memo',part,question:w,answer:m,wrongCount:0,correctCount:0,nextReviewDate:d});
  OLD.forEach((r,i)=>s.questions.push(grown(mk(r,i,'Day 1'),r[2],d)));NEW.forEach((r,i)=>s.questions.push(mk(r,i,'Day 2')));
  s.goal={name:'토익 시험',examDate:addDays(d,45),week:[0,1,2,3,4,5,6]};const w=NoahDiary.week(d);s.studyDiary={['week:'+addDays(w,-7)]:{rvAt:1}};
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(currentSubject!==N)selectSubject(N);
 if(u.has('later')){history.replaceState(null,'','/');later(data);await saveData();try{for(const k of Object.keys(localStorage))if(/^noah-note-(course|block):/.test(k))localStorage.removeItem(k);}catch(_){}location.reload();return;}
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
 setTimeout(()=>document.querySelector('[data-na-tab=review]')?.click(),400);
 /* 시험판에만 있는 표: 단어마다 다음 복습이 며칠 뒤인지 예전 방식과 나란히 보여 준다 */
 const css=document.createElement('style');css.textContent='#try-b{position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:38;min-height:44px;padding:0 14px;border:1px solid #8a7c5c;border-radius:6px;background:#fffdf4;color:#3c372e;font:500 14px sans-serif;box-shadow:0 2px 8px #0003}#try-b[hidden]{display:none}#try{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;border:0;padding:calc(14px + env(safe-area-inset-top)) 16px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;background:#fffdf4;color:#3c372e;font:400 14px/1.5 sans-serif;overflow:auto}#try h2{font:700 18px sans-serif;margin:0 0 4px}#try p{margin:0 0 10px}#try table{width:100%;border-collapse:collapse}#try td,#try th{padding:9px 4px;border-bottom:1px solid #e4dcc6;text-align:left;white-space:nowrap;font-size:14px}#try td:nth-child(n+3),#try th:nth-child(n+3){text-align:right}#try td:last-child{font-weight:700}#try i{font-style:normal;letter-spacing:2px}#try div{display:flex;gap:8px;margin-top:14px}#try button{flex:1;min-height:48px;border:1px solid #8a7c5c;border-radius:6px;background:#fff;color:#3c372e;font:500 14px sans-serif}';document.head.append(css);
 const b=document.createElement('button');b.type='button';b.id='try-b';b.textContent='시험판: 단어별 복습 날짜';document.body.append(b);
 const box=document.createElement('dialog');box.id='try';document.body.append(box);
 b.onclick=()=>{const t=todayStr(),seen=data.questions.filter(q=>q.recall?.length).sort((x,y)=>x.nextReviewDate<y.nextReviewDate?-1:x.nextReviewDate>y.nextReviewDate?1:0);
  const when=n=>n<=0?'오늘':n+'일 뒤';
  box.innerHTML='<h2>단어별 다음 복습</h2><p>○ 맞힘, △ 느리게 맞힘, × 틀림. 예전 방식은 이어서 맞힌 횟수로만 날짜를 정해요.'+(seen.some(q=>q.studyDay===t)?'':' <b>먼저 학습 시작을 눌러 단어를 풀고 오면 날짜가 달라져요.</b>')+'</p><table><tr><th>단어</th><th>기록</th><th>예전</th><th>이제</th></tr>'+seen.map(q=>{const last=q.studyDay||t,o=q.lastWrong===last?1:LADDER[Math.min(Math.max(q.correctCount,1),8)-1];
   return '<tr><td>'+escapeHtml(q.question)+'</td><td><i>'+q.recall.map(r=>r[1]?(r[3]?'△':'○'):'×').join('')+'</i></td><td>'+when(gap(t,addDays(last,o)))+'</td><td>'+when(gap(t,q.nextReviewDate))+'</td></tr>';}).join('')+'</table><div><button type="button" id="try-day">하루 지나기</button><button type="button" id="try-x">닫기</button></div>';
  box.querySelector('#try-day').onclick=()=>{location.href='/?later=1';};box.querySelector('#try-x').onclick=()=>box.close();box.showModal();};
 setInterval(()=>{b.hidden=!!document.querySelector('dialog[open]')||syncUiBusy();},400);
};go();})();
