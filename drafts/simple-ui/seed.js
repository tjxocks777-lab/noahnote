/* 시험판 예시 공책. 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{localStorage.setItem('noah-note-tut-practice','1');localStorage.setItem('noah-note-tut-done','1');localStorage.setItem('nn-plan-intro-seen','1');}catch(_){}
 const N='토익 (예시)';
 if(!allSubjects[N]){
  const s=emptySubjectData(),d=todayStr(),p=n=>String(n).padStart(2,'0');
  const W=[['Day 1','reluctant','꺼리는, 마지못해 하는'],['Day 1','thorough','철저한, 빈틈없는'],['Day 1','postpone','미루다, 연기하다'],['Day 1','eligible','자격이 있는'],['Day 1','renovate','보수하다, 새로 고치다'],['Day 2','reimburse','돈을 돌려주다'],['Day 2','tentative','임시의, 잠정적인'],['Day 2','comply','따르다, 지키다'],['Day 2','inventory','재고, 물품 목록'],['Day 2','approximately','대략, 거의']];
  W.forEach((x,i)=>s.questions.push({id:'m'+i,type:'memo',part:x[0],question:x[1],answer:x[2],nextDate:d}));
  const Q=[['RC5','If you have any questions, please contact the _____ at the following address.',['represent','representative','representing','represented'],'B','관사 the 뒤에는 명사가 와요.',1],['RC5','The manager reviewed the report _____ before the meeting.',['care','careful','carefully','caring'],'C','동사 reviewed를 꾸미는 말이라 부사가 와요.',0],['RC5','All employees must submit the form _____ Friday.',['by','until','during','since'],'A','끝내야 하는 때는 by로 말해요.',1],['RC6','The new office is _____ located near the station.',['convenience','convenient','conveniently','conveniences'],'C','과거분사 located를 꾸미는 부사가 와요.',0]];
  Q.forEach((x,i)=>s.questions.push({id:'q'+i,type:'quiz',part:x[0],question:x[1],choices:{A:x[2][0],B:x[2][1],C:x[2][2],D:x[2][3]},answer:x[3],explanation:x[4],wrongCount:x[5],nextDate:d}));
  const K=(id,part,title,o)=>s.notes.push({id,part,title,content:kpFromScan({category:part,title,...o}).content,att:[]});
  K('n1','문법','가정법 과거',{core:'지금 사실과 반대로 말할 때 써요.',shape:'formula',body:['If + 주어 + 과거동사,','주어 + would + 동사원형'],example:'If I were you, I would go.',gloss:'내가 너라면 갈 텐데.',trap:['모양은 과거지만 뜻은 지금이에요.']});
  K('n2','문법','명사 앞자리',{core:'명사 바로 앞이 비어 있으면 형용사를 골라요.',shape:'list',body:['관사 + 형용사 + 명사'],example:'a thorough review',gloss:'꼼꼼한 검토'});
  K('n3','전치사','by와 until',{core:'끝내는 때는 by, 이어지는 때는 until이에요.',shape:'list',body:['by: 그때까지 끝낸다','until: 그때까지 계속한다'],example:'Submit it by Friday.',gloss:'금요일까지 내세요.'});
  K('n4','어휘','헷갈리는 형용사',{core:'모양이 비슷해도 뜻이 달라요.',shape:'list',body:['considerable: 상당한','considerate: 배려하는'],example:'a considerable amount',gloss:'상당한 양'});
  const now=new Date(),h=Math.min(Math.max(now.getHours(),2),20),at=(x,m)=>new Date(now.getFullYear(),now.getMonth(),now.getDate(),x,m).getTime();
  s.studyDiary={['day:'+d]:{minutes:150,tasks:[{id:'t1',title:'단어 외우기',done:true,mins:60},{id:'t2',title:'문제 풀기',done:false,mins:60},{id:'t3',title:'개념 정리',done:false,mins:40}],events:[{id:'e1',title:'단어 외우기',time:p(h-2)+':00',duration:60,band:true},{id:'e2',title:'문제 풀기',time:p(h+1)+':00',duration:60,band:true},{id:'e3',title:'개념 정리',time:p(h+2)+':30',duration:40,band:true}]}};
  s.arkFocus={f1:{day:d,minutes:52,title:'단어 외우기',kind:'focus',spans:[[at(h-2,2),at(h-2,54)]]}};
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(!currentSubject)selectSubject(N);
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
};go();})();
