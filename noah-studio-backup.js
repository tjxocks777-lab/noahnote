(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahStudioBackup=api;})(globalThis,()=>{
 'use strict';
 const MB=1024*1024,MAX=200*MB,HEADER_MAX=2*MB,COUNT=200,MAGIC='NNSTUDIO1\n';
 const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const str=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n;
 const page=x=>Number.isSafeInteger(x)&&x>=1&&x<=100000;
 const noop=()=>{};
 const fail=msg=>{throw Error(msg);};
 const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
 async function hash(blob){if(!globalThis.crypto?.subtle)fail('안전한 파일 검증을 지원하지 않는 환경입니다. HTTPS에서 다시 시도하세요.');return hex(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()));}
 const imageTypes=new Set(['image/jpeg','image/png','image/webp','image/gif','image/bmp','image/avif','image/heic','image/heif','image/tiff','image/x-icon','image/vnd.microsoft.icon','image/svg+xml']);
 function rects(xs){if(!Array.isArray(xs)||xs.length>10000)fail('가림 또는 형광펜 정보가 올바르지 않아요.');return xs.map(r=>{if(!obj(r)||!['x','y','w','h'].every(k=>Number.isFinite(r[k])&&r[k]>=0&&r[k]<=1)||r.w<=0||r.h<=0||r.x+r.w>1.000001||r.y+r.h>1.000001)fail('표시 영역이 잘못되었어요.');return {x:r.x,y:r.y,w:r.w,h:r.h};});}
 function pageMap(x,fn){if(!obj(x))fail('페이지 정보가 올바르지 않아요.');const pairs=Object.entries(x);if(pairs.length>10000)fail('페이지 정보가 너무 많아요.');return Object.fromEntries(pairs.map(([k,v])=>{if(!page(Number(k))||String(Number(k))!==k)fail('페이지 번호가 올바르지 않아요.');return [k,fn(v)];}));}
 function metadata(row){
  if(!obj(row)||!str(row.id,200)||!str(row.book,300)||!str(row.name,1000)||!['pdf','mask'].includes(row.kind))fail('학습 자료 정보가 올바르지 않아요.');
  const out={id:row.id,book:row.book,name:row.name,kind:row.kind};
  if(row.kind==='mask')return {...out,rects:rects(row.rects)};
  if(!Array.isArray(row.bookmarks)||row.bookmarks.length>10000||!row.bookmarks.every(page)||!page(row.last))fail('PDF 책갈피 또는 페이지 정보가 잘못되었어요.');
  return {...out,marks:pageMap(row.marks,rects),memo:pageMap(row.memo,v=>{if(typeof v!=='string'||v.length>16000)fail('페이지 메모 형식이 잘못되었어요.');return v;}),bookmarks:[...new Set(row.bookmarks)],last:row.last};
 }
 function sizeType(row,type,size){if(!Number.isSafeInteger(size)||size<1||size>(row.kind==='pdf'?200:15)*MB)fail('원본 크기 제한을 초과했거나 원본이 없어요.');
  if(row.kind==='pdf'&&type!=='application/pdf'||row.kind==='mask'&&!imageTypes.has(type))fail('지원되지 않는 원본 파일 형식입니다.');}
 async function checkBlob(row,blob,type){sizeType(row,type,blob.size);if(row.kind==='pdf'){const a=new Uint8Array(await blob.slice(0,1024).arrayBuffer());if(!a.some((b,i)=>b===37&&a[i+1]===80&&a[i+2]===68&&a[i+3]===70&&a[i+4]===45))fail('유효하지 않은 PDF 원본입니다.');}}
 function validateRows(rows){if(!Array.isArray(rows)||!rows.length||rows.length>COUNT)fail('백업은 1~200개 자료씩 선택하세요.');const ids=new Set();for(const r of rows){if(!obj(r)||!str(r.id,200))fail('자료 ID가 올바르지 않아요.');if(ids.has(r.id))fail('백업에 중복된 자료 ID가 있어요.');ids.add(r.id);}}
 async function pack(rows,progress=noop){
  validateRows(rows);const entries=[],blobs=[];let total=0;
  for(const row of rows){const meta=metadata(row),blob=row.blob;if(!(blob instanceof Blob))fail('원본 파일이 누락되었어요.');
   const type=meta.kind==='pdf'?'application/pdf':blob.type;await checkBlob(meta,blob,type);total+=blob.size;if(total>MAX)fail('원본 합계 200MB 이하로 나누어 선택하세요.');
   entries.push({...meta,type,size:blob.size,sha256:await hash(blob)});blobs.push(blob);progress(entries.length,rows.length);
  }
  const header=new Blob([JSON.stringify({format:1,createdAt:new Date().toISOString(),entries})]);if(header.size>HEADER_MAX)fail('페이지 메모·표시 정보가 너무 많아요. 더 적은 자료를 선택하세요.');
  // Fixed prefix + decimal header byte length + digest of metadata + binary payload.
  const pre=MAGIC+String(header.size).padStart(10,'0')+'\n'+await hash(header)+'\n';
  return new Blob([pre,header,...blobs],{type:'application/octet-stream'});
 }
 const PREFIX=MAGIC.length+11+65;
 async function unpack(file,progress=noop){
  if(!(file instanceof Blob)||file.size<PREFIX||file.size>MAX+HEADER_MAX+PREFIX)fail('백업 파일 크기 또는 형식이 올바르지 않아요.');
  const prefix=await file.slice(0,PREFIX).text(),m=/^NNSTUDIO1\n(\d{10})\n([0-9a-f]{64})\n$/.exec(prefix);
  if(!m)fail('노아노트 학습자료 백업 파일이 아닙니다.');
  const hsize=Number(m[1]);if(hsize<2||hsize>HEADER_MAX||PREFIX+hsize>file.size)fail('백업 헤더가 잘렸거나 잘못되었어요.');
  const h=file.slice(PREFIX,PREFIX+hsize);if(await hash(h)!==m[2])fail('백업 정보가 손상되었어요.');
  let header;try{header=JSON.parse(decoder.decode(await h.arrayBuffer()));}catch(_){fail('백업 정보 형식이 잘못되었어요.');}
  if(!obj(header)||header.format!==1)fail('지원하지 않는 백업 버전입니다.');validateRows(header.entries);
  let offset=PREFIX+hsize,payload=0;const rows=[];
  for(const e of header.entries){const meta=metadata(e);sizeType(meta,e.type,e.size);
   if(!/^[0-9a-f]{64}$/.test(e.sha256)||offset+e.size>file.size)fail('원본 파일 정보가 잘렸거나 잘못되었어요.');payload+=e.size;if(payload>MAX)fail('백업 원본 합계가 제한을 초과했어요.');
   const blob=file.slice(offset,offset+e.size,e.type);await checkBlob(meta,blob,e.type);if(await hash(blob)!==e.sha256)fail('원본 손상: '+meta.name);
   rows.push({...meta,blob});offset+=e.size;progress(rows.length,header.entries.length);
  }
  if(offset!==file.size)fail('백업 파일에 검증되지 않은 추가 데이터가 있어요.');
  return rows;
 }
 // Freeze a consistent committed snapshot of only the selected IDs. The list
 // shown before clicking Export can be stale after another tab edits a PDF.
 function readSelected(db,selection,book,valid=()=>true){validateRows(selection);return new Promise((resolve,reject)=>{
  let tx,failure;const rows=new Array(selection.length);
  const check=()=>{if(!valid())fail('공책 또는 화면이 바뀌었어요. 다시 시도하세요.');};
  const abort=e=>{failure=e;try{tx.abort();}catch(_){reject(e);}};
  try{check();tx=db.transaction('files','readonly');}catch(e){reject(e);return;}
  tx.oncomplete=()=>{try{check();resolve(rows);}catch(e){reject(e);}};
  tx.onabort=()=>reject(failure||Error('선택한 자료를 읽지 못했어요.'));
  tx.onerror=()=>{};
  try{
   const store=tx.objectStore('files');
   selection.forEach((sel,i)=>{
    const req=store.get(sel.id);
    req.onsuccess=()=>{try{
     check();const row=req.result;
     if(!row||row.id!==sel.id||row.book!==book||row.kind!==sel.kind||row.name!==sel.name)fail('선택한 자료가 삭제되었거나 변경되었어요. 목록을 새로 불러와 주세요.');
     rows[i]=row;
    }catch(e){abort(e);}};
   });
  }catch(e){abort(e);}
 });}
 // All additions share one readwrite transaction. Existing IDs are never overwritten.
 // Check the UI/file guard synchronously inside IDB callbacks, without awaiting
 // anything that lets the transaction auto-commit before the guard.
 function addMissing(db,rows,valid=()=>true){validateRows(rows);return new Promise((resolve,reject)=>{
  let tx,failure;let added=0,skipped=0;
  const check=()=>{if(!valid())fail('복구 중 공책 또는 선택 파일이 바뀌었어요.');};
  const abort=e=>{failure=e;try{tx.abort();}catch(_){reject(e);}};
  try{check();tx=db.transaction('files','readwrite');}catch(e){reject(e);return;}
  tx.oncomplete=()=>resolve({added,skipped});
  tx.onabort=()=>reject(failure||Error('복구 저장 실패 · 이번에 추가하려던 전체 자료를 취소했어요.'));
  tx.onerror=()=>{};
  try{const store=tx.objectStore('files');for(const row of rows){const req=store.get(row.id);req.onsuccess=()=>{try{
   check();if(req.result!==undefined){skipped++;return;}
   const put=store.add(row);put.onsuccess=()=>{try{check();added++;}catch(e){abort(e);}};
  }catch(e){abort(e);}};}}catch(e){abort(e);}
 });}
 // Compare precisely the data represented by NNSTUDIO1, not just IDs.
 function shape(row){
  if(row===undefined)return undefined;
  try{
   const m=metadata(row);if(m.bookmarks)m.bookmarks.sort((a,b)=>a-b);
   const blob=row.blob;if(!(blob instanceof Blob))return null;
   const type=m.kind==='pdf'?'application/pdf':blob.type;sizeType(m,type,blob.size);
   return JSON.stringify({meta:m,type,size:blob.size});
  }catch(_){return null;}
 }
 function restoredName(row){
  const suffix=' (복원)';
  if(row.kind==='pdf'&&/\.pdf$/i.test(row.name))return row.name.slice(0,-4).slice(0,1000-suffix.length-4)+suffix+row.name.slice(-4);
  return row.name.slice(0,1000-suffix.length)+suffix;
 }
 function readPair(db,ids,valid){return new Promise((resolve,reject)=>{
  let tx,failed;const rows=[];
  const check=()=>{if(!valid())fail('공책 또는 선택 파일이 바뀌었어요.');};
  const abort=e=>{failed=e;try{tx.abort();}catch(_){reject(e);}};
  try{check();tx=db.transaction('files','readonly');}catch(e){reject(e);return;}
  tx.oncomplete=()=>{try{check();resolve(rows);}catch(e){reject(e);}};
  tx.onabort=()=>reject(failed||Error('기존 자료를 확인하지 못했어요.'));tx.onerror=()=>{};
  try{const st=tx.objectStore('files');ids.forEach((id,i)=>{const rq=st.get(id);rq.onsuccess=()=>{try{check();rows[i]=rq.result;}catch(e){abort(e);}};});}catch(e){abort(e);}
 });}
 async function inspectRestore(db,rows,valid=()=>true,progress=noop){
  validateRows(rows);const entries=[],reserved=new Set(rows.map(r=>r.id));
  const check=()=>{if(!valid())fail('공책 또는 선택 파일이 바뀌었어요.');};
  for(const row of rows){
   check();const sig=shape(row);if(!sig)fail('검사한 백업 자료의 형식이 올바르지 않아요.');
   const digest=await hash(row.blob);check();
   const copyId='nn-restore-'+await hash(new Blob([sig,'\n',digest]));
   const copy={...row,id:copyId,name:restoredName(row)};
   const [primary,prior]=await readPair(db,[row.id,copyId],valid);check();
   const primaryShape=shape(primary),copyShape=shape(prior);
   const same=async (other,expected)=>{
    if(shape(other)!==expected)return false;
    try{const h=await hash(other.blob);return h===digest;}catch(_){return false;}
   };
   let status;
   if(await same(primary,sig))status='same';
   else if(!reserved.has(copyId)&&await same(prior,shape(copy)))status='duplicate';
   else if(primary===undefined)status='missing';
   else if(reserved.has(copyId)||prior!==undefined)status='blocked';
   else status='conflict';
   check();entries.push({row,copy,status,primaryShape,copyShape});progress(entries.length,rows.length);
  }
  return entries;
 }
 function summarizeRestore(entries){
  const out={missing:0,same:0,duplicate:0,conflict:0,blocked:0};
  for(const e of entries)out[e.status]++;
  return out;
 }
 // Never overwrite. The plan is regenerated before commit; synchronous shape
 // checks reject observable inter-tab changes inside the write transaction.
 // Blob bytes cannot be rehashed inside a live IDB callback without yielding.
 function applyRestore(db,entries,copies,valid=()=>true){return new Promise((resolve,reject)=>{
  let tx,failure;const result={added:0,copied:0,same:0,duplicate:0,conflict:0,blocked:0};
  const check=()=>{if(!valid())fail('복구 중 공책 또는 선택 파일이 바뀌었어요.');};
  const abort=e=>{failure=e;try{tx.abort();}catch(_){reject(e);}};
  try{validateRows(entries.map(e=>e.row));check();tx=db.transaction('files','readwrite');}catch(e){reject(e);return;}
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure||Error('복구 저장 실패 · 이번에 추가하려던 전체 자료를 취소했어요.'));tx.onerror=()=>{};
  try{const st=tx.objectStore('files');for(const e of entries){
   const rq=st.get(e.row.id);rq.onsuccess=()=>{try{
    check();if(shape(rq.result)!==e.primaryShape)fail('기존 자료가 변경되었어요. 다시 검사하세요.');
    const cq=st.get(e.copy.id);cq.onsuccess=()=>{try{
     check();if(shape(cq.result)!==e.copyShape)fail('복구 사본이 변경되었어요. 다시 검사하세요.');
     let row=null,kind;
     if(e.status==='missing'&&rq.result===undefined){row=e.row;kind='added';}
     else if(e.status==='conflict'&&copies&&rq.result!==undefined&&cq.result===undefined){row=e.copy;kind='copied';}
     else if(['same','duplicate','conflict','blocked'].includes(e.status)){result[e.status]++;return;}
     else fail('복구 계획이 변경되었어요. 다시 검사하세요.');
     const put=st.add(row);put.onsuccess=()=>{try{check();result[kind]++;}catch(e){abort(e);}};
    }catch(err){abort(err);}};
   }catch(err){abort(err);}};
  }}catch(e){abort(e);}
 });}
 return {pack,unpack,readSelected,addMissing,inspectRestore,summarizeRestore,applyRestore,metadata,MAX,COUNT};
});
