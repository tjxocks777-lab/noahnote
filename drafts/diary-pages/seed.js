/* 속지 시험판 예시 공책. 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{localStorage.setItem('noah-note-tut-practice','1');localStorage.setItem('noah-note-tut-done','1');localStorage.setItem('nn-plan-intro-seen','1');}catch(_){}
 const N='토익 (예시)',p=n=>String(n).padStart(2,'0'),K=d=>d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()),D=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d;},T=K(D(0));
 const J=['단어 외우기','문제 풀기','오답 다시 보기','개념 정리'];
 /* 인증 카드 예시: 날마다 색이 다르고, 어제는 카드가 두 장이다. 이미 열어 본 시험판에도 한 번 더해 준다 */
 const proofs=s=>{if(s.studyDiary['pref:ex'])return false;const L=['cherry','butter','lilac','cobalt','rose','paper','olive','wine'];let n=0;
  const Y=K(D(-1)),y=Object.entries(s.arkFocus).filter(([k,r])=>/^f\d+$/.test(k)&&r.day===Y&&!r.att);for(const [,r] of y.slice(0,1))r.att=[{id:'ex-p1',ar:1,at:r.spans[0][0],k:'start'},{id:'ex-p4',ar:1,at:r.spans[0][1],k:'end'}];
  for(const [k,r] of Object.entries(s.arkFocus))if(/^(f\d+|now.*)$/.test(k)&&r.att){const v=s.studyDiary['day:'+r.day];if(v&&!v.cards?.[k])(v.cards||={})[k]=L[n++%L.length];}
  s.studyDiary['pref:ex']={memo:'1'};return true;};
 const today=s=>{if(s.studyDiary['day:'+T])return false;const h=Math.min(Math.max(new Date().getHours(),9),19),a=new Date();a.setHours(h-2,3,0,0);
  s.studyDiary['day:'+T]={minutes:200,tasks:[{id:'t1',title:J[0],done:true},{id:'t2',title:J[1],done:false},{id:'t3',title:J[3],done:false},{id:'t4',title:J[2],done:false}],events:[{id:'e1',title:J[0],time:p(h-2)+':00',duration:60,band:true},{id:'e2',title:J[1],time:p(h+1)+':00',duration:90,band:true},{id:'e3',title:J[3],time:p(h+3)+':00',duration:40,band:true},{id:'e4',title:J[2],time:p(h+4)+':00',duration:40,band:true}],memo:'헷갈리는 전치사는 소리 내서 읽기'};
  s.arkFocus['now'+T]={day:T,minutes:52,title:J[0],kind:'focus',att:[{id:'ex-p1',ar:1,at:+a,k:'start'}],spans:[[+a,+a+52*6e4]]};return true;};
 if(!allSubjects[N]){
  const s=emptySubjectData();s.studyDiary={};s.arkFocus={};s.history={};
  for(let i=1;i<=4;i++){const r=await fetch('p'+i+'.jpg');if(r.ok)await AttDB.putNew('ex-p'+i,await r.blob()).catch(()=>{});}
  [['Day 1','reluctant','꺼리는, 마지못해 하는'],['Day 1','thorough','철저한, 빈틈없는'],['Day 1','postpone','미루다, 연기하다'],['Day 2','reimburse','돈을 돌려주다'],['Day 2','tentative','임시의, 잠정적인'],['Day 2','comply','따르다, 지키다']].forEach((x,i)=>s.questions.push({id:'m'+i,type:'memo',part:x[0],question:x[1],answer:x[2],nextDate:T}));
  let i=0;const put=(n,h,m,j,plan,real,ph)=>{const d=D(n),k='day:'+K(d),v=s.studyDiary[k]||={tasks:[],events:[],minutes:0};v.tasks.push({id:'p'+i,title:J[j],done:real>=plan*.8});v.events.push({id:'q'+i,title:J[j],time:p(h)+':'+p(m),duration:plan,band:true});v.minutes+=plan;if(real){const a=new Date(d);a.setHours(h,m,0,0);s.arkFocus['f'+i]={day:K(d),minutes:real,title:J[j],kind:'focus',spans:[[+a,+a+real*6e4]],...(ph?{att:[{id:'ex-p'+ph,ar:1,at:+a,k:'start'}]}:{})};}i++;};
  /* 지난 네 주: 쉬는 날도 있고, 다 못 채운 날도 있다 */
  const W=[0,1,0,1,1,1,0,1,1,1,0,1,1,1,1,0,1,1,1,0,0,1,1,1,1,0,1];
  W.forEach((on,k)=>{if(!on)return;const n=k-27,q=(k*7)%5;put(n,19,0,k%4===3?1:0,60,48+(k*11)%40,k%5===1?1+k%4:0);if(k%3)put(n,20,30,(k%3)+1,60,q>2?35:62,0);if(k%4===0&&k%3!==1)put(n,22,0,2,40,q?40:0,0);});
  const note={'-1':'모의고사 LC는 확실히 늘었다','-3':'졸려서 일찍 덮음','-4':'목요일은 카페에서 공부, 집중 잘 됨','-6':'Day 14까지 끝!'};for(const n in note){const v=s.studyDiary['day:'+K(D(+n))]||={tasks:[],events:[]};v.memo=note[n];}
  const mon=n=>{const d=D(0);d.setDate(d.getDate()-(d.getDay()+6)%7+n*7);return K(d);};
  s.studyDiary['week:'+mon(0)]={vow:'저녁 먹고 바로 책상에 앉기',tasks:[{id:'g1',title:J[0],done:false},{id:'g2',title:J[1],done:false},{id:'g3',title:'RC 모의고사 한 회 풀기',done:false}]};
  s.studyDiary['week:'+mon(-1)]={vow:'하루 세 개만 제대로',tasks:[{id:'h1',title:J[0],done:true},{id:'h2',title:J[1],done:false}]};
  s.studyDiary['month:'+T.slice(0,8)+'01']={tasks:[{id:'m1',title:'단어장 한 바퀴 돌기',done:true},{id:'m2',title:'RC 모의고사 5회',done:false}],events:[{id:'x1',title:'모의 토익',day:T.slice(0,8)+'19'},{id:'x2',title:'스터디 모임',day:T.slice(0,8)+'30'}]};
  s.studyDiary['pref:routines']={events:[{id:'r1',title:'아침 운동',time:'07:00',duration:40,kind:'life',repeat:'daily',color:'#dccff5',since:K(D(-40))}]};
  s.goal={name:'토익 시험',examDate:K(D(27))};
  today(s);proofs(s);allSubjects[N]=s;selectSubject(N);await saveData();
 }else{const s=allSubjects[N];const more=proofs(s);if(today(s)||more){selectSubject(N);await saveData();}else if(!currentSubject)selectSubject(N);}
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
 setTimeout(()=>document.querySelector('[data-na-tab=journal]')?.click(),300);
};go();})();
