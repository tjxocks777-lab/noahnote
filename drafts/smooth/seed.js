/* 빠르기 시험판 예시 공책: 단어 2,320개와 문제 580개. 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');if(!localStorage.getItem('nn-paper'))localStorage.setItem('nn-paper','grid');}catch(_){}
 const N='카드 2,900장';
 if(!allSubjects[N]){
  const s=emptySubjectData(),t=todayStr(),W=`abundant|풍부한|형용사|The region has abundant natural resources.|그 지역은 천연자원이 풍부하다.
accommodate|수용하다, 편의를 봐주다|동사|The hall can accommodate 300 guests.|그 홀은 손님 300명을 수용할 수 있다.
accomplish|이루다, 해내다|동사|She accomplished her goal in a year.|그녀는 1년 만에 목표를 이뤘다.
adequate|충분한, 알맞은|형용사|Make sure you get adequate sleep.|충분히 자도록 하세요.
adjacent|인접한, 가까운|형용사|The hotel is adjacent to the station.|호텔은 역 바로 옆에 있다.
allocate|할당하다, 배정하다|동사|We allocated more funds to training.|우리는 교육에 자금을 더 배정했다.
annual|매년의, 연간의|형용사|The annual report is ready.|연례 보고서가 준비됐다.
anticipate|예상하다, 기대하다|동사|We anticipate a busy weekend.|우리는 바쁜 주말을 예상한다.
approve|승인하다|동사|The manager approved the budget.|관리자가 예산을 승인했다.
assess|평가하다|동사|Experts will assess the damage.|전문가들이 피해를 평가할 것이다.
attain|달성하다, 얻다|동사|He attained a high score.|그는 높은 점수를 얻었다.
available|이용할 수 있는|형용사|Tickets are available online.|표는 온라인에서 살 수 있다.
beneficial|유익한, 이로운|형용사|Walking is beneficial to your health.|걷기는 건강에 이롭다.
candidate|후보자, 지원자|명사|We interviewed five candidates.|우리는 지원자 다섯 명을 면접했다.
collaborate|협력하다|동사|The two teams collaborated closely.|두 팀은 긴밀히 협력했다.
commute|통근하다; 통근|동사|I commute to work by subway.|나는 지하철로 출근한다.
comply|따르다, 준수하다|동사|All staff must comply with the rules.|모든 직원은 규칙을 따라야 한다.
consecutive|연속적인|형용사|It rained for five consecutive days.|5일 연속으로 비가 왔다.
eligible|자격이 있는|형용사|You are eligible for a refund.|환불을 받을 자격이 있습니다.
postpone|미루다, 연기하다|동사|The meeting was postponed until Friday.|회의는 금요일로 미뤄졌다.
reluctant|꺼리는, 마지못해 하는|형용사|He was reluctant to speak.|그는 말하기를 꺼렸다.
renovate|보수하다, 새로 고치다|동사|They renovated the old library.|그들은 오래된 도서관을 보수했다.
tentative|임시의, 잠정적인|형용사|Here is a tentative schedule.|여기 임시 일정표가 있습니다.
thorough|철저한, 빈틈없는|형용사|A thorough check is required.|철저한 점검이 필요하다.`.split('\n').map(x=>x.split('|'));
  for(let i=0;i<2320;i++){const d=Math.floor(i/58),x=W[(i*7+d*5)%W.length];
   s.questions.push({id:'m'+i,type:'memo',part:'토익 Day '+(d+1),question:x[0],answer:x[1],explanation:x[2]+'\n'+x[3]+'\n'+x[4],nextReviewDate:addDays(t,i%9-3),createdAt:addDays(t,-(i%60)),box:0,correctCount:i%7,favorite:i%9===0});}
  const G=['시제','수일치','관계대명사','분사','가정법','전치사','접속사','비교','도치','어휘'];
  for(let i=0;i<580;i++){const x=W[i%W.length],o=[x[0],...[1,2,3].map(k=>W[(i*3+k*5+1)%W.length][0])],r=i%4;[o[0],o[r]]=[o[r],o[0]];
   s.questions.push({id:'q'+i,type:'quiz',part:'문법 '+G[i%10],question:'다음 뜻에 알맞은 단어는? '+x[1],choices:{A:o[0],B:o[1],C:o[2],D:o[3]},answer:'ABCD'[r],explanation:x[3]+'\n'+x[4],nextReviewDate:addDays(t,i%9-3),createdAt:addDays(t,-(i%60)),box:0,correctCount:i%5,wrongCount:i%4===0?1:0});}
  for(let i=0;i<40;i++)s.notes.push({id:'n'+i,title:G[i%10]+' 정리 '+(Math.floor(i/10)+1),content:'핵심: '+G[i%10]+'의 기본 규칙\n- 문장의 동사를 먼저 찾는다\n- 시간을 나타내는 말을 확인한다\n예) He said he was tired.',part:'문법 '+G[i%10],createdAt:t});
  s.studyDiary={['day:'+t]:{tasks:[{id:'a',title:'단어 외우기',done:false},{id:'b',title:'문제 풀기',done:false}]},['week:'+addDays(NoahDiary.week(t),-7)]:{rvAt:1}};
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(!currentSubject)selectSubject(N);
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
};go();})();
