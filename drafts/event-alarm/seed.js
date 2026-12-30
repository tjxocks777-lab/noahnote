/* 일정 알람 시험판 예시 공책 (v20261230-H). 열면 일정을 고치는 창이 바로 뜬다. 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const N='일정 예시',go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');if(!localStorage.getItem('nn-paper'))localStorage.setItem('nn-paper','ring');}catch(_){}
 const today=todayStr();
 if(!allSubjects[N]){
  const s=emptySubjectData(),far=addDays(today,16);
  s.studyDiary={['day:'+far]:{events:[{id:'zoom',title:'줌 모임',time:'20:00',duration:120}]},['week:'+addDays(NoahDiary.week(today),-7)]:{rvAt:1}};
  allSubjects[N]=s;selectSubject(N);await saveData();try{localStorage.setItem('try-day',far);}catch(_){}
 }else if(!currentSubject)selectSubject(N);
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
 if(/[?&]quick=/.test(location.search))return;
 setTimeout(()=>{document.querySelector('[data-na-tab=journal]')?.click();setTimeout(()=>{
  const day=localStorage.getItem('try-day'),i=document.querySelector('#study-diary [data-date-select]');if(!i||!day||day<today||document.querySelector('dialog[open]'))return;
  i.value=day;i.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(()=>document.querySelector('#study-diary [data-sd=quick-edit][data-id=zoom]')?.click(),300);
 },600);},400);
};go();})();
