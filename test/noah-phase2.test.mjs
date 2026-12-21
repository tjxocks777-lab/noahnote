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
