import test from 'node:test';
import assert from 'node:assert/strict';
import {FILES,read,fix,size,radius,SIZES} from './design-rule.mjs';
test('글씨 크기와 모서리가 정해진 단계 안에 있다 (어긋나면 node test/design-rule.mjs --fix)',()=>{
 for(const f of FILES){const a=read(f).split('\n'),b=fix(f,read(f)).split('\n');
  const bad=a.map((l,i)=>l===b[i]?0:i+1).filter(Boolean);
  assert.deepEqual(bad,[],f+' 의 이 줄이 규칙에서 벗어났어요');}
});
test('단계는 다시 맞춰도 그대로다',()=>{for(const n of SIZES)assert.equal(size(n),n);assert.equal(radius(radius(14)),6);});
test('규칙 파일이 맨 뒤에 놓여 있다',()=>{const h=read('index.html');assert.ok(h.indexOf('href="noah-rule.css"')>h.indexOf('href="noah-paper.css"'));});
