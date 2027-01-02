/* 시뮬레이터 시험용 예시 공책. 앱에는 들어가지 않는다 (v20261231-J) */
(()=>{const go=()=>{
 if(typeof dataReady==='undefined'||!dataReady||!window.NoahWord||typeof NoahReviewPriority==='undefined')return setTimeout(go,80);
 for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');localStorage.setItem('noah-note-sync-hint','off');localStorage.setItem('noah-note-visit','off');localStorage.setItem('noah-note-last-backup',todayStr());
 if(!allSubjects['토익']){
  const t=todayStr(),y=addDays(t,-1),s=emptySubjectData(),h=emptySubjectData();
  'adjacent 인접한|allocate 할당하다|amend 수정하다|anticipate 예상하다|appoint 임명하다|assess 평가하다|attire 복장|audit 감사|authorize 허가하다|banquet 연회|bid 입찰|brochure 안내 책자|bulk 대량|candidate 후보자|certify 증명하다|clarify 명확하게 하다'.split('|').forEach((x,i)=>{const k=x.indexOf(' ');
   s.questions.push({id:'w'+i,type:'memo',part:'Day '+(1+(i>>2)),question:x.slice(0,k),answer:x.slice(k+1),wrongCount:0,correctCount:1,box:1,nextReviewDate:i<9?t:addDays(t,i%3+1),studyStart:addDays(t,-5),studyDay:y,lastReviewed:Date.parse(y+'T11:00:00Z'),recall:[[y,1,3,0,'']]});});
  s.goal={name:'토익 시험',examDate:addDays(t,12)};
  s.arkFocus={f1:{day:t,minutes:80,title:'개념 정리',spans:[[+new Date(t+'T09:05:00'),+new Date(t+'T10:25:00')]]}};
  const day=(k,l)=>s.studyDiary['day:'+k]={tasks:l.map(([title,,done],i)=>({id:k+i,title,done:!!done})),events:l.filter(x=>x[1]).map(([title,time],i)=>({id:'e'+k+i,title,time,duration:60}))};
  s.studyDiary={...s.studyDiary};day(t,[['개념 정리','09:00',1],['단어 외우기','13:00'],['문제 풀기','15:30'],['오답 다시 보기','20:00'],['단어장 정리하기','']]);
  s.studyDiary['pref:routines']={events:[['아침 운동','07:00',40],['점심','12:00',60],['알바','17:00',120],['저녁','19:00',50]].map(([title,time,duration],i)=>({id:'r'+i,title,time,duration,repeat:'daily',kind:'life',since:addDays(t,-9)}))};day(addDays(t,1),[['오답 다시 보기','19:00']]);
  for(const k of Object.keys(allSubjects))delete allSubjects[k];allSubjects['토익']=s;allSubjects['한국사']=h;lastSubject='토익';currentSubject=null;persistBlob();
 }
 $id('cover-screen').style.display='none';$id('app-shell').style.display='none';$id('subject-picker').style.display='block';renderSubjectList();
};go();})();
