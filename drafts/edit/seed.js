/* 수정·삭제 시험판 예시 공책. 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');}catch(_){}
 const N='수정 예시';
 if(!allSubjects[N]){
  const s=emptySubjectData(),d=todayStr(),q=(id,part,question,answer,x)=>s.questions.push({id,part,question,answer,choices:null,explanation:'',nextReviewDate:d,createdAt:d,box:0,correctCount:0,wrongCount:0,...x});
  [['The manager will _____ the budget next week.','approve','approval','approving','approved','A','조동사 will 뒤에는 동사원형이 와요.'],['All staff must comply _____ the safety rules.','to','with','for','at','B','comply with: ~을 따르다'],['The report was _____ written by the new team.','care','careful','carefully','caring','C','동사 written을 꾸미는 부사 자리예요.'],['Ms. Kim has worked here _____ 2019.','for','during','until','since','D','시작한 때 앞에는 since를 써요.'],['The hotel is _____ to the station.','adjacent','adjacently','adjacency','adjoin','A','be adjacent to: ~에 인접하다']].forEach(([t,A,B,C,D,a,e],i)=>q('q'+i,'기타',t,a,{choices:{A,B,C,D},explanation:e,wrongCount:i%2}));
  [['1388년 이성계가 군대를 돌려 권력을 잡은 사건은?','위화도 회군'],['조선의 기본 법전은?','경국대전']].forEach(([t,a],i)=>q('h'+i,'한국사',t,a));
  [['annual','연간의'],['approve','승인하다'],['budget','예산'],['deadline','마감일'],['invoice','송장']].forEach(([t,a],i)=>q('m'+i,'Day 1',t,a,{type:'memo'}));
  [['주어 자리','동사 앞에 명사가 온다'],['목적어 자리','타동사나 전치사 뒤에 명사가 온다'],['소유격 뒤','소유격 다음에는 명사가 온다']].forEach(([t,a],i)=>q('r'+i,'명사 자리',t,a,{type:'memo'}));
  [['대명사','인칭대명사의 격','■ 한 줄 핵심\n주어 자리에는 주격, 목적어 자리에는 목적격을 쓴다\n■ 비교\n주격 | 주어 자리 | he, she, they\n목적격 | 동사와 전치사 뒤 | him, her, them\n■ 예시\nShe called him yesterday.\n→ 그녀가 어제 그에게 전화했다'],['대명사','재귀대명사','■ 한 줄 핵심\n주어와 목적어가 같은 사람이면 재귀대명사를 쓴다\n■ 예시\nHe introduced himself.\n→ 그는 자기를 소개했다'],['전치사','시간의 전치사','■ 한 줄 핵심\nat은 시각, on은 날짜, in은 달과 해 앞에 쓴다'],['기타','시험 전에 볼 것','시간 배분을 먼저 정한다.\n모르는 문제는 표시하고 넘어간다.']].forEach(([part,title,content],i)=>s.notes.push({id:'n'+i,part,title,content,strokes:[],att:[],createdAt:d}));
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(!currentSubject)selectSubject(N);
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
};go();})();
