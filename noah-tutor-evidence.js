/* Data-only tutor evidence. No recording, networking, or automatic diagnosis. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahTutorEvidence=api;})(globalThis,()=>{
 'use strict';
 const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
 const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k);
 function recall(q,t){
   if(!date(t))return [];
   const byDay=new Map();
   for(const r of Array.isArray(q?.recall)?q.recall:[]){
     if(!Array.isArray(r)||!date(r[0])||r[0]>t||![0,1,false,true].includes(r[1]))continue;
     const hit=Number(r[1]),pick=clean(r[4],240),old=byDay.get(r[0]);
     // Keep failed recalls; withhold choice unless every duplicate agrees.
     byDay.set(r[0],old?[r[0],Math.min(old[1],hit),old[1]===hit&&old[2]===pick?pick:'']:[r[0],hit,pick]);
   }
   return [...byDay.values()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);
 }
 function sourceSignature(q,explanation){
   return JSON.stringify([q?.question,q?.answer,Object.entries(q?.choices||{}).sort(([a],[b])=>a.localeCompare(b)),q?.part,q?.type,explanation]);
 }
 function wrong(q,t){
   const rows=recall(q,t),latest=rows.filter(r=>!r[1]).at(-1),marker=date(q.lastWrong)&&q.lastWrong<=t?q.lastWrong:'';
   const day=marker&&(!latest||marker>latest[0])?marker:latest?.[0]||'';
   if(!day)return {day:'',choice:'',basis:'기록 없음'};
   const entry=latest?.[0]===day?latest:null;
   const pick=clean(entry?.[2],240);
   // Only a dated first-attempt choice is reliable. Do not reuse an undated lastPick.
   let choice='';
   if(pick&&q.choices&&own(q.choices,pick)&&String(pick)!==String(q.answer))choice=clean(q.choices[pick],240);
   const basis=choice?'날짜가 확인된 첫 시도 오답':entry?'오답 날짜 확인 · 선택 답 확인 불가':'오답 표식 · 선택 답 확인 불가';
   return {day,choice,basis};
 }
 function evidenceSignature(q,t){return JSON.stringify([wrong(q,t),recall(q,t),q?.lastWrong??null,q?.mistake??null]);}
 function aggregate(history,t,part){
   const core=typeof module==='object'&&module.exports?require('./noah-pro-core.js'):globalThis.NoahProCore;
   const r=core.period({history},t,28,0,part);return {attempts:r.done,correct:r.correct,days:r.active};
 }
 function context(book,q,t){
   const r=recall(q,t),hits=r.filter(x=>x[1]===1).length;
   return {windowDays:28,book:aggregate(book?.history,t),unit:aggregate(book?.history,t,q.part||'기타'),question:{recordedFirstAttempts:r.length,correct:hits,wrong:r.length-hits,lastResult:r.length?(r.at(-1)[1]?'correct':'wrong'):'unknown',lastDay:r.at(-1)?.[0]||null},limitations:'실제 기록만 집계. 기록 부족은 실력 부족을 의미하지 않음. 학습량은 집계 기준으로 개별 첫 시도와 다를 수 있음.'};
 }
 function response(r){
   if(!r||typeof r!=='object'||Array.isArray(r))throw Error('format');
   const explanation=clean(r.explanation,6000);
   if(!explanation)throw Error('format');
   return {reason:clean(r.reason,500)||'오답 원인을 판단할 근거가 부족해요.',explanation,question:clean(r.question,400)};
 }
 return Object.freeze({recall,wrong,aggregate,context,response,sourceSignature,evidenceSignature});
});
