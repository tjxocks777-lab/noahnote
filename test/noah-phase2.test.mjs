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

test('PDF search preserves decomposed Korean, accent and expanded case offsets',()=>{
 assert.deepEqual(P.findTextRanges('한글 한글','한글'),[{start:0,end:6},{start:7,end:9}]);
 assert.deepEqual(P.findTextRanges('Cafe\u0301 CAFÉ','café'),[{start:0,end:5},{start:6,end:10}]);
 assert.deepEqual(P.findTextRanges('İ X x','x'),[{start:2,end:3},{start:4,end:5}]);
 assert.deepEqual(P.findTextRanges('x² x2','x2'),[{start:3,end:5}]);
});
test('voice answer does not equate scientific symbols or ambiguous choice text',()=>{
 assert.equal(C.matchAnswer('x2',{answer:'x²'}),'review');
 assert.equal(C.matchAnswer('mm',{answer:'mM'}),'review');
 assert.equal(C.matchAnswer('correct phrase',{answer:'Correct phrase'}),'match');
 assert.equal(C.matchAnswer('same',{answer:'A',choices:{A:'same',B:'same'}}),'review');
 assert.equal(C.matchAnswer('Ｂ',{answer:'A',choices:{A:'B',B:'other'}}),'review');
 assert.equal(C.matchAnswer('Ａ',{answer:'A',choices:{A:'one',B:'two'}}),'match');
});
test('textbook marks source excerpts without exposing unselected text',()=>{
 const refs=C.sourceCatalog({A:{notes:[{id:'n',title:'Long',content:'a'.repeat(13000)}]}});
 assert.equal(refs[0].sourceLength,13000);assert.equal(C.sourcePayload(refs[0],0,5000).text.length,5000);
 assert.equal(C.sourcePayload(refs[0],0,5000).excerpt,true);
 assert.equal(C.sourcePayload(C.sourceCatalog({A:{notes:[{id:'s',title:'Short',content:'text'}]}})[0],0).excerpt,false);
});
