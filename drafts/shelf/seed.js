/* 시험판 예시 공책. 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const go=()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,80);
 const W='reluctant 꺼리는|thorough 철저한|postpone 미루다|eligible 자격이 있는|renovate 보수하다|reimburse 돈을 돌려주다|adjacent 인접한|allocate 할당하다|amend 수정하다|anticipate 예상하다|appoint 임명하다|assess 평가하다|audit 감사|authorize 허가하다|bid 입찰|candidate 후보자|certify 증명하다|clarify 명확하게 하다|commence 시작하다|commute 통근하다'.split('|').map(x=>[x.slice(0,x.indexOf(' ')),x.slice(x.indexOf(' ')+1)]);
 const mk=(id,total,hits,due,ago,part,exam)=>{const t=todayStr(),s=emptySubjectData();for(let i=0;i<total;i++){let l=0,k=i;for(const [n,c] of hits){if(k<c){l=n;break}k-=c}const w=W[i%20];s.questions.push({id:id+i,type:'memo',part:part+' '+(1+Math.floor(i/100)),question:w[0],answer:w[1],wrongCount:0,correctCount:l,nextReviewDate:i>=total-due?t:addDays(t,3)})}if(ago!=null)s.history={[addDays(t,-ago)]:{memo:{done:20,correct:12}}};if(exam)s.goal={examDate:addDays(t,exam)};return s};
 const make=many=>{
  for(const k of Object.keys(allSubjects))delete allSubjects[k];
  allSubjects['TOEIC']=mk('t',2922,[[5,65],[4,280],[3,210],[2,140],[1,366]],2918,6,'Day',32);lastSubject='TOEIC';
  if(many){allSubjects['한국사']=mk('h',420,[[3,120],[2,80],[1,60]],38,0,'근대',12);allSubjects['영문법']=mk('e',180,[[2,90],[1,60]],0,1,'구문');allSubjects['생물']=mk('b',96,[[1,20]],12,3,'세포');
   try{const K='noah-atelier-v7-appearance',m=JSON.parse(localStorage.getItem(K)||'{}'),c=(n,design,color)=>m[n]={design,color,name:n,solo:true};c('한국사',6,'#efe6d2');c('영문법',8,'#24375e');c('생물',1,'#7c3f3f');localStorage.setItem(K,JSON.stringify(m));}catch(_){}}
  currentSubject=null;persistBlob();
 };
 try{localStorage.setItem('noah-note-tut-practice','1');localStorage.setItem('noah-note-tut-done','1');localStorage.setItem('nn-plan-intro-seen','1');}catch(_){}
 if(!localStorage.getItem('shelf-seed')){make(false);localStorage.setItem('shelf-seed','1');}
 const $=i=>document.getElementById(i);$('cover-screen').style.display='none';$('app-shell').style.display='none';$('subject-picker').style.display='block';renderSubjectList();
 const d=document.createElement('p');d.style.cssText='margin:26px 0 0;text-align:center;font-size:14px;color:var(--ink-soft)';d.innerHTML='시험판에서만 보이는 줄이에요<br>';
 for(const [t,m] of [['한 권으로 보기',false],['네 권으로 보기',true]]){const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='min-height:44px;padding:0 12px;border:0;background:none;color:var(--ink);font:600 15px/1 var(--font-body);text-decoration:underline;text-underline-offset:4px';b.onclick=()=>{localStorage.removeItem('noah-note-sync-hint');make(m);renderSubjectList();scrollTo(0,0)};d.append(b)}
 document.querySelector('#subject-picker .picker-inner').append(d);
};go();})();
