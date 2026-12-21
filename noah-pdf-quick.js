(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahPdfQuick=api;})(globalThis,()=>{
 'use strict';
 async function validFile(file){
   if(!file||!Number.isFinite(file.size)||file.size<5||file.size>30*1024*1024)return false;
   try{return await bounded(file.slice(0,5).text(),15000,'PDF 파일 읽기 시간 초과')==='%PDF-';}catch(_){return false;}
 }
 function scale(w,h){if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('PDF 페이지 크기가 올바르지 않아요.');const s=Math.min(2,(1400-1e-6)/Math.max(w,h),Math.sqrt(1960000/(w*h)));if(!Number.isFinite(s)||s<=0)throw Error('PDF 페이지 크기가 올바르지 않아요.');return s;}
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
 function findTextRanges(text,query){
   if(typeof text!=='string'||typeof query!=='string'||!query.trim())return [];
   // Canonical normalization preserves mathematical superscripts and original UTF-16 ranges.
   function* fallback(s){let index=0;for(const segment of s){yield {segment,index};index+=segment.length;}}
   const segments=s=>typeof Intl.Segmenter==='function'
     ?new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s):fallback(s);
   const fold=s=>s.normalize('NFC').toLowerCase();
   const needle=Array.from(segments(query),p=>fold(p.segment)).join('');
   const starts=new Map(),ends=new Map();let hay='';
   for(const p of segments(text)){starts.set(hay.length,p.index);hay+=fold(p.segment);ends.set(hay.length,p.index+p.segment.length);}
   const out=[];if(!needle)return out;
   for(let pos=0;out.length<1000;){const at=hay.indexOf(needle,pos);if(at<0)break;const end=at+needle.length;
     if(starts.has(at)&&ends.has(end)){out.push({start:starts.get(at),end:ends.get(end)});pos=end;}else pos=at+1;
   }return out;
 }
 function findText(text,query){return findTextRanges(text,query).map(r=>r.start);}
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
   let pending=null;
   return function load(){
     if(pending)return pending;
     let timer;
     const work=Promise.resolve().then(importer).then(lib=>{
       if(typeof lib?.getDocument!=='function'||!lib.GlobalWorkerOptions)throw Error('PDF 엔진 형식 오류');
       return lib;
     });
     const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(Error('PDF 엔진 연결 시간 초과 · 인터넷 연결을 확인해 주세요.'),{code:'PDF_TIMEOUT'})),timeoutMs);});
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
 function openTask(lib,bytes,ms=45000){
   // The learning app renders page images/text only; it does not need PDF JavaScript or XFA.
   const raw=lib.getDocument({data:bytes,isEvalSupported:false,enableXfa:false});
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
 function readBytes(file,ms=15000){return bounded(file.arrayBuffer(),ms,'PDF 파일 읽기 시간 초과');}
 function encodePage(work,ms=15000){return bounded(work,ms,'PDF 이미지 만들기 시간 초과');}
 function getPage(doc,n,ms=30000){return bounded(doc.getPage(n),ms,'PDF 페이지 열기 시간 초과');}
 function waitRender(task,ms=30000){return bounded(task.promise,ms,'PDF 페이지 표시 시간 초과',()=>task.cancel());}
 function readText(page,ms=15000){return bounded(page.getTextContent(),ms,'PDF 텍스트 읽기 시간 초과');}
 // Shared bounded renderer for legacy PDF attachments and text import. No changes to storage format.
 function ensure(current){if(!current())throw Error('작업 화면이 바뀌었어요.');}
 async function withDocument(file,load,work,current=()=>true){
   if(!await validFile(file))throw Error('유효한 30MB 이하 PDF를 선택하세요.');
   ensure(current);const lib=await bounded(Promise.resolve().then(load),20000,'PDF 엔진 연결 시간 초과');ensure(current);const bytes=await readBytes(file);ensure(current);
   const job=openTask(lib,bytes);
   try{const doc=await job.promise;ensure(current);return await work(doc);}
   finally{try{await job.destroy();}catch(_){}}
 }
 async function capturePages(doc,n,{current=()=>true,canvas,encode,timeout}){
   if(!Number.isFinite(n)||n<0)throw Error('PDF 페이지 수가 올바르지 않아요.');
   const out=[];n=Math.min(doc.numPages,Math.max(0,Math.min(40,Math.floor(n))));
   for(let i=1;i<=n;i++){
     ensure(current);const page=await getPage(doc,i,timeout);ensure(current);
     const base=page.getViewport({scale:1}),v=page.getViewport({scale:scale(base.width,base.height)}),cv=canvas();
     try{cv.width=Math.max(1,Math.ceil(v.width));cv.height=Math.max(1,Math.ceil(v.height));const c=cv.getContext('2d');
       c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);
       await waitRender(page.render({canvasContext:c,viewport:v}),timeout);ensure(current);
       const blob=await encodePage(encode(cv),timeout);ensure(current);if(!blob||!blob.size)throw Error('PDF 페이지 변환 실패');
       out.push({blob,ar:cv.height/cv.width});
     }finally{cv.width=cv.height=0;}
   }return out;
 }
 async function persistAttachments(items,{current,id,put,remove,referenced,commit}){
   const staged=[];let committed=false;
   try{for(const item of items){ensure(current);if(!item.blob?.size||!Number.isFinite(item.ar)||item.ar<=0)throw Error('첨부 형식 오류');
     const key=id();staged.push({id:key,ar:item.ar});if(!await put(key,item.blob))throw Error('첨부 저장 실패 · 기존 노트는 유지됩니다.');}
     ensure(current);commit(staged);committed=true;return staged;
   }finally{if(!committed)for(const row of staged){try{if(referenced(row.id)===false)await remove(row.id);}catch(_){}}}
 }
 return Object.freeze({findText,findTextRanges,validFile,scale,text,savePage,engineLoader,openTask,readBytes,encodePage,getPage,waitRender,readText,withDocument,capturePages,persistAttachments});
});
