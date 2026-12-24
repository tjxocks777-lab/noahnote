import test from 'node:test';
import assert from 'node:assert/strict';
import C from '../noah-studio-core.js';
import P from '../noah-pdf-quick.js';
const books={A:{notes:[{id:'n',title:'한국어',content:'근거 문장'}],questions:[{id:'q',question:'Question',answer:'A',choices:{A:'one',B:'two'},exp:{text:'explanation'}},{id:'d',question:'x'},{id:'d',question:'y'}]},B:{notes:[{id:'n',title:'Other',content:'private'}]}};
test('material catalog isolates books, rejects duplicate ids and detects source changes',()=>{
 const b=structuredClone(books), before=JSON.stringify(b), refs=C.sourceCatalog(b);
 assert.equal(refs.length,3);assert.equal(JSON.stringify(b),before);assert.ok(refs[1].text.includes('explanation'));assert.ok(C.semanticCurrent(b,refs[0]));
 b.A.notes[0].content+=' changed';assert.equal(C.semanticCurrent(b,refs[0]),false);assert.ok(C.semanticCurrent(b,refs[2]));
});
const section={heading:'Concept',content:'Explanation',question:'What?',answer:'Answer',sources:[0,0]};
test('textbook requires answer and in-range integer citations',()=>{
 const refs=C.sourceCatalog(books);const result=C.textbookReport({title:'Textbook',sections:[section]},refs);assert.deepEqual(result.sections[0].sources,[0]);
 for(const bad of [{sources:[]},{sources:[3]},{sources:['0']},{answer:''},{content:''}])assert.throws(()=>C.textbookReport({title:'Book',sections:[{...section,...bad}]},refs));
});
test('verification rejects unstructured reports and retains uncertainty',()=>{
 assert.deepEqual(C.verifyReport({verdict:'uncertain',reason:'No source'}),{verdict:'uncertain',reason:'No source',proposal:''});
 assert.throws(()=>C.verifyReport({verdict:'correct',reason:'x'}));assert.throws(()=>C.verifyReport({verdict:'consistent'}));
});
test('difficulty needs two valid distinct historical dates, duplicates count conservatively',()=>{
 const d='2026-12-21',level=recall=>C.difficultyRecorded({recall},d);
 assert.equal(level([['2026-12-20',1],['2026-12-20',0],['2026-12-22',1],['2026-02-30',1]]),'unknown');
 assert.equal(level([['2026-12-20',1],['2026-12-19',1]]),'easy');
 assert.equal(level([['2026-12-20',1],['2026-12-20',0],['2026-12-19',1]]),'hard');
 assert.equal(level([['2026-12-18',0],['2026-12-19',1],['2026-12-20',1]]),'medium');
});
test('voice comparison does not infer correctness for unmatched responses',()=>{
 const q={answer:'A',choices:{A:'Correct phrase'}};
 assert.equal(C.matchAnswer('Ａ',q),'match');assert.equal(C.matchAnswer(' correct   phrase ',q),'match');assert.equal(C.matchAnswer('other',q),'review');assert.equal(C.matchAnswer('',q),'unknown');
});
test('PDF page search gives original offsets, handles fold expansion and caps results',()=>{
 assert.deepEqual(P.findText('Alpha alpha ALPHA','alpha'),[0,6,12]);assert.deepEqual(P.findText('İx x','x'),[1,3]);assert.deepEqual(P.findText('한글 한글','한글'),[0,3]);assert.deepEqual(P.findText('abc',' '),[]);assert.equal(P.findText('a'.repeat(2000),'a').length,1000);
});

test('source QA sends selected excerpts only, verifies exact received quotations and refuses unsupported answers',()=>{
 const ref=C.sourceCatalog(books)[0],sources=C.qaSources([ref],'근거');
 assert.equal(sources.length,1);assert.equal(sources[0].text,'근거 문장');assert.ok(!JSON.stringify(sources).includes('private'));
 const r=C.qaReport({status:'supported',answer:'설명',citations:[{index:0,quote:'근거 문장'}]},sources);
 assert.equal(r.citations[0].quote,'근거 문장');
 for(const c of [{index:1,quote:'근거 문장'},{index:0,quote:'존재하지 않는 문장'},{index:'0',quote:'근거 문장'}])assert.throws(()=>C.qaReport({status:'supported',answer:'설명',citations:[c]},sources));
 assert.throws(()=>C.qaReport({status:'supported',answer:'설명',citations:[]},sources));
 assert.deepEqual(C.qaReport({status:'insufficient',answer:'추측 내용',citations:[]},sources).citations,[]);
});
test('QA excerpts rank query text without transmitting undisplayed long source',()=>{
 const refs=[{title:'자료',text:'x'.repeat(5000)+' CT computed tomography '+ 'z'.repeat(5000)}];
 const src=C.qaSources(refs,'computed tomography')[0];assert.ok(src.text.includes('computed tomography'));assert.ok(src.text.length<=3600);
 assert.throws(()=>C.qaSources([], '질문'));
});

test('PDF QA uses actual extracted page text only, checks active page and does not save without action',async()=>{
 const {readFileSync}=await import('node:fs'),src=readFileSync(new URL('../noah-studio.js',import.meta.url),'utf8');
 const start=src.indexOf("on('studio-pdf-ask',"),end=src.indexOf('let findOffset=',start);
 const code=src.slice(start,end);
 let handler,providerResolve,calls=0,source;
 const page={id:'pdf1',n:2,originalText:'Original source facts'},owner={},active={id:'pdf1',name:'PDF example'},root={isConnected:true},els={'studio-pdf-question':{value:'What facts?'},'studio-pdf-answer':{innerHTML:'',replaceChildren(){this.innerHTML='';}}};
 let alive=true;
 const fn=new Function('on','run','guard','owner','root','view','active','D','qaRevision','C','alive','safe','confirm','invoke','say','card','E',code);
 fn((id,x)=>handler=x,x=>x(),()=>{},owner,root,page,active,id=>els[id],0,C,()=>alive,()=>true,()=>true,(_kind,prompt)=>{calls++;source=prompt;return new Promise(resolve=>providerResolve=resolve);},()=>{},x=>x,x=>x);
 const pending=handler();assert.equal(calls,1);assert.match(source,/Original source facts/);assert.doesNotMatch(source,/memo|blob/);
 alive=false;providerResolve({status:'supported',answer:'answer',citations:[{index:0,quote:'Original source facts'}]});await pending;
 assert.equal(els['studio-pdf-answer'].innerHTML,'');
});
test('local text AI rejects repeated simultaneous request, then releases lock after success and failure',async()=>{
 const {readFileSync}=await import('node:fs'),src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const code=src.slice(src.indexOf('const aiTextPending='),src.indexOf('function aiPanel('));
 let resolve,requests=0,tracks=0;
 const f=new Function('scanModel','scanHeaders','scanRequest','SCAN_ENDPOINT','aiResponseData','parseAiJson','aiUsageTrack',code+';return aiJson;')(()=> 'fixture',()=>({'x-beta-token':'fixture-only'}),()=>{requests++;return new Promise(r=>resolve=r);},'/fixture',r=>r,s=>({value:JSON.parse(s),cut:false}),()=>tracks++);
 const first=f('question',100);await assert.rejects(f('question',100),/같은 AI 요청/);assert.equal(requests,1);
 resolve({content:[{type:'text',text:'{"text":"answer"}'}]});assert.equal((await first).text,'answer');
 const second=f('question',100);resolve({content:[{type:'text',text:'not json'}]});await assert.rejects(second);assert.equal(requests,2);
 const third=f('question',100);resolve({content:[{type:'text',text:'{"text":"retry"}'}]});assert.equal((await third).text,'retry');assert.equal(tracks,3);
});

test('PDF upload accepts MIME-less valid header within first KiB and rejects damaged files',async()=>{
 const good=new Blob(['\ufeff%PDF-1.4\nfixture'],{type:'application/octet-stream'});
 assert.equal(await P.validFile(good),true);
 assert.equal(await P.validFile(new Blob(['not a PDF'])),false);
 assert.equal(await P.validFile(new Blob(['x'.repeat(1024)+'%PDF-1.4'])),false);
 assert.match(P.explainError({name:'PasswordException'}),/암호/);
 assert.match(P.explainError({code:'PDF_ENGINE'}),/모듈/);
});

test('200 MiB PDF boundary uses header reads only and page selection reaches entire book',async()=>{
 const fake=size=>({size,slice:(a,b)=>{assert.equal(a,0);assert.equal(b,1024);return new Blob(['%PDF-1.4']);}});
 assert.equal(P.MAX_BYTES,200*1024*1024);
 assert.equal(await P.validFile(fake(P.MAX_BYTES)),true);
 assert.equal(await P.validFile(fake(P.MAX_BYTES+1)),false);
 assert.deepEqual(P.pageSelection('1, 65-67 99',100,5),[1,65,66,67,99]);
 assert.deepEqual(P.pageSelection('99,99,100',100,2),[99,100]);
 for(const val of ['0','101','1-100','3-1','1.2','1,2-6'])assert.throws(()=>P.pageSelection(val,100,5));
});

test('large PDF opens through bounded local slices, not a whole-file ArrayBuffer',async()=>{
 const size=200*1024*1024,reads=[],fake={size,name:'large.pdf',slice(a,b){reads.push([a,b]);return {arrayBuffer:async()=>new ArrayBuffer(b-a)};},arrayBuffer(){throw Error('full read forbidden');}};
 let transport,options,destroyed=false;
 class Range{constructor(length,initial){assert.equal(length,size);assert.equal(initial.length,256*1024);}onDataRange(a,bytes){assert.equal(a,size-256*1024);assert.equal(bytes.length,256*1024);}}
 const lib={PDFDataRangeTransport:Range,getDocument(opts){options=opts;transport=opts.range;return {promise:Promise.resolve({numPages:700}),destroy(){destroyed=true;transport.abort();}};}};
 const job=await P.openFileTask(lib,fake);assert.equal((await job.promise).numPages,700);
 assert.equal(options.disableAutoFetch,true);assert.equal(options.disableStream,true);assert.equal(options.data,undefined);
 transport.requestDataRange(size-256*1024,size);await new Promise(r=>setTimeout(r,0));
 assert.deepEqual(reads,[[0,256*1024],[size-256*1024,size]]);
 await job.destroy();assert.equal(destroyed,true);transport.requestDataRange(0,10);assert.equal(reads.length,2);
});

test('bulk TXT source accepts 200 MiB, streams in bounded slices and rejects oversized input',async()=>{
 const {readFileSync}=await import('node:fs');
 const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const code=src.slice(src.indexOf('const BULK_FILE_MAX='),src.indexOf('const bulkQuizKey='));
 const {bulkReadBlocks,BULK_FILE_MAX,BULK_READ_CHUNK}=new Function(code+';return {bulkReadBlocks,BULK_FILE_MAX,BULK_READ_CHUNK};')();
 const total=200*1024*1024;assert.equal(BULK_FILE_MAX,total);
 let reads=0,progress=0;
 const file={size:total,arrayBuffer(){throw Error('full read disallowed');},slice(a,b){
   reads++;assert.ok(b-a<=BULK_READ_CHUNK);
   const bytes=new Uint8Array(b-a).fill(32),tail=new TextEncoder().encode(a===0?'\n문제: 첫 문제\n정답: 1\n---\n':b===total?'\n문제: 마지막 문제\n정답: 2\n---\n':'\n---\n');
   bytes.set(tail,bytes.length-tail.length);return {arrayBuffer:async()=>bytes.buffer};
 }};
 const found=[];for await(const b of bulkReadBlocks(file,(n,t)=>{assert.equal(t,total);progress=n;}))found.push(b);
 assert.deepEqual(found,['문제: 첫 문제\n정답: 1','문제: 마지막 문제\n정답: 2']);assert.equal(reads,total/BULK_READ_CHUNK);assert.equal(progress,total);
 await assert.rejects(async()=>{for await(const b of bulkReadBlocks({size:total+1,slice(){throw Error('must not read');}})){}},/200MB/);
});
test('bulk TXT handles UTF-8 characters crossing chunk boundaries, CRLF and malformed text safely',async()=>{
 const {readFileSync}=await import('node:fs');const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const code=src.slice(src.indexOf('const BULK_FILE_MAX='),src.indexOf('const bulkQuizKey='));
 const {bulkReadBlocks,BULK_READ_CHUNK}=new Function(code+';return {bulkReadBlocks,BULK_READ_CHUNK};')();
 const prefix=' '.repeat(BULK_READ_CHUNK-1);
 const rows=[];for await(const b of bulkReadBlocks(new Blob([prefix+'용어: 고양이\r\n뜻: cat\r\n---\r\n용어: 개\n뜻: dog'])))rows.push(b);
 assert.deepEqual(rows,['용어: 고양이\n뜻: cat','용어: 개\n뜻: dog']);
 await assert.rejects(async()=>{for await(const b of bulkReadBlocks(new Blob([new Uint8Array([255,255])]))){}});
 await assert.rejects(async()=>{for await(const b of bulkReadBlocks(new Blob(['x'.repeat(1024*1024+1)]))){}},/너무 길어요/);
});
test('PDF page numbers accept phone punctuation and say how many pages exist',()=>{
 for(const [v,want] of [['1–3',[1,2,3]],['2 - 4',[2,3,4]],['5～6, 1쪽',[1,5,6]],['1, , 3',[1,3]]])assert.deepEqual(P.pageSelection(v,8,8),want);
 assert.throws(()=>P.pageSelection('9',8,8),/8쪽까지/);
 for(const v of ['','3-','abc','5-2'])assert.throws(()=>P.pageSelection(v,8,8));
});
test('PDF pages for AI use photo resolution while other PDF screens keep their size',()=>{
 for(const [w,h] of [[595,842],[1191,842],[420,595]]){
  assert.ok(Math.ceil(Math.max(w,h)*P.scale(w,h))<=1400);
  const big=Math.ceil(Math.max(w,h)*P.scale(w,h,2000));assert.ok(big>=1999&&big<=2000,String(big));
 }
});
test('one unreadable PDF page is skipped by number only when the caller asks; stalls stop waiting',async()=>{
 const page={getViewport:({scale})=>({width:100*scale,height:200*scale}),render:()=>({promise:Promise.resolve(),cancel(){}}),cleanup(){}};
 const deps={canvas:()=>({getContext:()=>({fillRect(){}})}),encode:async()=>new Blob(['x'])};
 const doc=bad=>({numPages:9,asked:[],getPage(n){this.asked.push(n);return bad(n);}});
 const one=()=>doc(n=>n===3?Promise.reject(Error('Page dictionary')):Promise.resolve(page));
 await assert.rejects(P.capturePages(one(),[2,3,4],deps),/Page dictionary/);
 const lost=[],steps=[];
 const rows=await P.capturePages(one(),[2,3,4],{...deps,failed:i=>lost.push(i),progress:(d,t)=>steps.push(d+'/'+t)});
 assert.deepEqual(rows.map(r=>r.page),[2,4]);assert.deepEqual(lost,[3]);assert.deepEqual(steps,['1/3','2/3','3/3']);
 const hung=doc(()=>new Promise(()=>{})),gone=[];
 assert.deepEqual(await P.capturePages(hung,[1,2,3,4,5,6],{...deps,timeout:5,failed:i=>gone.push(i)}),[]);
 assert.equal(hung.asked.length,3);assert.equal(gone.length,6);
 let live=true;const moved=doc(()=>{live=false;return Promise.reject(Error('x'));});
 await assert.rejects(P.capturePages(moved,[1,2],{...deps,current:()=>live,failed:()=>{}}),/작업 화면/);
});
