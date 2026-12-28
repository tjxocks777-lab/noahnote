// 단어장: 설명 칸에 섞인 품사·예문·해석·메모를 보일 때만 나눈다 (v20261228-Q)
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8'),a=src.indexOf('const WL_PAGE='),b=src.indexOf('function wlTools(');
const {wlParts,wlMark}=new Function('escapeHtml',src.slice(a,b)+';return {wlParts,wlMark}')(x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;'));
const rows=(explanation,question='approve',kpx)=>{const p=wlParts({question,explanation,kpx});return [p.pos,p.rows.map(r=>r.ex?[r.ex,r.ko]:r.memo)];};
test('품사, 예문, 해석을 줄마다 나눈다',()=>{
 assert.deepEqual(rows('동사\nThe manager approved the budget.\n관리자가 예산을 승인했다.'),['동',[['The manager approved the budget.','관리자가 예산을 승인했다.']]]);
 assert.deepEqual(rows('명사, 동사\n예) I approve of it. (나는 찬성한다.)'),['명·동',[['I approve of it.','나는 찬성한다.']]]);
 assert.deepEqual(rows('v.\n유의어: endorse, sanction, permit'),['v.',['유의어: endorse, sanction, permit']]);
});
test('메모는 잃지 않고 그대로 보인다',()=>{
 assert.deepEqual(rows('세조 때 시작해 성종 때 완성','경국대전'),['',['세조 때 시작해 성종 때 완성']]);
 assert.deepEqual(rows('I approve of it.\n유의어: endorse'),['',[['I approve of it.',''],'유의어: endorse']]);
 assert.deepEqual(rows(undefined),['',[]]);
});
test('앱이 만든 예문은 AI 예문이라고 표시한다',()=>{
 const p=wlParts({question:'annual',explanation:'형용사',kpx:'The **annual** report is ready.\n→ 연례 보고서가 준비됐어요.'});
 assert.equal(p.rows[0].ko,'연례 보고서가 준비됐어요.');assert.match(p.html,/<mark>annual<\/mark>/);assert.match(p.html,/AI 예문/);
});
test('바뀐 꼴에도 색을 칠하고 글은 안전하게 넣는다',()=>{
 assert.equal(wlMark('He was approving <b>it</b>.','approve'),'He was <mark>approving</mark> &lt;b>it&lt;/b>.');
 assert.equal(wlMark('They put off the trip.','put off'),'They <mark>put off</mark> the trip.');
 assert.equal(wlMark('It is good to go.','go'),'It is good to <mark>go</mark>.');
 assert.equal(wlMark('a c++ (b) line here','c++ ('),'a c++ (b) line here');
});
