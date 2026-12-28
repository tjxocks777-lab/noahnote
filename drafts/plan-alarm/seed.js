/* 계획과 알람 시험판 예시 공책 (v20261228-U). 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');if(!localStorage.getItem('nn-paper'))localStorage.setItem('nn-paper','ring');}catch(_){}
 const N='알람 예시';let first=false;
 if(!allSubjects[N]){
  first=true;const s=emptySubjectData(),d=todayStr();
  s.studyDiary={'pref:jobs':{events:[{id:'j1',title:'단어 외우기',duration:60,at:1},{id:'j2',title:'오답 다시 보기',duration:40,at:1}]},'pref:routines':{events:[{id:'z',sleep:true,title:'잠',time:'00:30',duration:390,repeat:'daily',at:1},{id:'l',title:'점심',time:'12:30',duration:50,repeat:'daily',at:1},{id:'v',title:'저녁',time:'18:30',duration:50,repeat:'daily',at:1}]},['week:'+addDays(NoahDiary.week(d),-7)]:{rvAt:1}};
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(!currentSubject)selectSubject(N);
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
 if(/[?&]quick=/.test(location.search))return;
 setTimeout(()=>{document.querySelector('[data-na-tab=journal]')?.click();setTimeout(()=>{if(first&&!document.querySelector('dialog[open]')){NoahDiary.planOpen?.(2);if(!document.querySelector('#dp-plan'))document.querySelector('#study-diary [data-sd=wizard]')?.click();}},500);},400);
};go();})();
