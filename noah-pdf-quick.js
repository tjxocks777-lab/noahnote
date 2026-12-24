(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahPdfQuick=api;})(globalThis,()=>{
 'use strict';
 const MAX_BYTES=200*1024*1024,RANGE_CHUNK=256*1024;
 const LIMIT_LABEL='200MB';
 function blobBytes(blob){
   if(typeof blob?.arrayBuffer==='function')return blob.arrayBuffer();
   return new Promise((resolve,reject)=>{if(typeof FileReader!=='function')return reject(Error('파일 읽기를 지원하지 않아요.'));const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('파일을 읽지 못했어요.'));reader.onabort=()=>reject(Error('파일 읽기가 취소됐어요.'));reader.readAsArrayBuffer(blob);});
 }
 async function validFile(file){
   if(!file||!Number.isFinite(file.size)||file.size<5||file.size>MAX_BYTES)return false;
   try{const bytes=new Uint8Array(await bounded(blobBytes(file.slice(0,1024)),15000,'PDF 파일 읽기 시간 초과'));
     for(let i=0;i+5<=bytes.length;i++)if(bytes[i]===37&&bytes[i+1]===80&&bytes[i+2]===68&&bytes[i+3]===70&&bytes[i+4]===45)return true;
     return false;
   }catch(_){return false;}
 }
 function explainError(e){
   if(e?.name==='PasswordException')return '암호가 걸린 PDF예요. 암호를 해제한 사본을 선택해 주세요.';
   if(e?.name==='InvalidPDFException'||e?.name==='MissingPDFException')return 'PDF 형식이 손상되었거나 읽을 수 없어요. 원본 파일을 다시 내려받아 주세요.';
   if(e?.code==='PDF_ENGINE')return 'PDF 읽기 모듈을 불러오지 못했어요. 다시 시도하거나 앱을 새로고침해 주세요.';
   if(e?.code==='PDF_TIMEOUT')return e.message;
   return 'PDF를 열지 못했어요. 암호·파일 크기(200MB 이하)를 확인하고 다시 시도해 주세요.';
 }
 class LocalBinaryDataFactory{
   async fetch({kind,filename}){const base=new URL('.',document.baseURI);const module=await import(new URL('pdf-resources-5.6.205.mjs',base).href);return module.fetchAsset(kind,filename);}
 }
 // side: 긴 변의 최대 픽셀. AI 가 읽을 쪽은 사진과 같은 2000 으로 그려야 작은 글씨가 뭉개지지 않는다 (v20261225-C)
 function scale(w,h,side=1400){if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('PDF 페이지 크기가 올바르지 않아요.');const s=Math.min(side>1400?4:2,(side-1e-6)/Math.max(w,h),Math.sqrt(side*side/(w*h)));if(!Number.isFinite(s)||s<=0)throw Error('PDF 페이지 크기가 올바르지 않아요.');return s;}
 // PDF.js can split a single printed word at font/style boundaries. Only
 // join geometrically touching LTR runs; keep explicit spaces and line breaks.
 function touching(a,b){
   if(a?.dir!=='ltr'||b?.dir!=='ltr'||!Number.isFinite(a.width)||a.width<=0||!Number.isFinite(b.width)||b.width<=0)return false;
   const x=a.transform,y=b.transform;
   if(!Array.isArray(x)||!Array.isArray(y)||x.length!==6||y.length!==6||!x.every(Number.isFinite)||!y.every(Number.isFinite))return false;
   const h=Math.hypot(x[0],x[1]),j=Math.hypot(y[0],y[1]);
   if(h<=0||j<=0||!Number.isFinite(h+j)||Math.abs(h-j)>Math.max(h,j)*.25)return false;
   const ux=x[0]/h,uy=x[1]/h;
   if(Math.abs(ux-y[0]/j)+Math.abs(uy-y[1]/j)>.02)return false;
   const dx=y[4]-x[4],dy=y[5]-x[5],along=dx*ux+dy*uy,across=dx*uy-dy*ux;
   // Do not guess at superscripts, overlapping runs or other baselines.
   const tolerance=Math.max(.01,Math.min(h,j)*.045);
   return along>0&&Math.abs(across)<=tolerance&&Math.abs(along-a.width)<=tolerance;
 }
 function text(content){
   const lines=[];let out='',prev=null;
   for(const item of Array.isArray(content?.items)?content.items:[]){
     if(typeof item?.str!=='string')continue;
     const str=item.str;
     if(str){
       if(out&&!/\s/u.test(out.at(-1))&&!/^\s/u.test(str)&&!touching(prev,item))out+=' ';
       out+=str;prev=item;
     }
     if(item.hasEOL===true){lines.push(out.replace(/[^\S\r\n]+$/u,''));out='';prev=null;}
   }
   lines.push(out);return lines.join('\n').trim();
 }
 function findText(text,query){
   if(typeof text!=='string'||typeof query!=='string'||!query.trim())return [];
   // exact indices in the original text; use case-fold only when length is unchanged.
   const lower=text.toLowerCase(),q=query.toLowerCase(),fold=lower.length===text.length&&q.length===query.length,hay=fold?lower:text,needle=fold?q:query,out=[];
   for(let start=0;out.length<1000;){const at=hay.indexOf(needle,start);if(at<0)break;out.push(at);start=at+needle.length;}
   return out;
 }
 async function savePage({id,title,txt,ar,current,capture,put,store,remove,referenced}){
   let attempted=false,committed=false;
   try{
     if(!current())throw Error('페이지가 바뀌었어요.');
     const blob=await bounded(capture(),15000,'PDF 이미지 만들기 시간 초과');
     if(!blob||!current()||!Number.isFinite(ar)||ar<=0)throw Error('페이지가 바뀌었거나 이미지가 올바르지 않아요.');
     attempted=true;
     if(!await put(id,blob))throw Error('첨부 이미지 저장 공간을 확인하세요.');
     if(!current())throw Error('페이지가 바뀌었어요.');
     const result=await store(title,txt||'PDF 원본 페이지',[{id,ar}]);committed=true;return result;
   }catch(e){
     if(attempted&&!committed){try{if(referenced(id)===false)await remove(id);}catch(_){}}
     throw e;
   }
 }
 // Share one CDN load across callers. A stalled import cannot keep every PDF screen busy forever.
 // Dynamic import cannot be aborted; a late completion must not replace a newer attempt.
 function engineLoader(importer,workerSrc,timeoutMs=20000){
   let pending=null,attemptNo=0;
   return function load(){
     if(pending)return pending;
     let timer;
     const work=Promise.resolve().then(()=>importer(++attemptNo)).then(lib=>{
       if(typeof lib?.getDocument!=='function'||!lib.GlobalWorkerOptions)throw Error('PDF 엔진 형식 오류');
       return lib;
     }).catch(()=>{throw Object.assign(Error('PDF 읽기 모듈을 불러오지 못했어요. 다시 시도해 주세요.'),{code:'PDF_ENGINE'});});
     const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(Error('PDF 읽기 모듈 연결 시간 초과 · 다시 시도해 주세요.'),{code:'PDF_TIMEOUT'})),timeoutMs);});
     const attempt=Promise.race([work,deadline]).then(lib=>{lib.GlobalWorkerOptions.workerSrc=workerSrc;return lib;}).finally(()=>clearTimeout(timer));
     pending=attempt;
     attempt.catch(()=>{if(pending===attempt)pending=null;});
     return attempt;
   };
 }
 // Bound worker operations as well as the CDN import. A timeout never yields a partial result.
 function bounded(work,ms,message,onTimeout){
   let timer;
   const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{
     reject(Object.assign(Error(message),{code:'PDF_TIMEOUT'}));
     try{Promise.resolve(onTimeout?.()).catch(()=>{});}catch(_){}
   },ms);});
   return Promise.race([Promise.resolve(work),deadline]).finally(()=>clearTimeout(timer));
 }
 function openTask(lib,bytes,ms=45000,range=null,onProgress=()=>{}){
   // The learning app renders page images/text only; it does not need PDF JavaScript or XFA.
   const opts={...(range?{range,rangeChunkSize:RANGE_CHUNK,disableAutoFetch:true,disableStream:true}:{data:bytes}),isEvalSupported:false,enableXfa:false};
   if(lib.version==='5.6.205'&&typeof document!=='undefined'){
     const base=new URL('.',document.baseURI).href;
     Object.assign(opts,{BinaryDataFactory:LocalBinaryDataFactory,useWorkerFetch:false,cMapPacked:true,wasmUrl:base,iccUrl:base,isOffscreenCanvasSupported:false,isImageDecoderSupported:false});
   }
   const raw=lib.getDocument(opts);
   raw.onProgress=onProgress;
   let destroyed=false,closing;
   function destroy(){
     if(!destroyed){destroyed=true;closing=bounded(Promise.resolve().then(()=>raw.destroy()),2000,'PDF 정리 시간 초과').catch(()=>{});}
     return closing;
   }
   const promise=bounded(raw.promise,ms,'PDF 문서 열기 시간 초과',destroy).then(doc=>{
     if(destroyed)throw Error('PDF 작업이 종료됐어요.');
     if(!Number.isSafeInteger(doc?.numPages)||doc.numPages<1)throw Error('PDF 페이지 정보가 올바르지 않아요.');
     return doc;
   }).catch(error=>{destroy();throw error;});
   return {promise,destroy};
 }
 function readBytes(file,ms=60000){return bounded(blobBytes(file),ms,'PDF 파일 읽기 시간 초과');}
 // Request only the local file ranges PDF.js needs. No remote upload, no full
 // ArrayBuffer copy on large files. PDF.js may still retain decoded document data.
 async function openFileTask(lib,file,{progress=()=>{},current=()=>true}={}){
   ensure(current);
   if(typeof lib.PDFDataRangeTransport!=='function'||file.size<=RANGE_CHUNK){
     if(file.size>8*1024*1024)throw Error('대용량 PDF 읽기 모듈을 지원하지 않아요.');
     const bytes=await readBytes(file);ensure(current);return openTask(lib,bytes,45000,null,progress);
   }
   const initial=new Uint8Array(await bounded(blobBytes(file.slice(0,RANGE_CHUNK)),30000,'PDF 파일 읽기 시간 초과'));
   ensure(current);
   let closed=false,fail;
   const failed=new Promise((_,reject)=>{fail=reject;});failed.catch(()=>{});
   const range=new lib.PDFDataRangeTransport(file.size,initial,false,file.name);
   range.abort=()=>{closed=true;};
   range.requestDataRange=(begin,end)=>{
     if(closed)return;
     if(!Number.isSafeInteger(begin)||!Number.isSafeInteger(end)||begin<0||end<=begin||end>file.size){fail(Error('PDF 파일 범위 오류'));return;}
     bounded(blobBytes(file.slice(begin,end)),60000,'PDF 파일 읽기 시간 초과').then(buffer=>{
       if(closed)return;if(buffer.byteLength!==end-begin)throw Error('PDF 파일을 완전히 읽지 못했어요.');
       range.onDataRange(begin,new Uint8Array(buffer));
     }).catch(error=>{if(!closed){fail(error);closed=true;}});
   };
   let job;
   try{job=openTask(lib,null,90000,range,progress);}catch(e){range.abort();throw e;}
   const destroy=()=>{range.abort();return job.destroy();};
   const promise=Promise.race([job.promise,failed]).catch(e=>{destroy();throw e;});
   // Surface slice errors after the document opened too: a pending render is
   // cancelled by destroying the worker rather than leaving it waiting indefinitely.
   failed.catch(()=>destroy());
   return {promise,destroy};
 }
 function pageSelection(value,total,max){
   if(!Number.isSafeInteger(total)||total<1||!Number.isSafeInteger(max)||max<1)throw Error('선택 가능한 페이지가 없어요.');
   const selected=new Set();
   // 폰 자판과 문서에서 옮겨 적는 모양(1–3, 2 ~ 4, 7쪽)도 받는다 (v20261225-C)
   const tidy=String(value).normalize('NFKC').replace(/[\u2010-\u2015\u2212\u301c~]/g,'-').replace(/쪽|페이지/g,' ').replace(/\s*-\s*/g,'-').trim();
   for(const token of tidy.split(/[,\s]+/).filter((t,i,a)=>t||a.length===1)){
     const m=/^(\d+)(?:-(\d+))?$/.exec(token);
     if(!m)throw Error('페이지 번호 또는 범위를 입력하세요. 예: 1, 5-8');
     const a=Number(m[1]),b=Number(m[2]||m[1]);
     if(Math.max(a,b)>total)throw Error('이 PDF는 '+total+'쪽까지 있어요.');
     if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<1||b<a)throw Error('쪽 번호를 작은 수부터 적어 주세요. 예: 5-8');
     if(b-a+1>max)throw Error('페이지 범위와 최대 '+max+'쪽 제한을 확인해 주세요.');
     for(let n=a;n<=b;n++){selected.add(n);if(selected.size>max)throw Error('한 번에 최대 '+max+'쪽까지 선택할 수 있어요.');}
   }
   return [...selected].sort((a,b)=>a-b);
 }
 function encodePage(work,ms=15000){return bounded(work,ms,'PDF 이미지 만들기 시간 초과');}
 function getPage(doc,n,ms=30000){return bounded(doc.getPage(n),ms,'PDF 페이지 열기 시간 초과');}
 function waitRender(task,ms=30000){return bounded(task.promise,ms,'PDF 페이지 표시 시간 초과',()=>task.cancel());}
 function readText(page,ms=15000){return bounded(page.getTextContent(),ms,'PDF 텍스트 읽기 시간 초과');}
 // Shared bounded renderer for legacy PDF attachments and text import. No changes to storage format.
 function ensure(current){if(!current())throw Error('작업 화면이 바뀌었어요.');}
 async function withDocument(file,load,work,current=()=>true){
   if(!await validFile(file))throw Error('유효한 200MB 이하 PDF를 선택하세요.');
   ensure(current);const lib=await bounded(Promise.resolve().then(load),20000,'PDF 엔진 연결 시간 초과');ensure(current);const job=await openFileTask(lib,file,{current});
   try{const doc=await job.promise;ensure(current);return await work(doc);}
   finally{try{await job.destroy();}catch(_){}}
 }
 async function capturePages(doc,n,{current=()=>true,canvas,encode,timeout,side,failed=null,progress=()=>{}}){
   if(!Array.isArray(n)&&(!Number.isFinite(n)||n<0))throw Error('PDF 페이지 수가 올바르지 않아요.');
   const pages=Array.isArray(n)?n:Array.from({length:Math.min(doc.numPages,Math.max(0,Math.min(40,Math.floor(n)||0)))},(_,i)=>i+1);
   if(pages.some(i=>!Number.isSafeInteger(i)||i<1||i>doc.numPages))throw Error('PDF 페이지 수가 올바르지 않아요.');
   // failed 를 주면 못 여는 쪽만 건너뛰고 나머지는 돌려준다. 잇달아 세 번 멈추면 남은 쪽은 기다리지 않는다 (v20261225-C)
   const out=[];let stalled=0,done=0;
   for(const i of pages){
     ensure(current);let page=null,cv;
     try{if(stalled>=3)throw Object.assign(Error('PDF 페이지 열기 시간 초과'),{code:'PDF_TIMEOUT'});
       page=await getPage(doc,i,timeout);ensure(current);const base=page.getViewport({scale:1}),v=page.getViewport({scale:scale(base.width,base.height,side)});cv=canvas();cv.width=Math.max(1,Math.ceil(v.width));cv.height=Math.max(1,Math.ceil(v.height));const c=cv.getContext('2d');
       c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);
       await waitRender(page.render({canvasContext:c,viewport:v}),timeout);ensure(current);
       const blob=await encodePage(encode(cv),timeout);ensure(current);if(!blob||!blob.size)throw Error('PDF 페이지 변환 실패');
       out.push({blob,ar:cv.height/cv.width,...(failed?{page:i}:{})});stalled=0;
     }catch(e){ensure(current);if(!failed)throw e;stalled=e?.code==='PDF_TIMEOUT'?stalled+1:0;failed(i,e);
     }finally{if(cv)cv.width=cv.height=0;try{page?.cleanup?.();}catch(_){}}
     progress(++done,pages.length,i);
   }return out;
 }
 async function persistAttachments(items,{current,id,put,remove,referenced,commit}){
   const staged=[];let committed=false;
   try{for(const item of items){ensure(current);if(!item.blob?.size||!Number.isFinite(item.ar)||item.ar<=0)throw Error('첨부 형식 오류');
     const key=id();staged.push({id:key,ar:item.ar});if(!await put(key,item.blob))throw Error('첨부 저장 실패 · 기존 노트는 유지됩니다.');}
     ensure(current);commit(staged);committed=true;return staged;
   }finally{if(!committed)for(const row of staged){try{if(referenced(row.id)===false)await remove(row.id);}catch(_){}}}
 }
 return Object.freeze({MAX_BYTES,LIMIT_LABEL,openFileTask,pageSelection,findText,validFile,explainError,scale,text,savePage,engineLoader,openTask,readBytes,encodePage,getPage,waitRender,readText,withDocument,capturePages,persistAttachments});
});
