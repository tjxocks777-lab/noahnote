/* 단어시험을 복습에 잇는 시험판 예시 공책 (v20261229-G). 쓰는 앱의 기록과는 저장 공간이 다르다.
   '내일로 가 보기'는 기록의 날짜를 모두 하루 전으로 옮겨, 하룻밤 지난 것처럼 보이게 한다. */
(()=>{const N='토익 예시',MORE=[["Day 3", "adjacent 인접한|allocate 할당하다|amend 수정하다|anticipate 예상하다"], ["Day 4", "appliance 가전제품|appoint 임명하다|assess 평가하다|attire 복장"], ["Day 5", "audit 감사, 회계 검사|authorize 허가하다|banquet 연회|beneficial 유익한"], ["Day 6", "bid 입찰|brochure 안내 책자|bulk 대량|candidate 후보자, 지원자"], ["Day 7", "cater 음식을 공급하다|certify 증명하다|clarify 명확하게 하다|coincide 동시에 일어나다"], ["Day 8", "commence 시작하다|commute 통근하다|compile 엮다, 모으다|complimentary 무료의"], ["Day 9", "comprehensive 포괄적인|concise 간결한|confidential 기밀의|consecutive 연속적인"], ["Day 10", "consent 동의|consult 상담하다|courteous 공손한|crucial 매우 중요한"], ["Day 11", "deadline 마감일|deduct 공제하다|defective 결함이 있는|delegate 위임하다"], ["Day 12", "demolish 철거하다|designate 지정하다|deteriorate 악화되다|dispatch 발송하다"], ["Day 13", "diverse 다양한|durable 내구성이 있는|endorse 지지하다|enforce 시행하다"], ["Day 14", "enroll 등록하다|exceed 초과하다|exempt 면제된|expedite 신속히 처리하다"], ["Day 15", "expire 만료되다|extensive 광범위한|facilitate 용이하게 하다|feasible 실현 가능한"], ["Day 16", "fluctuate 변동하다|forfeit 몰수당하다|fragile 깨지기 쉬운|grant 수여하다"], ["Day 17", "hazardous 위험한|implement 시행하다, 실행하다|incentive 장려책|incur 비용을 발생시키다"], ["Day 18", "inspect 점검하다|invoice 송장|itinerary 여행 일정표|lease 임대차 계약"], ["Day 19", "mandatory 의무적인|merger 합병|minutes 회의록|negotiate 협상하다"], ["Day 20", "notify 알리다|obsolete 구식의|outstanding 미지불의, 뛰어난|patronage 애용, 단골 거래"], ["Day 21", "premises 구내, 부지|prior 이전의|proficient 능숙한|prohibit 금지하다"], ["이메일 표현", "attached 첨부된|enclosed 동봉된|regarding ~에 관하여|inquiry 문의"], ["광고 표현", "affordable 가격이 알맞은|exclusive 독점적인|discount 할인|warranty 보증"], ["사진묘사 단어", "stack 쌓다|lean 기대다|sweep 쓸다|railing 난간"]];
const week=d=>NoahDiary.week(d),past=(d,n=1)=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?addDays(d,-n):d;
function later(s){
 for(const q of s.questions){for(const k of ['studyStart','studyDay','lastWrong','nextReviewDate','retryOkOn','gameMissDay','guessDay'])if(q[k])q[k]=past(q[k]);if(typeof q.lastReviewed==='number')q.lastReviewed-=864e5;if(Array.isArray(q.recall))q.recall=q.recall.map(([d,...x])=>[past(d),...x]);}
 s.goal={...s.goal,examDate:past(s.goal.examDate)};const next={};
 for(const [k,v] of Object.entries(s.studyDiary)){const x=v.day?{...v,day:past(v.day)}:v;next[k.startsWith('day:')?'day:'+past(k.slice(4)):k]=x;}
 next['week:'+addDays(week(todayStr()),-7)]={...next['week:'+addDays(week(todayStr()),-7)],rvAt:1};s.studyDiary=next;
 /* 새벽에 놓은 블록이라도 시간이 지난 계획으로 묻지 않게, 지금부터 하는 것으로 옮긴다 */
 const n=new Date(),m=Math.min(1410,Math.ceil((n.getHours()*60+n.getMinutes())/10)*10);for(const e of next['day:'+todayStr()]?.events||[])if(/^다시 볼 것/.test(e.title))e.time=String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 for(const r of Object.values(s.arkFocus||{})){r.day=past(r.day);if(r.spans)r.spans=r.spans.map(x=>x.map(t=>t-864e5));}
 for(const k of ['history','todayProgress','harborDaily'])delete s[k];if(!s.history)s.history={};
}
const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');if(!localStorage.getItem('nn-paper'))localStorage.setItem('nn-paper','grid');}catch(_){}
 const q=new URL(location.href).searchParams;
 if(!allSubjects[N]){
  const s=emptySubjectData(),d=todayStr(),words=MORE.flatMap(([part,l])=>l.split('|').map(w=>{const i=w.indexOf(' ');return [part,w.slice(0,i),w.slice(i+1)];}));
  words.forEach(([part,w,m],i)=>s.questions.push({id:'w'+i,type:'memo',part,question:w,answer:m,wrongCount:0,correctCount:0,nextReviewDate:d}));
  words.forEach(([,w,m],i)=>{const o=[m,...[17,38,59].map(k=>words[(i+k)%words.length][2])],r=i%4,c=[...o.slice(1,r+1),m,...o.slice(r+1)];s.questions.push({id:'p'+i,type:'quiz',part:'어휘 문제 '+(1+(i/22|0)),question:"'"+w+"'의 뜻으로 알맞은 것은?",choices:{A:c[0],B:c[1],C:c[2],D:c[3]},answer:'ABCD'[r],explanation:w+': '+m,wrongCount:0,correctCount:0,nextReviewDate:d});});
  /* 사흘 동안 공부한 기록: 앞의 단어 24개와 문제 16개를 보았고, 그중 몇 개는 오늘까지 두세 번 틀렸다 */
  const at=n=>Date.parse(addDays(d,-n)+'T11:00:00Z'),seen=(q,i)=>{q.studyStart=addDays(d,-2);q.studyDay=addDays(d,-(i%2));q.lastReviewed=at(i%2);q.correctCount=1;q.nextReviewDate=addDays(d,3);q.recall=[[addDays(d,-(i%2)),1,4]];};
  const miss=(q,n,today)=>{const l=today?0:1;Object.assign(q,{studyStart:addDays(d,-3),studyDay:addDays(d,-l),lastReviewed:at(l),wrongCount:n,correctCount:0,box:0,lastWrong:addDays(d,-l),nextReviewDate:addDays(d,1-l),recall:Array.from({length:n},(_,k)=>[addDays(d,-l-(n-1-k)),0,6])});};
  const by=t=>s.questions.filter(q=>q.type===t);by('memo').slice(0,24).forEach(seen);by('quiz').slice(0,16).forEach(seen);
  s.goal={name:'토익 시험',examDate:addDays(d,14),week:[0,1,2,3,4,5,6]};
  s.studyDiary={['day:'+d]:{tasks:[{id:'t1',title:'단어 외우기',done:true},{id:'t2',title:'문제 풀기',done:true}],events:[{id:'e1',title:'단어 외우기',time:'06:00',duration:40},{id:'e2',title:'문제 풀기',time:'06:50',duration:40}]},'pref:jobs':{events:[{id:'j1',title:'개념 정리',duration:40,color:'#f4c0d3',at:1}]},'pref:routines':{events:[{id:'z',sleep:true,title:'잠',time:'00:30',duration:390,repeat:'daily',at:1},{id:'l',title:'점심',time:'12:30',duration:50,repeat:'daily',at:1},{id:'v',title:'저녁',time:'18:30',duration:50,repeat:'daily',at:1}]},['week:'+addDays(week(d),-7)]:{rvAt:1}};
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(currentSubject!==N)selectSubject(N);
 if(q.has('later')){history.replaceState(null,'','/');if(!Ark.timer.get()){later(data);await saveData();location.reload();return;}}
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
 setTimeout(()=>{document.querySelector('[data-na-tab=review]')?.click();},400);
 /* 시험판에만 있는 버튼. 시험이나 게임에서 틀린 뒤에 보인다 */
 const b=document.createElement('button');b.type='button';b.textContent='시험판: 내일로 가 보기';b.style.cssText='position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:38;min-height:44px;padding:0 14px;border:1px solid #8a7c5c;border-radius:22px;background:#fffdf4;color:#3c372e;font:500 13px sans-serif;box-shadow:0 2px 8px #0003';b.onclick=()=>{location.href='/?later=1';};b.hidden=true;document.body.append(b);
 setInterval(()=>{b.hidden=!(data?.questions?.some(q=>q.lastWrong===todayStr()||q.gameMissDay===todayStr())&&!syncUiBusy()&&!document.querySelector('dialog[open]'));b.style.display=b.hidden?'none':'';const w=document.getElementById('s-way'),up=!!w&&!w.hidden&&w.getClientRects().length>0;b.style.zIndex=up?400:38;b.style.top=up?'calc(6px + env(safe-area-inset-top))':'';b.style.right=up?'12px':'';b.style.left=up?'auto':'12px';b.style.bottom=up?'auto':'calc(14px + env(safe-area-inset-bottom))';},400);
};go();})();
