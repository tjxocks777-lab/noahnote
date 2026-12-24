// 요점 카드: AI 가 읽은 개념을 글로 바꾸고, 글을 다시 카드로 그리고, 떠올리기 날짜를 정하는 순수 함수
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>0&&j>i,a);return src.slice(i,j);};
const line=h=>cut(h,'\n}\n')+'\n}\n';
const code="const escapeHtml=v=>String(v??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]),escapeAttr=v=>escapeHtml(v).replace(/\"/g,'&quot;');\n"+line('function addDays(')+line('function scanNorm(').split('\n')[0]+'\n'+cut('/* ---------- 요점 카드 · 순수 함수 (','/* ---------- 요점 카드 · 순수 함수 끝')+cut('function groupScanResults(','function scanNorm(')+cut('function kpPartOf(','async function kpCommit(');
const K=new Function(code+';return {kpFromScan,kpParse,kpCore,kpHtml,kpGrade,kpWeak,kpQueue,groupScanResults,kpPartOf};')();

test('네 가지 모양이 글로 담기고 같은 내용의 카드로 다시 읽힌다',()=>{
  const f=K.kpFromScan({title:'가정법 과거',core:'지금 사실과 반대로 말할 때 써요.',shape:'formula',body:['If + 주어 + 과거동사,','주어 + would + 동사원형'],example:'If I were you, I would go.',gloss:'내가 너라면 갈 텐데.',tip:'',trap:['뜻은 지금이에요.']});
  assert.deepEqual(K.kpParse(f.content).map(x=>x.head),['한 줄 핵심','공식','예시','자주 틀려요']);   // 원문에 없는 칸은 생기지 않는다
  assert.equal(K.kpCore(f.content),'지금 사실과 반대로 말할 때 써요.');
  assert.match(K.kpHtml(f.content),/<small>내가 너라면 갈 텐데\.<\/small>/);
  const c=K.kpFromScan({title:'during과 while',core:'뒤에 오는 말이 달라요.',shape:'compare',body:[{name:'during',rule:'+ 명사',example:'during the meeting',meaning:'회의하는 동안'},{name:'while',rule:'+ 주어 + 동사',example:'',meaning:''}]});
  assert.match(c.content,/^during \| \+ 명사 \| during the meeting \| 회의하는 동안$/m);assert.match(c.content,/^while \| \+ 주어 \+ 동사$/m);
  assert.equal(K.kpHtml(c.content).match(/<strong>/g).length,2);
  const o=K.kpFromScan({title:'건국',core:'새 나라를 세웠어요.',shape:'order',body:[{mark:'1388',name:'위화도 회군',desc:'군대를 돌렸어요.'},{mark:'',name:'조선 건국',desc:''}]});
  assert.match(K.kpHtml(o.content),/<b>1388<\/b>/);assert.match(K.kpHtml(o.content),/<b>2<\/b><div><p>조선 건국/);
});
test('형식이 어긋난 답도 내용을 잃지 않는다',()=>{
  assert.match(K.kpFromScan({title:'x',core:'핵심',shape:'이상한 값',body:'한 줄'}).content,/■ 정리\n한 줄/);
  assert.match(K.kpFromScan({title:'x',core:'핵심',shape:'compare',body:['하나','둘']}).content,/■ 정리\n하나\n둘/);
  const abs=K.kpFromScan({title:'절댓값',core:'거리예요.',shape:'compare',body:[{name:'|x|',rule:'x의 거리'},{name:'x',rule:'그대로'}]});
  assert.equal(K.kpParse(abs.content)[1].lines[0].split(' | ').length,2);
  assert.deepEqual(K.kpFromScan({title:'옛 형식',content:'■ 소제목\n본문'}),{title:'옛 형식',category:'',content:'■ 소제목\n본문'});
  assert.equal(K.kpFromScan({title:'제목만'}),null);assert.equal(K.kpFromScan(null),null);
});
test('예전 요점은 카드로 바뀌지 않고, 화면에 넣는 글은 모두 이스케이프된다',()=>{
  for(const t of ['In and on','■ 시제\n- 현재','',null])assert.equal(K.kpParse(t),null);
  const html=K.kpHtml('■ 한 줄 핵심\n<img src=x onerror=1>\n■ <b>\n"a"\n■ 비교\n<i> | <u>\nb | c\n■ 순서\n<s> | <q> | <a>',[],true);
  assert.doesNotMatch(html,/<img|<i>|<u>|<s>|<q>|<a>|<b>"/);
});
test('PDF 여러 쪽의 개념은 쪽 번호와 함께 한 장씩 나뉘고, 단원은 앞쪽을 잇는다',()=>{
  const card=(title,category='')=>({kind:'note',title,category,core:title+' 핵심',shape:'list',body:['a']});
  const g=K.groupScanResults([[card('하나','문법 / 가정법'),card('둘')],null,[card('셋'),{kind:'practice',question:'q',answer:'A'},{kind:'memo',term:'t',meaning:'m'}]]);
  const notes=new Map(g).get('note');
  assert.deepEqual(notes.map(n=>[n.title,n.page]),[['하나',1],['둘',1],['셋',3]]);assert.equal(new Map(g).has('practice'),false);
  assert.deepEqual(K.kpPartOf(notes,[]),['문법/가정법','문법/가정법','문법/가정법']);
  assert.deepEqual(K.kpPartOf([{category:''},{category:'Grammar'}],['grammar']),['기타','grammar']);
});
test('잊으면 내일, 기억하면 점점 멀리. 두 번 이어 기억하면 자꾸 잊는 요점에서 빠진다',()=>{
  const t='2026-12-30';let k=K.kpGrade(undefined,false,t);assert.deepEqual(k,{m:1,s:0,d:'2026-12-31',t});assert.equal(K.kpWeak({kp:k}),true);
  k=K.kpGrade(k,true,t);assert.equal(k.d,'2027-01-02');assert.equal(K.kpWeak({kp:k}),true);k=K.kpGrade(k,true,t);assert.equal(K.kpWeak({kp:k}),false);assert.equal(k.m,1);
  const content='■ 한 줄 핵심\nx',notes=[{id:'new',content},{id:'weak',content,kp:{m:3,s:0,d:t,t}},{id:'later',content,kp:{m:0,s:1,d:'2027-02-01',t}},{id:'old',content:'옛 요점'}];
  assert.deepEqual(K.kpQueue(notes,t).map(n=>n.id),['weak','new']);
  assert.deepEqual(K.kpQueue([notes[2]],t).map(n=>n.id),['later']);
});
