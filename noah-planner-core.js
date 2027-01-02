(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahPlannerCore=api;})(globalThis,()=>{
 'use strict';
 const valid=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 function days(day,exam,week){
   if(!valid(day)||!valid(exam))return [];
   const start=Date.parse(day),delta=(Date.parse(exam)-start)/86400000;
   if(delta<=0||delta>3660||!Array.isArray(week))return [];
   const selected=new Set(week.filter(n=>Number.isInteger(n)&&n>=0&&n<=6)),out=[];
   for(let i=0;i<delta;i++){const d=new Date(start+i*86400000);if(selected.has(d.getUTCDay()))out.push(d.toISOString().slice(0,10));}
   return out;
 }
 function counts(items,t,scope,isNew){
   let started=0,scopedStarted=0,remain=0;const seen=new Set();
   for(const q of items||[]){
     if(!q||q.id==null||!String(q.question||'').trim()||!String(q.answer||'').trim()||seen.has(String(q.id)))continue;
     seen.add(String(q.id));const inScope=!scope||scope.has(q.part||'기타');
     if(q.studyStart===t){started++;if(inScope)scopedStarted++;}
     if(inScope&&isNew(q))remain++;
   }
   return {started,scopedStarted,remain};
 }
 function allocate(day,exam,week,remain,scopedStarted){
   const ds=days(day,exam,week),out=[];
   if(!ds.length)return {days:out,n:0,unallocated:remain};
   let left=remain,n=0;
   if(ds[0]===day){
     n=Math.min(left,Math.max(0,Math.ceil((left+scopedStarted)/ds.length)-scopedStarted));
     left-=n;out.push({day,n:n+scopedStarted});
   }
   const rest=ds.slice(out.length),base=rest.length?Math.floor(left/rest.length):0,extra=rest.length?left%rest.length:0;
   rest.forEach((d,i)=>out.push({day:d,n:base+Number(i<extra)}));
   return {days:out,n,unallocated:rest.length?0:left};
 }
 // Current scheduled reviews only, never estimate future recall or preparedness.
 function workload(items,t,schedule,scope,includePast,cap,todayReview,exam){
   const due=new Map(),seen=new Set();
   for(const q of items||[]){
     if(!q||q.id==null||seen.has(String(q.id))||(!includePast&&scope&&!scope.has(q.part||'기타')))continue;
     seen.add(String(q.id));if(!valid(q.nextReviewDate)||q.nextReviewDate<=t)continue;
     due.set(q.nextReviewDate,(due.get(q.nextReviewDate)||0)+1);
   }
   const limit=Number.isFinite(cap)&&cap>0?cap:Infinity;
   const agenda=new Map(schedule.map(x=>[x.day,x.n]));if(todayReview>0&&!agenda.has(t))agenda.set(t,0);
   if(valid(exam))for(const d of due.keys())if(d<exam&&!agenda.has(d))agenda.set(d,0);
   const rows=[...agenda].sort(([a],[b])=>a.localeCompare(b)).map(([day,n])=>{const review=day===t?todayReview||0:due.get(day)||0;return {day,n,review,over:n+review>limit};});
   return {rows,overDays:rows.filter(r=>r.over).length};
 }
 /* 시험일까지 나눈 하루 몫 (v20261228-V). 단어와 문제를 따로 센다.
    요점(note)은 한 장이 길어서 하루 2장까지 나눈다. planned 는 그날 이미 잡아 둔 개수, held 는 그날보다 먼저 하기로 한 개수. 몫이 너무 잘게 쪼개지지 않게 하루 5개보다 적게는 나누지 않는다 */
 const KINDS=['memo','quiz','note'],LEAST={memo:5,quiz:5,note:2},kindOf=q=>q.type==='memo'||q.type==='note'?q.type:'quiz',zero=()=>({memo:0,quiz:0,note:0});
 function shares(items,{today,day=today,exam,week,off,isNew,startedToday,planned=zero(),held=zero(),extra=zero()}){
   const out={},seenIds=new Set();for(const k of KINDS)out[k]={remain:0,started:0,seen:0,quota:0,n:0,days:[]};
   for(const q of items||[]){
     if(!q||q.id==null||!String(q.question||'').trim()||!String(q.answer||'').trim()||seenIds.has(kindOf(q)+q.id)||off?.has(q.part||'기타'))continue;
     seenIds.add(kindOf(q)+q.id);const o=out[kindOf(q)];if(isNew(q))o.remain++;else{o.seen++;if(startedToday(q))o.started++;}
   }
   for(const k of KINDS){
     const o=out[k],now=day===today,left=Math.max(0,o.remain-(now?0:held[k]||0)),started=now?o.started:0,a=allocate(day,exam,week,left,started);
     o.days=a.days;if(a.days[0]?.day!==day)continue;
     o.quota=Math.min(left+started,Math.max(a.days[0].n,LEAST[k]));
     o.n=Math.min(left,Math.max(0,o.quota+(extra[k]||0)-Math.max(started,planned[k]||0)));
   }
   return out;
 }
 /* 지난번에 잡아 둔 하루 몫(base)과 견주어 못 하고 지나간 개수. 새 자료를 더 넣어도 늘지 않게, 남은 수가 아니라 공부한 수로 센다 */
 function missed(base,now,today,week){
   const out=zero();if(!base||!valid(base.day)||!valid(today)||base.day>=today)return out;
   const n=days(base.day,today,week).length;if(!n)return out;
   for(const k of KINDS){const per=Number(base.per?.[k])||0,want=(Number(base.put?.[k])||0)+per*(n-1),gain=now[k].seen-now[k].started-(Number(base.seen?.[k])||0);out[k]=Math.max(0,Math.min(now[k].remain,want-Math.max(0,gain)));}
   return out;
 }
 /* 하나에 걸리는 시간(초): 내가 답한 시간의 가운데 값에서 어림한다. 단어는 외우고 시험까지 보므로 더 잡는다. 기록이 적으면 정해 둔 값을 쓴다 */
 function pace(items,kind){
   if(kind==='note')return 150;
   const all=[];for(const q of items||[])if(q&&kindOf(q)===kind)for(const r of Array.isArray(q.recall)?q.recall:[]){const s=Number(r?.[2]);if(s>0&&s<=180)all.push(s);}
   if(all.length<5)return kind==='memo'?45:80;
   const mid=all.sort((a,b)=>a-b)[Math.floor(all.length/2)];return kind==='memo'?Math.max(30,Math.min(120,mid*4+10)):Math.max(40,Math.min(240,mid*1.6+10));
 }
 /* 두 번 이상 틀렸고 아직 다시 자리 잡지 않은 것 (v20261231-B). 틀린 뒤 두 날을 맞히면 빠진다.
    한 번 맞힌 것은 복습 날이 와야 다시 나오고, day 가 오늘이면 오늘 이미 본 것은 뺀다. 급한 것(score)부터 늘어놓는다 */
 function weak(items,{today,day=today,off,skip,last,score=()=>0}){
   const out=[],seen=new Set();
   for(const q of items||[]){
     if(!q||q.id==null||seen.has(String(q.id))||!String(q.question||'').trim()||!String(q.answer||'').trim())continue;
     seen.add(String(q.id));
     if(q.mastered||(q.correctCount||0)>=2||Math.max(q.wrongCount||0,q.studyMisses||0)<2)continue;
     if(off?.has(q.part||'기타')||skip?.has(String(q.id))||(valid(q.nextReviewDate)&&q.nextReviewDate>day)||(day===today&&last(q)===today))continue;
     out.push({q,s:score(q)});
   }
   return out.sort((a,b)=>b.s-a.s||(b.q.wrongCount||0)-(a.q.wrongCount||0)).map(x=>x.q);
 }
 /* 공휴일 (v20270102-B). 고정루틴은 이날 저절로 쉰다. 음력 명절과 대체공휴일까지 한국천문연구원 달력자료(astro.kasi.re.kr)에서 옮겼다.
    2028년 것은 월력요항이 나오면 다시 맞춰 보고, 해마다 다음 해를 더한다. 갑자기 정해지는 임시공휴일도 여기에 더한다 */
 const SUB='대체공휴일',HOLIDAYS=Object.freeze({
   '2027-01-01':'새해 첫날','2027-02-06':'설 연휴','2027-02-07':'설날','2027-02-08':'설 연휴','2027-02-09':SUB,'2027-03-01':'삼일절','2027-05-01':'노동절','2027-05-03':SUB,'2027-05-05':'어린이날','2027-05-13':'부처님 오신 날','2027-06-06':'현충일','2027-07-17':'제헌절','2027-07-19':SUB,'2027-08-15':'광복절','2027-08-16':SUB,'2027-09-14':'추석 연휴','2027-09-15':'추석','2027-09-16':'추석 연휴','2027-10-03':'개천절','2027-10-04':SUB,'2027-10-09':'한글날','2027-10-11':SUB,'2027-12-25':'성탄절','2027-12-27':SUB,
   '2028-01-01':'새해 첫날','2028-01-26':'설 연휴','2028-01-27':'설날','2028-01-28':'설 연휴','2028-03-01':'삼일절','2028-04-12':'국회의원 선거일','2028-05-01':'노동절','2028-05-02':'부처님 오신 날','2028-05-05':'어린이날','2028-06-06':'현충일','2028-07-17':'제헌절','2028-08-15':'광복절','2028-10-02':'추석 연휴','2028-10-03':'추석','2028-10-04':'추석 연휴','2028-10-05':SUB,'2028-10-09':'한글날','2028-12-25':'성탄절'
 });
 const holiday=d=>HOLIDAYS[d]||'';
 const minutes=(n,sec)=>Math.max(20,Math.min(480,Math.ceil(n*sec/600)*10));
 return Object.freeze({days,counts,allocate,workload,shares,missed,weak,pace,minutes,holiday});
});
