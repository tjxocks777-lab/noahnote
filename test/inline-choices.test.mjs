// 문제 글에 ①~⑤ 로 적힌 보기를 화면에서만 나눠 누르게 하는 함수
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const at=html.indexOf('function csInline(');
const f=new Function(html.slice(at,html.indexOf('\n}\n',at)+2)+';return csInline;')();
const five='수도가 아닌 것은?\n① 서울\n② 도쿄\n③ 뉴욕\n④ 파리\n⑤ 런던';
test('보기와 정답이 분명하면 나눈다',()=>{
  for(const answer of ['③ 뉴욕','③','③번']){const r=f({question:five,answer});assert.equal(r.title,'수도가 아닌 것은?');assert.deepEqual(r.options.map(o=>o.ok),[false,false,true,false,false]);}
  assert.equal(f({question:'x?\n① a b ② c ③ d',answer:'②'}).options[0].text,'a b');
  assert.equal(f({question:'둥글다\n① O\n② X',answer:'① O'}).options.length,2);
});
test('애매하면 나누지 않는다',()=>{
  for(const q of [{question:five,answer:'①, ③'},{question:five,answer:'뉴욕'},{question:five,answer:'③ 런던'},
    {question:'밑줄 친 ①~⑤ 중 틀린 것은?\nI ①have ②been ③looking',answer:'②'},{question:'다음은?\n① a\n② b\n(단, c는 뺀다)',answer:'①'},
    {question:'x\n① a\n③ b',answer:'①'},{question:five,answer:'③',type:'memo'},{question:five,answer:'C',choices:{A:'1'}}])assert.equal(f(q),null,JSON.stringify(q));
});
