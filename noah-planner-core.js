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
 return Object.freeze({days,counts,allocate,workload});
});
