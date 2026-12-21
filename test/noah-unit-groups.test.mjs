import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=src.slice(src.indexOf('function unitPublisher('),src.indexOf('const FP =',src.indexOf('function unitPublisher(')));
const {unitCategory,unitGroups,unitMatches,unitSelection}=new Function(code+';return {unitCategory,unitGroups,unitMatches,unitSelection};')();
test('recognizes screenshot verb labels, preserves separate verbal categories and other word classes',()=>{
 for(const cat of ['동사형식 1형식 단독자동사','동사형식 1형식 자동사+전치사','동사형식 2형식 동사','동사형식 3형식 동명사목적어','동명사목적어동사','동사형식 4형식 수여동사','동사형식 5형식 기타','1형식 동사','Verb patterns'])assert.equal(unitCategory(cat),'동사',cat);
 for(const [cat,expected] of [['동명사관용표현','준동사'],['to부정사','준동사'],['01. 형용사+전치사','형용사'],['불가산명사','명사'],['부사절 접속사','접속사'],['관계대명사','대명사'],['전치사 구문','전치사'],['부사 어휘','부사'],['CT 촬영','기타 단원'],['영상학 > 흉부','영상학']])assert.equal(unitCategory(cat),expected,cat);
});
test('every exact unit survives grouping unchanged and counts remain exact',()=>{
 const rows=[['동사형식 1형식 단독자동사',26],['동사형식 2형식 동사',15],['형용사',8],['기타',4],['<script>',1],['동명사관용표현',48]];
 const before=JSON.stringify(rows),groups=unitGroups(rows);assert.equal(JSON.stringify(rows),before);
 assert.deepEqual(groups.flatMap(g=>g.rows).sort(),rows.slice().sort());assert.equal(groups.reduce((n,g)=>n+g.total,0),102);
 assert.deepEqual(groups.map(g=>g.name),['동사','준동사','형용사','기타 단원']);
});
test('subset checkbox is mixed and respects original IDs; search never mutates selection',()=>{
 const rows=[['동사 형식',9],['동사 표현',3]],sel=new Set(['동사 형식']);assert.deepEqual(unitSelection(rows,sel),{units:1,count:9,checked:false,mixed:true});
 assert.equal(unitMatches('동사 형식','동사형식'),true);assert.equal(unitMatches('형용사','동사'),false);
 assert.deepEqual(unitSelection(rows,new Set(rows.map(x=>x[0]))),{units:2,count:12,checked:true,mixed:false});
 assert.deepEqual([...sel],['동사 형식']);
});
const {unitDisplayName,unitAliasKey,unitAliases}=new Function(code+';return {unitDisplayName,unitAliasKey,unitAliases};')();
test('publisher vocabulary is grouped under vocabulary, adjectives and complements remain separate',()=>{
 for(const name of ['해커스단어 Day 01','해커스 단어장 3','Hackers Vocabulary Day 1','단어장 Day 2','형용사 해커스 단어'])assert.equal(unitCategory(name),'단어장',name);
 for(const name of ['형용사','감정 형용사','Adjective forms'])assert.equal(unitCategory(name),'형용사',name);
 for(const name of ['보어','주격 보어','목적격보어','Complement patterns'])assert.equal(unitCategory(name),'보어',name);
 assert.equal(unitDisplayName('해커스단어 Day 01'),'Day 01');
 assert.equal(unitDisplayName('Hackers Vocabulary Day 1'),'Day 1');
 assert.equal(unitDisplayName('해커스'),'단어');
});
test('duplicate labels combine into one display row but preserve every raw category',()=>{
 const rows=[['해커스단어 Day 01',8],['Hackers Vocabulary DAY 1',3],['단어장 Day 1',2],['해커스단어 Day 2',4]];
 const before=JSON.stringify(rows),aliases=unitAliases(rows);
 assert.equal(aliases.length,2);assert.equal(aliases[0].total,13);assert.equal(aliases[1].total,4);
 assert.deepEqual(aliases.flatMap(x=>x.rows),rows);assert.equal(JSON.stringify(rows),before);
 assert.equal(unitSelection(aliases[0].rows,new Set([rows[0][0]])).mixed,true);
 assert.equal(unitAliasKey('형용사 자리'),unitAliasKey('형용사자리'));
 assert.notEqual(unitAliasKey('형용사 1'),unitAliasKey('형용사 2'));
});
