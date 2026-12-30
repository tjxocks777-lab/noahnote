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

/* 섹션을 여는 움직임 시안 5가지 (v20261230-G): 복습 탭에서 번호를 고르고 섹션을 눌러 비교한다. 새 버전에서만 보인다 */
(()=>{
 if(typeof window.nnMove!=='function')return;
 const K='try-mv',R=document.documentElement,M=[
  ['바로','움직임 없이 바로 열려요.'],
  ['스르륵','제자리에서 옅게 바뀌어요.'],
  ['떠오르기','아주 조금 올라오며 나타나요.'],
  ['한 박자','앞 화면이 사라진 뒤 다음 화면이 나타나요.'],
  ['카드부터','누른 카드만 남았다가 화면이 바뀌어요.']];
 let now=1;try{const n=Number(localStorage.getItem(K));if(n>=1&&n<=5)now=n;else now=2;}catch(_){now=2;}
 const st=document.createElement('style');st.textContent=`
 html[data-mv] .w-mv{box-shadow:none}html[data-mv] .w-off{transform:none;opacity:0}
 html[data-mv="1"] .w-mv{transition:none}
 html[data-mv="2"] .w-mv{transition:opacity .24s ease-out}html[data-mv="2"] .w-mv.w-off{transition:opacity .2s ease-out}
 html[data-mv="3"] .w-off{transform:translateY(14px)}
 html[data-mv="3"] .w-mv{transition:opacity .22s ease-out,transform .32s cubic-bezier(.2,.7,.2,1)}html[data-mv="3"] .w-mv.w-off{transition:opacity .18s ease-out,transform .2s ease-in}
 html[data-mv="4"] .w-mv{transition:opacity .24s .14s ease-out}html[data-mv="4"] .w-mv.w-off{transition:opacity .14s ease-out}
 html[data-mv="4"] #app-shell{transition:opacity .22s .13s ease-out}
 html[data-mv="4"]:has(:is(#s-way,#v-layer[data-way]):not([hidden]):not(.w-off):not([aria-hidden])) #app-shell{opacity:0;transition:opacity .14s ease-out}
 html[data-mv="5"] .w-mv{transition:opacity .22s .17s ease-out}html[data-mv="5"] .w-mv.w-off{transition:opacity .18s ease-out}
 html[data-mv="5"] #s-ways [data-way]{transition:opacity .24s .1s ease-out}
 html[data-mv="5"]:has(:is(#s-way,#v-layer[data-way]):not([hidden]):not(.w-off):not([aria-hidden])) #s-ways [data-way]:not(.mv-hit){opacity:.22;transition:opacity .15s ease-out}
 #s-ways>#mv-pick{display:block;margin:0 0 14px}#s-ways #mv-pick button:before{content:none}#mv-pick>div{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
 #s-ways #mv-pick button{display:block;min-width:0;min-height:52px;padding:4px 0;border:0;border-radius:6px;background:var(--s-dab);color:var(--s-ink);font:600 14px/1.35 var(--na-body,var(--font-body));word-break:keep-all;cursor:pointer}
 #mv-pick button b{display:block;font-size:16px}#s-ways #mv-pick [aria-pressed=true]{background:var(--s-yel)}
 #mv-pick p{margin:8px 0 0;font:400 14px/1.4 var(--na-body,var(--font-body));color:var(--s-soft)}`;
 document.head.append(st);
 const set=n=>{now=n;R.dataset.mv=n;try{localStorage.setItem(K,n);}catch(_){}
  const p=document.getElementById('mv-pick');if(!p)return;p.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===n)));p.querySelector('p').textContent=M[n-1][1];};
 set(now);
 document.addEventListener('click',e=>{const b=e.target.closest?.('#s-ways [data-way]');if(!b)return;document.querySelector('.mv-hit')?.classList.remove('mv-hit');b.classList.add('mv-hit');},true);
 setInterval(()=>{const h=document.querySelector('#s-ways>h2');if(!h||document.getElementById('mv-pick'))return;
  const d=document.createElement('div');d.id='mv-pick';d.innerHTML='<div role="group" aria-label="여는 움직임 고르기">'+M.map((m,i)=>'<button type="button" data-mv-n="'+(i+1)+'"><b>'+(i+1)+'</b>'+m[0]+'</button>').join('')+'</div><p></p>';
  d.onclick=e=>{const b=e.target.closest('[data-mv-n]');if(b)set(Number(b.dataset.mvN));};h.after(d);set(now);},300);
})();
