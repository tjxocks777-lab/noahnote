// 다른 AI 의 답을 붙여넣을 때: 흔한 모양은 읽고, 애매한 정답은 짐작하지 않는다
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=html.slice(html.indexOf('const BULK_KEY='),html.indexOf('const bulkQuizKey='));
const read=new Function(src+';return b=>bulkSplit(bulkClean(b));')();
const q=(n,a='B')=>`문제: ${n}번 ____\nA: go\nB: goes\nC: going\nD: gone\n정답: ${a}\n해설: 단수`;
const why=new Function(src+';return bulkWhy;')();
const answer=b=>b.match(/^정답: (.*)$/m)[1];

test('정답 표기를 A~D 로 맞춘다',()=>{
  for(const a of ['②','2번','B번','b','(B)','**B**','B. goes','(B) goes','goes'])assert.equal(answer(read(q(1,a))[0]),'B',a);
});
test('애매한 정답은 그대로 둔다',()=>{
  for(const a of ['A, C','A 또는 B','B. going','⑤'])assert.equal(answer(read(q(1,a))[0]),a);
  assert.equal(answer(read('문제: 1+1?\nA: 1\nB: 3\nC: 2\nD: 4\n정답: 2')[0]),'2');
});
test('보기 표기를 맞추되 다섯 개짜리는 건드리지 않는다',()=>{
  for(const f of [c=>c+'. ',c=>c+') ',c=>'('+c+') ',c=>'- '+c+': ',c=>'①②③④'['ABCD'.indexOf(c)]+' '])
    assert.match(read(q(1).replace(/^([ABCD]): /gm,(_,c)=>f(c)))[0],/A: go\nB: goes\nC: going\nD: gone\n정답: B/);
  const five='문제: x\n① a\n② b\n③ c\n④ d\n⑤ e\n정답: ⑤';assert.equal(read(five)[0],five);
});
test('구분선이 없거나 이어 받은 답도 문제마다 나눈다',()=>{
  for(const s of [q(1)+'\n\n'+q(2),q(1)+'\n***\n'+q(2),'```\n'+q(1)+'\n```\n계속할까요?\n```\n'+q(2)+'\n```\n끝!']){
    const r=read(s);assert.equal(r.length,2);assert.doesNotMatch(r.join().replace(/^```\n/,''),/```|계속|끝!|\*\*\*/);
  }
});
test('문제 속 코드와 해설 속 "문제:" 는 남긴다',()=>{
  assert.match(read('문제: 출력은?\n```\nprint(1)\n```\nA: 1\nB: 2\nC: 3\nD: 4\n정답: A')[0],/```\nprint\(1\)\n```/);
  assert.equal(read(q(1)+'\n문제: 자주 나와요').length,1);
});
test('표로 준 답도 읽고, 모르는 표는 그대로 둔다',()=>{
  assert.deepEqual(read('정리했어요\n\n| 단어 | 뜻 |\n|---|:---:|\n| **apple** | 사과 |\n| bear | 곰 |\n'),['용어: apple\n뜻: 사과','용어: bear\n뜻: 곰']);
  const other='| 이름 | 나이 |\n|---|---|\n| a | 1 |';assert.deepEqual(read(other),[other]);
});
test('안 들어간 까닭을 알려 준다',()=>{
  assert.match(why(q(3,'A, C')),/“3번 ____” 정답은 A~D/);
  assert.match(why('문제: 답이 없어요\n정답:\n해설: x'),/정답 줄이/);
  assert.match(why('용어: apple',true),/뜻 줄이/);
});
test('보기 네 개가 아니어도, 대화문이나 보기별 해설이 있어도 글을 잃거나 섞지 않는다',()=>{
  const o='A: go\nB: goes\nC: going\nD: gone';
  assert.match(read(`문제: x\n${o}\nE: been\n정답: B`)[0],/④ gone\n⑤ been\n정답: ② goes/);
  assert.match(read('문제: x\nA: O\nB: X\n정답: A')[0],/① O\n② X\n정답: ① O/);
  assert.match(read(`문제: 빈칸은?\nA: Hi!\nB: ____\n${o}\n정답: B`)[0],/A\) Hi!\nB\) ____\nA: go\n/);
  assert.match(read(`문제: x\n${o}\n정답: B\n해설: 단수\nA: 틀림\nB: 맞음`)[0],/해설: 단수\nA\) 틀림\nB\) 맞음/);
  assert.equal(read(q(1))[0],q(1));
});
