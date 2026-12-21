(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahLearningRecords=api;})(globalThis,()=>{
 'use strict';
 const MAX_MEMORY=1000,MAX_USAGE=10000,MAX_HISTORY=50000,MAX_BYTES=24*1024*1024;
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const string=(v,n,empty=false)=>typeof v==='string'&&(empty||v.length>0)&&v.length<=n;
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 const date=v=>string(v,10)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 const iso=v=>string(v,40)&&Number.isFinite(Date.parse(v));
 const safeKey=k=>string(k,300)&&!['__proto__','constructor','prototype'].includes(k);
 function hashText(s){let a=2166136261,b=0x9e3779b9;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519);}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');}
 function fingerprint(q){return hashText(JSON.stringify([String(q?.question??''),String(q?.answer??''),Object.entries(q?.choices||{}).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,String(v)])]));}
 function memoryRow(r){if(!obj(r)||!string(r.id,200)||!safeKey(r.book)||!string(r.qid,200)||!iso(r.at)||!string(r.student,600,true)||!string(r.explanation,1400)||!string(r.question,400,true)||!(r.fingerprint===null||typeof r.fingerprint==='string'&&/^[a-f0-9]{16}$/.test(r.fingerprint)))throw Error('AI 교사 기억 형식이 올바르지 않아요.');return {id:r.id,book:r.book,qid:r.qid,at:r.at,student:r.student,explanation:r.explanation,question:r.question,fingerprint:r.fingerprint};}
 function usageRow(r){if(!obj(r)||!string(r.id,200)||!iso(r.at)||!string(r.kind,200)||!string(r.model,300,true)||typeof r.ok!=='boolean'||![r.input,r.output].every(n=>n===null||count(n))||!count(r.chars))throw Error('AI 사용 이력 형식이 올바르지 않아요.');return {id:r.id,at:r.at,kind:r.kind,model:r.model,ok:r.ok,input:r.input,output:r.output,chars:r.chars};}
 function uniqueRows(rows,validator,limit){if(!Array.isArray(rows)||rows.length>limit)throw Error('저장 기록 한도를 초과했거나 형식이 올바르지 않아요.');const seen=new Set();return rows.map(r=>{const clean=validator(r);if(seen.has(clean.id))throw Error('중복 기록 ID가 있어요.');seen.add(clean.id);return clean;});}
 function state(s){if(!obj(s))throw Error('학습 기록 형식이 올바르지 않아요.');return {memory:uniqueRows(s.memory,memoryRow,MAX_MEMORY),usage:uniqueRows(s.usage,usageRow,MAX_USAGE)};}
 function legacy(memory,usage){
  if(!Array.isArray(memory)||!Array.isArray(usage))throw Error('이전 기록을 읽지 못했어요. 기존 기록을 유지합니다.');
  const convert=(rows,tag,clean)=>{const seen=new Map();return rows.map(r=>{const base=hashText(JSON.stringify(r)),n=seen.get(base)||0;seen.set(base,n+1);return clean({...r,id:'legacy-'+tag+'-'+base+'-'+n});});};
  return state({memory:convert(memory,'m',r=>memoryRow({...r,fingerprint:null})),usage:convert(usage,'u',r=>usageRow({...r,input:r.input??null,output:r.output??null}))});
 }
 function mergeRows(old,added,max){const map=new Map(old.map(r=>[r.id,r]));let inserted=0,skipped=0,conflicts=0;for(const r of added){if(map.has(r.id)){if(JSON.stringify(map.get(r.id))===JSON.stringify(r))skipped++;else conflicts++;continue;}map.set(r.id,r);inserted++;}if(map.size>max)throw Error('기록 한도를 넘었어요. 기존 기록을 지우지 않고 복구를 중단합니다.');return {rows:[...map.values()],inserted,skipped,conflicts};}
 function merge(current,imported){const a=state(current),b=state(imported),m=mergeRows(a.memory,b.memory,MAX_MEMORY),u=mergeRows(a.usage,b.usage,MAX_USAGE);return {state:{memory:m.rows,usage:u.rows},inserted:m.inserted+u.inserted,skipped:m.skipped+u.skipped,conflicts:m.conflicts+u.conflicts};}
 // Never send older, unverified question content or an edited question's conversation.
 function prior(s,book,q){const fp=fingerprint(q);return s.memory.filter(r=>r.book===book&&r.qid===String(q.id)&&r.fingerprint===fp).sort((a,b)=>a.at.localeCompare(b.at)).slice(-3).map(({student,explanation,question})=>({student,explanation,question}));}
 // Read-only current-book memory overview, with duplicate/edited questions excluded.
 function memorySummary(s,book,questions){
  const current=new Map(),duplicates=new Set();
  for(const q of Array.isArray(questions)?questions:[]){if(!q||q.id==null)continue;const id=String(q.id);if(current.has(id))duplicates.add(id);else current.set(id,q);}
  for(const id of duplicates)current.delete(id);
  const rows=(Array.isArray(s?.memory)?s.memory:[]).filter(r=>r.book===book),byQuestion=new Map();let currentCount=0;
  for(const row of rows){const q=current.get(row.qid);if(!q||row.fingerprint!==fingerprint(q))continue;currentCount++;const x=byQuestion.get(row.qid)||{qid:row.qid,turns:0,lastAt:''};x.turns++;if(row.at>x.lastAt)x.lastAt=row.at;byQuestion.set(row.qid,x);}
  return {total:rows.length,current:currentCount,archived:rows.length-currentCount,questions:[...byQuestion.values()].sort((a,b)=>b.lastAt.localeCompare(a.lastAt)||a.qid.localeCompare(b.qid))};
 }
 function makeStore(indexedDB,name,legacyRead){
 let opening;function open(){
  if(opening)return opening;
  const attempt=new Promise((resolve,reject)=>{
   let settled=false;const fail=()=>{if(!settled){settled=true;reject(Error('학습 기록 저장소를 열 수 없어요.'));}};
   try{const req=indexedDB.open(name,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('state');
    req.onsuccess=()=>{const d=req.result;if(settled){d.close();return;}settled=true;
     const clear=()=>{if(opening===attempt)opening=null;};
     d.onversionchange=()=>{d.close();clear();};d.onclose=clear;resolve(d);};
    req.onerror=req.onblocked=fail;
   }catch(e){fail();}
  });
  opening=attempt;attempt.catch(()=>{if(opening===attempt)opening=null;});return attempt;
 }
  async function transact(fn,valid=()=>true){const check=()=>{if(!valid())throw Error('대화 기억 저장 동의가 변경되었어요.');};check();const d=await open();check();return new Promise((resolve,reject)=>{let tx,result,reason;try{tx=d.transaction('state','readwrite');const store=tx.objectStore('state');tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(reason||Error('학습 기록을 저장하지 못했어요. 기존 기록은 유지합니다.'));tx.onerror=()=>{};const req=store.get('records');req.onsuccess=()=>{try{check();const missing=req.result===undefined,old=missing?state(legacyRead()):state(req.result),out=fn(old);result=out.result;if(missing||out.next){const write=store.put(state(out.next||old),'records');if(write)write.onsuccess=()=>{try{check();}catch(e){reason=e;tx.abort();}};}}catch(e){reason=e;tx.abort();}};}catch(e){reason=e;try{tx?.abort();}catch(_){}reject(e);}});}
  return {read:()=>transact(s=>({result:s})),append:(type,row,valid)=>transact(s=>{if(!['memory','usage'].includes(type))throw Error('잘못된 기록 종류');const added={memory:[],usage:[]};added[type]=[row];const m=merge(s,added);return {next:m.state,result:m.inserted>0};},valid),deleteMemory:id=>transact(s=>({next:{...s,memory:s.memory.filter(r=>r.id!==id)},result:true})),restore:incoming=>transact(s=>{const m=merge(s,incoming);return {next:m.state,result:{inserted:m.inserted,skipped:m.skipped,conflicts:m.conflicts}};})};
 }
 function historyRows(books){const out=[];for(const [book,b] of Object.entries(books||{})){if(!safeKey(book))throw Error('지원되지 않는 공책 이름입니다.');for(const [day,cats] of Object.entries(b.history||{})){for(const [part,v] of Object.entries(cats||{})){out.push(historyRow({book,day,part,done:v?.done,correct:v?.correct}));if(out.length>MAX_HISTORY)throw Error('학습 집계 한도를 초과했어요. 공책별로 백업하세요.');}}}return out;}
 function historyRow(r){if(!obj(r)||!safeKey(r.book)||!date(r.day)||!safeKey(r.part)||!count(r.done)||!count(r.correct)||r.correct>r.done)throw Error('날짜별 학습 집계가 올바르지 않아요.');return {book:r.book,day:r.day,part:r.part,done:r.done,correct:r.correct};}
 function cleanHistory(rows){if(!Array.isArray(rows)||rows.length>MAX_HISTORY)throw Error('학습 집계 한도를 초과했어요.');const keys=new Set();return rows.map(r=>{const x=historyRow(r),k=JSON.stringify([x.book,x.day,x.part]);if(keys.has(k))throw Error('중복 학습 집계가 있어요.');keys.add(k);return x;});}
 function planHistory(books,rows){const add=[];let skipped=0,conflicts=0,missingBooks=0;for(const r of cleanHistory(rows)){if(!Object.hasOwn(books,r.book)){missingBooks++;continue;}const b=books[r.book];if(!obj(b)||b.history!=null&&!obj(b.history))throw Error('기존 학습 기록 형식이 잘못되었어요. 복구를 중단합니다.');const day=b.history?.[r.day];if(day!=null&&!obj(day))throw Error('기존 날짜 기록 형식이 잘못되었어요.');if(day&&Object.hasOwn(day,r.part)){const old=day[r.part];if(old?.done===r.done&&old?.correct===r.correct)skipped++;else conflicts++;continue;}add.push(r);}return {add,skipped,conflicts,missingBooks};}
 // Only absent count cells are added, never sums, replaced scores, due dates or question review state.
 function addHistory(books,rows){const plan=planHistory(books,rows),inserted=[];for(const r of plan.add){const b=books[r.book],hadHistory=Object.hasOwn(b,'history'),prevHistory=b.history;if(!b.history)b.history={};const hadDay=Object.hasOwn(b.history,r.day),prevDay=b.history[r.day];const day=b.history[r.day]||(b.history[r.day]={});const cell={done:r.done,correct:r.correct};Object.defineProperty(day,r.part,{value:cell,writable:true,enumerable:true,configurable:true});inserted.push({b,r,day,cell,hadDay,hadHistory,prevDay,prevHistory});}return {added:inserted.length,skipped:plan.skipped,conflicts:plan.conflicts,missingBooks:plan.missingBooks,undo(){for(const {b,r,day,cell,hadDay,hadHistory,prevDay,prevHistory} of [...inserted].reverse()){if(day[r.part]===cell&&cell.done===r.done&&cell.correct===r.correct)delete day[r.part];if(Object.keys(day).length===0&&b.history?.[r.day]===day){if(!hadDay)delete b.history[r.day];else if(prevDay==null)b.history[r.day]=prevDay;}if(b.history&&Object.keys(b.history).length===0){if(!hadHistory)delete b.history;else if(prevHistory==null)b.history=prevHistory;}}}};}
 const sha=async text=>{if(!globalThis.crypto?.subtle)throw Error('안전한 백업 검증을 지원하지 않는 환경입니다. HTTPS에서 열어 주세요.');const bytes=new TextEncoder().encode(text);if(bytes.length>MAX_BYTES)throw Error('백업 파일 크기 제한을 초과했어요.');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');};
 async function pack(records,history){const payload=JSON.stringify({records:state(records),history:cleanHistory(history)});return JSON.stringify({format:'noah-learning-records-1',sha256:await sha(payload),payload});}
 async function unpack(text){if(typeof text!=='string'||text.length>MAX_BYTES*2)throw Error('백업 파일 크기가 올바르지 않아요.');let wrapper;try{wrapper=JSON.parse(text);}catch(_){throw Error('백업 파일 형식이 올바르지 않아요.');}if(wrapper?.format!=='noah-learning-records-1'||typeof wrapper.payload!=='string'||!(/^[a-f0-9]{64}$/).test(wrapper.sha256)||await sha(wrapper.payload)!==wrapper.sha256)throw Error('백업 파일이 손상되었거나 지원되지 않는 형식입니다.');const p=JSON.parse(wrapper.payload);return {records:state(p.records),history:cleanHistory(p.history)};}
 return {MAX_MEMORY,MAX_USAGE,MAX_BYTES,fingerprint,memoryRow,usageRow,state,legacy,merge,prior,memorySummary,makeStore,historyRows,planHistory,addHistory,pack,unpack};
});
