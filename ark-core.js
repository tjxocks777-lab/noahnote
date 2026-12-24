/* ARK — pure learning and voyage calculations. No storage or network effects. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArkCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const array=v=>Array.isArray(v)?v:[], obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 const text=v=>String(v??'').trim(), normalize=v=>text(v).replace(/\s+/g,' ').toLowerCase();
 const finite=n=>Number.isFinite(+n)?Math.max(0,+n):0;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 function focusStats(book,day){
   const list=Object.values(obj(book?.arkFocus)).filter(x=>x&&typeof x==='object'&&Number.isFinite(x.minutes)&&x.minutes>=1&&x.minutes<=1440&&typeof x.day==='string');
   const selected=day?list.filter(x=>x.day===day):list,minutes=selected.reduce((n,x)=>n+x.minutes,0);
   return {minutes,sessions:selected.length,nm:Math.round(minutes*2)/10,xp:Math.floor(minutes*2)};
 }
 /* 앱에서 공부한 시간 (v20261224-V). 화면을 보고 있는 동안 몇 초마다 불러 준다. 저장은 하지 않고, 다음 상태와 이제 적어도 되는 기록만 돌려준다.
    at: 지금 펼친 공부 {subject,day,kind} 또는 null, touched: 마지막으로 만진 시각, away: 공부가 아닌 화면에 있는지 */
 const STUDY={idle:120000,rest:30000,gap:300000,step:15000};
 function studyTick(run,at,now,touched,id,away=false){
   const same=run&&at&&run.subject===at.subject&&run.day===at.day&&run.kind===at.kind;let done=null;
   if(run&&(away||(at&&!same)||now-run.last>STUDY.gap||now<run.last)){done=run;run=null;}
   if(!at)return {run,done};
   if(now-touched>STUDY.idle){
     // 손을 뗀 지 오래면, 마지막으로 만지고 조금 지난 때까지만 공부로 친다
     if(run){const spans=run.spans.slice(),x=spans[spans.length-1],end=Math.max(x[0],Math.min(x[1],touched+STUDY.rest));if(end!==x[1]){spans[spans.length-1]=[x[0],end];run={...run,spans};}}
     return {run,done};
   }
   if(!run)return {run:{id,...at,spans:[[now,now]],last:now},done};
   const spans=run.spans.slice(),x=spans[spans.length-1];
   if(now-x[1]<=STUDY.step)spans[spans.length-1]=[x[0],now];else spans.push([now,now]);
   return {run:{...run,spans,last:now},done};
 }
 const studyMinutes=run=>Math.min(480,Math.round(array(run?.spans).reduce((n,x)=>n+Math.max(0,x[1]-x[0]),0)/60000));
 function metrics(book,today){
   const qs=array(book?.questions), notes=array(book?.notes); let done=0,correct=0,allDone=0,allCorrect=0; const days=[];
   for(const [day,rows] of Object.entries(obj(book?.history))){
     let d=0,c=0; for(const row of Object.values(obj(rows))){d+=finite(row?.done);c+=finite(row?.correct);}
     if(d){days.push(day);allDone+=d;allCorrect+=Math.min(d,c);if(day===today){done+=d;correct+=Math.min(d,c);}}
   }
   const due=qs.filter(x=>x?.nextReviewDate&&x.nextReviewDate<=today).length,mastered=qs.filter(x=>x?.mastered).length;
   const weak=qs.filter(x=>!x?.mastered&&(x?.wrongCount||x?.lastWrong||x?.scanWrong)).length;
   const focus=focusStats(book,today);
   return {total:qs.length,notes:notes.length,due,mastered,weak,done,correct,allDone,allCorrect,days:days.length,focus:focus.minutes,focusSessions:focus.sessions,accuracy:allDone?Math.round(allCorrect/allDone*100):null};
 }
 function aggregate(books,today){const rows=Object.entries(obj(books)).map(([name,book])=>({name,...metrics(book,today)}));const totals={total:0,notes:0,due:0,mastered:0,weak:0,done:0,correct:0,allDone:0,allCorrect:0,focus:0,focusSessions:0};for(const row of rows)for(const key of Object.keys(totals))totals[key]+=row[key];return {rows,...totals,accuracy:totals.allDone?Math.round(totals.allCorrect/totals.allDone*100):null};}
 function units(book,today){
   const map=new Map(),add=(part)=>{const name=text(part)||'기타';if(!map.has(name))map.set(name,{name,notes:[],questions:[],due:0,weak:0,mastered:0,learned:0});return map.get(name)};
   for(const n of array(book?.notes))if(n)add(n.part).notes.push(n);
   for(const q of array(book?.questions)){if(!q)continue;const u=add(q.part);u.questions.push(q);u.due+=Number(!!q.nextReviewDate&&q.nextReviewDate<=today);u.mastered+=Number(!!q.mastered);u.weak+=Number(!q.mastered&&!!(q.wrongCount||q.lastWrong||q.scanWrong));u.learned+=Number(!!(q.lastReviewed||q.studyDay||q.correctCount||q.wrongCount||q.mastered));}
   return [...map.values()].sort((a,b)=>b.due-a.due||b.weak-a.weak||a.name.localeCompare(b.name,'ko'));
 }
 const stop=new Set(['기타','요점','정리','문제','개념','설명','것이다','합니다','그리고','있다','없는','있는','대한','형태','부분','내용','학습','다음','이것','이다','the','with','and','that','from','this','what','which','of','for','are','is','to','in','a','an']);
 function tokens(v){return new Set((text(v).toLowerCase().match(/[가-힣]{2,}|[a-z][a-z0-9-]{2,}/g)||[]).filter(t=>!stop.has(t)).slice(0,100));}
 function graph(book,today,query='',limit=45){
   const us=units(book,today),q=normalize(query);
   const filtered=us.filter(u=>!q||normalize(u.name).includes(q)||u.notes.some(n=>normalize(n.title+' '+String(n.content||'').slice(0,1000)).includes(q))||u.questions.some(n=>normalize(n.question).includes(q)));
   const list=filtered.slice(0,limit),nodes=list.map((u,i)=>({id:'u'+i,label:u.name,notes:u.notes.length,questions:u.questions.length,due:u.due,weak:u.weak,mastered:u.mastered}));
   const sets=list.map(u=>tokens([u.name,...u.notes.slice(0,12).map(n=>n.title)].join(' ')));
   const edges=[];for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const same=[...sets[i]].filter(x=>sets[j].has(x));const parent=list[i].name.split('/')[0]===list[j].name.split('/')[0];if(parent||same.length>=1)edges.push({a:i,b:j,terms:same.slice(0,3),kind:parent?'폴더':'공통 제목 용어'});}
   return {nodes,edges:edges.slice(0,100),units:list,total:filtered.length};
 }
 function groundedQuestions(raw,sources,kind,count){
   if(!Array.isArray(raw))return [];
   const result=[],seen=new Set();const str=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
   for(const x of raw.slice(0,Math.min(50,count*3))){
     if(!x||typeof x!=='object')continue;
     const source=Number(x.source),s=sources[source-1],question=str(x.question,1200),quote=str(x.quote,240),answer=str(x.answer,1600),explanation=str(x.explanation,2000);
     if(!Number.isInteger(source)||!s||!question||!answer||quote.length<5||!normalize(s.content).includes(normalize(quote)))continue;
     if(seen.has(normalize(question)))continue;
     let choices=null,ans=answer;
     if(kind==='mc'){
       choices=Object.fromEntries(['A','B','C','D'].map(k=>[k,str(x[k],550)]));ans=answer.toUpperCase().replace(/[.\s]/g,'');
       if(!['A','B','C','D'].includes(ans)||Object.values(choices).some(x=>!x)||new Set(Object.values(choices).map(normalize)).size!==4)continue;
     }
     result.push({question,answer:ans,choices,explanation,quote,sourceId:String(s.id),sourceTitle:s.title,part:s.part||'자료 기반 학습',kind});seen.add(normalize(question));if(result.length>=count)break;
   }return result;
 }
 function groundedEvidence(raw,sources){
   if(!Array.isArray(raw))return [];
   const result=[],seen=new Set(),str=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
   for(const x of raw.slice(0,20)){
     if(!x||typeof x!=='object')continue;
     const idx=Number(x.source),s=sources[idx-1],quote=str(x.quote,240),topic=str(x.topic,140),detail=str(x.detail,1800);
     if(!Number.isInteger(idx)||!s||quote.length<5||!normalize(s.content).includes(normalize(quote))||!topic||!detail)continue;
     const key=String(s.id)+'|'+normalize(topic);if(seen.has(key))continue;seen.add(key);
     result.push({topic,detail,quote,s});
   }return result;
 }
 function concepts(book,query=''){
   const q=normalize(query),notes=new Map(array(book?.notes).map(n=>[String(n.id),n]));
   return Object.entries(obj(book?.arkConcepts)).filter(([id,v])=>v&&typeof v.topic==='string'&&typeof v.detail==='string'&&typeof v.quote==='string'&&typeof v.sourceId==='string').map(([id,v])=>{
     const n=notes.get(v.sourceId),verified=!!n&&normalize(n.content).includes(normalize(v.quote));return {id,...v,sourceCurrent:verified,sourceTitle:n?.title||v.sourceTitle||'원본 없음'};
   }).filter(v=>!q||normalize([v.topic,v.detail,v.sourceTitle,v.part].join(' ')).includes(q)).sort((a,b)=>String(a.topic).localeCompare(String(b.topic),'ko')).slice(0,200);
 }
 function elapsed(timer,now){if(!timer)return 0;return clamp(finite(timer.elapsed)+(timer.running?Math.max(0,now-finite(timer.startedAt)):0),0,finite(timer.duration));}
 function remaining(timer,now){return Math.max(0,finite(timer?.duration)-elapsed(timer,now));}
 function focusReward(timer,now){const ms=elapsed(timer,now);return {minutes:Math.floor(ms/60000),complete:ms>=(timer.open||timer.duration)};}
 function voyage(book){const m=metrics(book,''),focus=focusStats(book);let streak=0,best=0,prev=0,bonus=0;for(const d of Object.keys(obj(book?.history)).sort()){const count=Object.values(obj(book.history[d])).reduce((n,v)=>n+finite(v?.done),0);if(!count)continue;const n=Date.parse(d);streak=n-prev===86400000?streak+1:1;prev=n;best=Math.max(best,streak);if(streak%3===0)bonus+=25;}
 const xp=m.allDone*5+m.allCorrect*5+bonus+focus.xp,level=Math.min(100,1+Math.floor(xp/200));return {xp,level,best,focus,done:m.allDone,correct:m.allCorrect};}
 function rooms(level){return [{id:'deck',name:'갑판',level:1,items:['고전 목재','흰 돛','청록 돛']},{id:'library',name:'선상 서재',level:5,items:['참나무 책장','지도 책상','황동 램프']},{id:'cabin',name:'선장실',level:10,items:['남색 침구','별빛 창문','앤티크 나침반']},{id:'observation',name:'전망대',level:20,items:['망원경','별자리 차트','등대 모형']},{id:'garden',name:'온실',level:30,items:['작은 올리브','허브 정원','꽃바구니']}].map(x=>({...x,unlocked:level>=x.level}));}
 // Local draft records are isolated by a hashed account/book scope and per-screen token.
 function captureDrafts(storage,scope,token){
   if(!storage||!/^([a-f0-9]{64})$/.test(scope)||!/^[-a-zA-Z0-9]{8,100}$/.test(token))throw Error('invalid draft scope');
   const prefix='noah-capture-draft:v1:'+scope+':',key=prefix+token;
   let known=null;
   const fields=o=>o&&typeof o.title==='string'&&typeof o.part==='string'&&typeof o.text==='string'&&o.title.length<=100&&o.part.length<=100&&o.text.length<=40000;
   function decode(k,raw){
     if(typeof raw!=='string'||raw.length>250000||!k.startsWith(prefix))return null;
     try{const o=JSON.parse(raw),id=k.slice(prefix.length);
       return o?.v===1&&o.id===id&&/^[-a-zA-Z0-9]{8,100}$/.test(id)&&Number.isFinite(o.updated)&&o.updated>=0&&fields(o)?{...o,key:k,raw}:null;
     }catch(_){return null;}
   }
   function list(){
     const rows=[];
     for(let i=0,n=storage.length;i<n;i++){const k=storage.key(i);if(!k||!k.startsWith(prefix)||k===key)continue;const r=decode(k,storage.getItem(k));if(r)rows.push(r);}
     return rows.sort((a,b)=>b.updated-a.updated||a.id.localeCompare(b.id));
   }
   function stage(value){
     try{
       if(!fields(value)||storage.getItem(key)!==known)return false;
       if(!value.title&&!value.part&&!value.text){if(known!==null)storage.removeItem(key);if(storage.getItem(key)!==null)return false;known=null;return true;}
       const raw=JSON.stringify({v:1,id:token,updated:Date.now(),title:value.title,part:value.part,text:value.text});
       storage.setItem(key,raw);if(storage.getItem(key)!==raw)return false;known=raw;return true;
     }catch(_){return false;}
   }
   function remove(row){
     try{if(!row||!decode(row.key,row.raw)||storage.getItem(row.key)!==row.raw)return false;
       storage.removeItem(row.key);return storage.getItem(row.key)===null;
     }catch(_){return false;}
   }
   function clear(){
     if(known===null)return true;
     const ok=remove({key,raw:known});if(ok)known=null;return ok;
   }
   return {list,stage,remove,clear};
 }
 return {normalize,metrics,aggregate,units,graph,groundedQuestions,groundedEvidence,concepts,elapsed,remaining,focusReward,focusStats,studyTick,studyMinutes,voyage,rooms,captureDrafts};
});
