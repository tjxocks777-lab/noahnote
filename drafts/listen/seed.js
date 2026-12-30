/* 이어 듣기 시험판 예시 공책. 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');}catch(_){}
 const N='토익 단어 예시';
 if(!allSubjects[N]){
  const s=emptySubjectData(),d=todayStr();
  const W=`abundant|풍부한|형용사|The region has abundant natural resources.|그 지역은 천연자원이 풍부하다.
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
  W.forEach((x,i)=>{
   const q={id:'m'+i,type:'memo',part:'토익 Day 1',question:x[0],answer:x[1],explanation:x[2]+'\n'+x[3]+'\n'+x[4],nextReviewDate:d,createdAt:d,box:0,correctCount:[0,1,3,0,2,5,4,0,1,2][i%10],favorite:i===3||i===12};
   if(i%5===4){const w=x[0].replace(/e$/,'');q.explanation=x[2];q.kpx=x[3].replace(new RegExp(w+'\\w*','i'),'**$&**')+'\n→ '+x[4];}   // 앱이 만들어 준 예문
   s.questions.push(q);});
  [['take off','이륙하다; 벗다'],['put off','미루다'],['look into','조사하다'],['carry out','수행하다'],['turn down','거절하다; 줄이다'],['run out of','~을 다 써 버리다'],['come up with','생각해 내다'],['account for','설명하다; 차지하다'],['get rid of','없애다'],['call off','취소하다'],['set up','설치하다, 세우다'],['deal with','다루다, 처리하다'],['in charge of','~을 맡은'],['on behalf of','~을 대신하여']].forEach((x,i)=>s.questions.push({id:'p'+i,type:'memo',part:'토익 Day 2',question:x[0],answer:x[1],nextReviewDate:d,createdAt:d,box:0,correctCount:i%4}));
  [['위화도 회군','1388년, 이성계가 군대를 돌려 권력을 잡은 사건','요동 정벌에 반대한 것이 계기'],['과전법','신진 사대부의 경제 기반이 된 토지 제도','1391년 시행, 경기 지역에 한해 지급'],['의정부 서사제','6조의 일을 의정부가 먼저 심의하는 제도','세종 때 실시'],['경국대전','조선의 기본 법전','세조 때 시작해 성종 때 완성'],['대동법','공물을 쌀로 내게 한 제도','광해군 때 경기도에서 처음 시행']].forEach((x,i)=>s.questions.push({id:'h'+i,type:'memo',part:'한국사 1단원',question:x[0],answer:x[1],explanation:x[2],nextReviewDate:d,createdAt:d,box:0,correctCount:i%3}));
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(!currentSubject)selectSubject(N);
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
};go();})();
