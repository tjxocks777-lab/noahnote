(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahPdfSession=api;})(globalThis,()=>{
 'use strict';
 const validPage=n=>Number.isSafeInteger(n)&&n>=1&&n<=100000;
 const validText=s=>typeof s==='string'&&s.length<=16000;
 const valueOf=(row,n)=>row.memo?.[n]||'';
 function patch(row,change){
  if(!row||row.kind!=='pdf')throw Error('PDF가 삭제되었거나 존재하지 않아요.');
  const n=change.page;if(!validPage(n))throw Error('올바르지 않은 페이지 번호입니다.');
  const next={...row};
  if(change.kind==='memo'){
   if(!validText(change.base)||!validText(change.text))throw Error('페이지 메모는 16,000자까지 저장할 수 있어요.');
   const current=valueOf(row,n);
   if(current!==change.base&&current!==change.text){const e=Error('다른 화면에서 수정된 메모가 있어요. 작성 중인 메모는 보관합니다.');e.code='MEMO_CONFLICT';e.current=current;throw e;}
   next.memo={...row.memo,[n]:change.text};
  }else if(change.kind==='last'){next.last=n;}
  else if(change.kind==='bookmark'){
   const b=Array.isArray(row.bookmarks)?row.bookmarks:[];
   next.bookmarks=change.enabled?[...new Set([...b,n])].sort((a,b)=>a-b):b.filter(x=>x!==n);
  }else if(change.kind==='mark'){
   const a=row.marks?.[n]||[],r=change.rect;
   if(!r||!['x','y','w','h'].every(k=>Number.isFinite(r[k])&&r[k]>=0&&r[k]<=1)||r.w<=0||r.h<=0||r.x+r.w>1.000001||r.y+r.h>1.000001)throw Error('표시 영역이 올바르지 않아요.');
   if(a.length>=10000)throw Error('페이지 표시 영역이 너무 많아요.');
   next.marks={...row.marks,[n]:[...a,{x:r.x,y:r.y,w:r.w,h:r.h}]};
  }else if(change.kind==='undo'){
   const a=row.marks?.[n]||[];
   if(JSON.stringify(a)!==JSON.stringify(change.expected))throw Error('다른 화면에서 형광펜이 변경되었어요. PDF를 다시 열어 주세요.');
   next.marks={...row.marks,[n]:a.slice(0,-1)};
  }else throw Error('지원되지 않는 PDF 변경입니다.');
  return next;
 }
 // Read the most recent record and patch only the requested field, within one transaction.
 function write(db,id,change){return new Promise((resolve,reject)=>{
  let tx,next,failure;try{tx=db.transaction('files','readwrite');}catch(e){reject(e);return;}
  tx.oncomplete=()=>resolve(next);tx.onabort=()=>reject(failure||Error('PDF 저장 실패 · 기존 저장 기록은 유지됩니다.'));tx.onerror=()=>{};
  try{const st=tx.objectStore('files'),req=st.get(id);req.onsuccess=()=>{try{next=patch(req.result,change);st.put(next);}catch(e){failure=e;tx.abort();}};}catch(e){failure=e;try{tx.abort();}catch(_){reject(e);}}
 });}
 // Keep a local recovery draft until the exact edited text has committed.
 // A second writer's recovery draft must never be silently discarded.
 function drafts(storage,prefix){
  const memory=new Map(),key=(id,n)=>prefix+'pdf-draft:'+encodeURIComponent(id)+':'+n;
  const writer=(k,token)=>k+':writer:'+encodeURIComponent(token);
  function disk(k){try{const raw=storage.getItem(k);if(raw===null)return null;const d=JSON.parse(raw);if(!d||!validText(d.base)||!validText(d.text)||typeof d.token!=='string')return null;return d;}catch(_){return null;}}
  function keys(stem){const out=new Set([...memory.keys()].filter(k=>k.startsWith(stem)));
   try{for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k?.startsWith(stem))out.add(k);}}catch(_){}return [...out];}
  function readAll(id,n){const k=key(id,n),out=new Map();
   const legacy=disk(k);if(legacy)out.set(legacy.token,legacy);
   for(const wk of keys(k+':writer:').sort()){const d=disk(wk);if(d)out.set(d.token,d);}
   // Prefer this session's latest staged draft without hiding other writers.
   for(const [wk,d] of memory)if(wk.startsWith(k+':writer:')){out.delete(d.token);out.set(d.token,d);}
   return [...out.values()];
  }
  function read(id,n){const k=key(id,n);const own=[...memory].filter(([wk])=>wk.startsWith(k+':writer:')).at(-1)?.[1];return own||readAll(id,n)[0]||null;}
  function stage(id,n,base,text,token){if(!validPage(n)||!validText(base)||!validText(text)||typeof token!=='string')return false;
   const k=writer(key(id,n),token),d={base,text,token};memory.delete(k);memory.set(k,d);
   try{const json=JSON.stringify(d);storage.setItem(k,json);return storage.getItem(k)===json;}catch(_){return false;}
  }
  function clear(id,n,text,token){const k=key(id,n),wk=writer(k,token),m=memory.get(wk);if(m?.text===text)memory.delete(wk);
   for(const candidate of [wk,k])try{const d=disk(candidate);if(d?.token===token&&d.text===text)storage.removeItem(candidate);}catch(_){}
  }
  function discard(id,n,token){const d=readAll(id,n).find(x=>x.token===token);if(d)clear(id,n,d.text,token);}
  function pending(id){const stem=prefix+'pdf-draft:'+encodeURIComponent(id)+':',pages=new Set();
   for(const k of keys(stem)){const n=Number(k.slice(stem.length).split(':')[0]);if(validPage(n)&&(memory.has(k)||disk(k)))pages.add(n);}
   return [...pages].sort((a,b)=>a-b);
  }
  return {read,readAll,stage,clear,discard,pending};
 }
 function exclusive(){let busy=false;return {get busy(){return busy;},async run(fn){if(busy)return false;busy=true;try{await fn();return true;}finally{busy=false;}}};}
 return {patch,write,drafts,exclusive,valueOf,validPage};
});
