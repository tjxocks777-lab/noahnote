/* Data-only tutor evidence. No recording, networking, or automatic diagnosis. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahTutorEvidence=api;})(globalThis,()=>{
 'use strict';
 const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
 const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k);
 function recall(q,t,limit=6){
   if(!date(t))return [];
   const byDay=new Map();
   for(const r of Array.isArray(q?.recall)?q.recall:[]){
     if(!Array.isArray(r)||!date(r[0])||r[0]>t||![0,1,false,true].includes(r[1]))continue;
     const hit=Number(r[1]),pick=clean(r[4],240),old=byDay.get(r[0]);
     // Keep failed recalls; withhold choice unless every duplicate agrees.
     byDay.set(r[0],old?[r[0],Math.min(old[1],hit),old[1]===hit&&old[2]===pick?pick:'']:[r[0],hit,pick]);
   }
   return [...byDay.values()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-limit);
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
 const pro=()=>typeof module==='object'&&module.exports?require('./noah-pro-core.js'):globalThis.NoahProCore;
 function aggregate(history,t,part){
   const core=pro();
   const r=core.period({history},t,28,0,part);return {attempts:r.done,correct:r.correct,days:r.active};
 }
 // Counts are derived from existing history and dated recall, never written back.
 const ago=(t,n)=>new Date(Date.parse(t)-n*86400000).toISOString().slice(0,10);
 const partOf=q=>typeof q?.part==='string'&&q.part.trim()?q.part:'기타';
 const validId=q=>typeof q?.id==='string'&&q.id.trim()||Number.isSafeInteger(q?.id);
 function uniqueQuestions(book){
   const all=(Array.isArray(book?.questions)?book.questions:[]).filter(q=>q&&validId(q)&&typeof q.question==='string'&&q.question.trim());
   const counts=new Map();for(const q of all){const id=String(q.id);counts.set(id,(counts.get(id)||0)+1);}
   return all.filter(q=>counts.get(String(q.id))===1);
 }
 function profile(book,t,windowDays=28){
   if(!date(t))throw Error('invalid day');
   const C=pro(),n=[7,28,90].includes(windowDays)?windowDays:28,from=ago(t,n-1),prior=C.period(book,t,n,n),total=C.period(book,t,n);
   const days=Array.from({length:n},(_,i)=>{const day=ago(t,n-1-i),r=C.dailyAudit(book,day);return {day,attempts:r.done,correct:r.correct,excluded:r.excluded};});
   const groups=new Map();
   for(const day of days){for(const r of C.dailyAudit(book,day.day).rows){const x=groups.get(r.name)||{part:r.name,attempts:0,correct:0};if(Number.isSafeInteger(x.attempts+r.done)&&Number.isSafeInteger(x.correct+r.correct)){x.attempts+=r.done;x.correct+=r.correct;groups.set(r.name,x);}}}
   const units=[...groups.values()].filter(x=>x.attempts>0).map(x=>({...x,wrong:x.attempts-x.correct,accuracy:Math.round(x.correct/x.attempts*100),status:x.attempts<5?'small':x.attempts-x.correct>=2&&x.correct/x.attempts<0.8?'review':'observed'})).sort((a,b)=>b.wrong-a.wrong||a.accuracy-b.accuracy||a.part.localeCompare(b.part));
   const questions=uniqueQuestions(book),queue=[];
   for(const q of questions){
     const rows=recall(q,t,Infinity).filter(r=>r[0]>=from),misses=rows.filter(r=>r[1]===0).length,last=rows.at(-1),marker=date(q.lastWrong)&&q.lastWrong>=from&&q.lastWrong<=t?q.lastWrong:'',dateWrong=rows.filter(r=>r[1]===0).at(-1)?.[0]||'';
     const latestWrong=marker>dateWrong?marker:dateWrong;
     const unresolved=!!latestWrong&&(!last||latestWrong>=last[0])&&q.retryOkOn!==latestWrong;
     if(!misses&&!unresolved)continue;
     // Prioritize confirmed repeated misses and unresolved recent wrong markers.
     const score=misses*4+(unresolved?5:0)+(latestWrong?Math.max(0,7-Math.round((Date.parse(t)-Date.parse(latestWrong))/86400000)):0);
     queue.push({q,part:partOf(q),attempts:rows.length,misses,lastWrong:latestWrong,unresolved,score,reason:misses>=2?'반복 오답 '+misses+'일':unresolved?'최근 오답 복습 필요':'오답 후 다시 확인'});
   }
   queue.sort((a,b)=>b.score-a.score||b.lastWrong.localeCompare(a.lastWrong)||String(a.q.id).localeCompare(String(b.q.id)));
   return {windowDays:n,total,prior,days,units,queue,excluded:days.reduce((a,b)=>a+b.excluded,0)};
 }
 function context(book,q,t){
   const r=recall(q,t),hits=r.filter(x=>x[1]===1).length,C=pro(),part=partOf(q);
   const short=C.period(book,t,7,0,part),prev=C.period(book,t,7,7,part),period=C.period(book,t,28,0,part);
   // Disjoint windows distinguish a recent change from persistent difficulty.
   // Only bounded aggregate counts are sent after the existing explicit consent.
   const summary=r=>({attempts:r.done,correct:r.correct,activeDays:r.active,accuracy:r.accuracy});
   const current=C.period(book,t,28,0,part),older=C.period(book,t,62,28,part),long=C.period(book,t,90,0,part);
   const longRows=recall(q,t,Infinity).filter(row=>row[0]>=ago(t,89));
   const wrongDays=longRows.reduce((n,row)=>n+(row[1]===0),0),recentWrongDays=longRows.filter(row=>row[0]>=ago(t,27)&&row[1]===0).length;
   const reliable=current.done>=5&&older.done>=5;
   const longTerm={windowDays:90,unit:summary(long),recent28:summary(current),older62:summary(older),
     comparison:reliable?{deltaPercentagePoints:current.accuracy-older.accuracy,status:'observed'}:{deltaPercentagePoints:null,status:'limited'},
     question:{recordedDays:longRows.length,wrongDays,recentWrongDays,olderWrongDays:wrongDays-recentWrongDays},
     interpretation:'최근 28일과 이전 62일은 서로 겹치지 않음. 집계는 설명 수준과 복습 초점을 조절할 참고 자료일 뿐 미래 점수나 능력 예측이 아님.'};
   return {longTerm,windowDays:28,book:aggregate(book?.history,t),unit:aggregate(book?.history,t,part),question:{recordedFirstAttempts:r.length,correct:hits,wrong:r.length-hits,lastResult:r.length?(r.at(-1)[1]?'correct':'wrong'):'unknown',lastDay:r.at(-1)?.[0]||null},recentUnit:{last7:{attempts:short.done,correct:short.correct},previous7:{attempts:prev.done,correct:prev.correct},sample:period.done<5?'limited':'recorded'},limitations:'실제 기록만 집계. 기록 부족은 실력 부족을 의미하지 않음. 학습량은 집계 기준으로 개별 첫 시도와 다를 수 있음.'};
 }
 const modes=Object.freeze({explain:'정답 근거와 핵심 원리, 오답 선택지가 왜 맞지 않는지 단계별로 설명하세요.',hint:'정답이나 보기 번호 및 정답 문구를 공개하지 마세요. 첫 단서는 하나만 주고, 다음 단서를 알아낼 확인 질문을 하세요. reason은 비우세요.',wrong:'확인된 오답과 학생의 생각을 구분하고, 가능한 원인은 가설로만 표현하세요. 비슷한 실수를 방지할 구체적인 점검법을 주세요.',check:'학생이 직접 생각해 볼 새로운 짧은 확인 문제를 하나 제시하고 답은 공개하지 마세요. 학생 답변이 들어오면 근거를 바탕으로 피드백하세요.'});
 function modeInstruction(mode,follow,hasAnswer){
   const selected=own(modes,mode)?mode:'explain';
   return follow&&hasAnswer?'학생의 마지막 입력을 직전 확인 질문 및 이전 대화와 비교하여 구체적 피드백을 주세요. 질문인지 답변인지 불확실하면 확인하세요. 다음 행동을 하나만 제안하세요.':modes[selected];
 }
 // Compress only the outbound context, never saved or displayed conversations.
 function compactTurns(turns){
   return (Array.isArray(turns)?turns:[]).slice(-3).map((r,i,a)=>({
     text:clean(r?.text,500),answer:clean(r?.answer,i===a.length-1?1500:500),
     next:clean(r?.next,400),keyPoint:clean(r?.keyPoint,300),
     reason:clean(r?.reason,180),mode:own(modes,r?.mode)?r.mode:'explain'
   }));
 }
 function response(r){
   if(!r||typeof r!=='object'||Array.isArray(r))throw Error('format');
   const explanation=clean(r.explanation,6000);
   if(!explanation)throw Error('format');
   return {reason:clean(r.reason,500)||'오답 원인을 판단할 근거가 부족해요.',explanation,question:clean(r.question,400),action:clean(r.action,300),keyPoint:clean(r.keyPoint,500)};
 }
 return Object.freeze({recall,wrong,aggregate,context,response,sourceSignature,evidenceSignature,profile,uniqueQuestions,modeInstruction,compactTurns});
});
