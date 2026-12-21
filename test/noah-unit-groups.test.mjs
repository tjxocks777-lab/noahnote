import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=src.slice(src.indexOf('function unitCategory('),src.indexOf('const FP =',src.indexOf('function unitCategory(')));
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
