(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahExamSafe=api;})(globalThis,()=>{
 'use strict';
 const keys=['A','B','C','D'],obj=v=>v&&typeof v==='object'&&!Array.isArray(v),trim=s=>typeof s==='string'?s.trim():'';
 const progress=['mem','recall','lastPick','lastWrong','wrongCount','mastered','correctCount','box','retryOkOn','nextReviewDate','studyStart','studyDay','studyMisses','lastReviewed','guessDay'];
 const idValid=x=>typeof x==='string'&&x.length>0||Number.isSafeInteger(x);
 function item(q){
   if(!q||!idValid(q.id)||!trim(q.question)||!obj(q.choices)||!keys.every(k=>trim(q.choices[k])))return null;
   if(new Set(keys.map(k=>trim(q.choices[k]).normalize('NFKC').toLowerCase())).size!==4)return null;
   const answer=trim(q.answer).toUpperCase();if(!keys.includes(answer))return null;
   return {id:q.id,part:trim(q.part)||'기타',question:q.question,choices:Object.fromEntries(keys.map(k=>[k,q.choices[k]])),answer,explanation:typeof q.explanation==='string'?q.explanation:''};
 }
 function items(qs){const seen=new Set(),out=[];for(const q of Array.isArray(qs)?qs:[]){const s=item(q);if(!s||seen.has(String(s.id)))continue;seen.add(String(s.id));out.push(s);}return out;}
 function same(q,s){const x=item(q);return !!x&&x.question===s.question&&x.answer===s.answer&&keys.every(k=>x.choices[k]===s.choices[k]);}
 function session(x){
   if(!obj(x)||!idValid(x.id)||!Array.isArray(x.items)||!x.items.length||x.items.length>200||!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.end<=x.start||x.end-x.start>300*60000)return null;
   const list=items(x.items);if(list.length!==x.items.length)return null;
   const answers={},flags={},guess={},seconds={};
   for(let i=0;i<list.length;i++){
     const a=x.answers?.[i];if(keys.includes(a))answers[i]=a;
     if(x.flags?.[i]===true)flags[i]=true;if(x.guess?.[i]===true)guess[i]=true;
     const ms=x.seconds?.[i];if(Number.isFinite(ms)&&ms>=0)seconds[i]=Math.min(ms,x.end-x.start);
   }
   return {...x,items:list,cat:trim(x.cat)||'전체 단원',answers,flags,guess,seconds,idx:Number.isInteger(x.idx)?Math.max(0,Math.min(list.length-1,x.idx)):0};
 }
 function report(x,day,now){
   const s=session(x);if(!s)throw Error('시험 기록을 읽을 수 없어요.');
   const duration=Math.max(0,Math.round((Math.min(now,s.end)-s.start)/1000));
   const rows=s.items.map((q,i)=>({id:q.id,part:q.part,a:s.answers[i]||'',right:q.answer,guess:!!s.answers[i]&&!!s.guess[i],sec:Math.round(Math.min(s.seconds[i]||0,duration*1000)/100)/10,question:q.question.slice(0,260),solution:q.choices[q.answer].slice(0,180),explanation:q.explanation.slice(0,320)}));
   return {id:s.id,cat:s.cat,day,n:rows.length,correct:rows.filter(r=>r.a===r.right).length,duration,expired:s.end<=now,rows};
 }
 function analysis(r){
   const rows=(Array.isArray(r?.rows)?r.rows:[]).filter(x=>x&&keys.includes(x.right));
   const times=rows.filter(x=>Number.isFinite(x.sec)&&x.sec>0),avg=times.length?times.reduce((s,x)=>s+x.sec,0)/times.length:null;
   const wrong=rows.filter(x=>x.a!==x.right),blank=rows.filter(x=>!keys.includes(x.a)).length;
   return {total:rows.length,correct:rows.filter(x=>x.a===x.right).length,blank,guess:rows.filter(x=>keys.includes(x.a)&&x.guess===true).length,timed:times.length,avg,slow:avg===null?0:wrong.filter(x=>Number.isFinite(x.sec)&&x.sec>avg).length,wrong:wrong.slice().sort((a,b)=>(Number.isFinite(b.sec)?b.sec:0)-(Number.isFinite(a.sec)?a.sec:0))};
 }
 const copy=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
 const signature=x=>JSON.stringify(x);
 function journal(){
   const rows=[];
   return {watch(o,ks){for(const k of ks)rows.push({o,k,had:Object.hasOwn(o,k),before:copy(o[k])});},seal(){for(const r of rows){r.after=signature(r.o[r.k]);r.afterHad=Object.hasOwn(r.o,r.k);}},undo(){for(const r of rows.reverse())if(Object.hasOwn(r.o,r.k)===r.afterHad&&signature(r.o[r.k])===r.after){if(r.had)r.o[r.k]=r.before;else delete r.o[r.k];}}};
 }
 return Object.freeze({items,item,same,session,report,analysis,journal,progress});
});
