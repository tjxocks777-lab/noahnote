// 두 번 이상 틀린 것을 다음 계획으로 (v20261231-A)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../noah-planner-core.js');
const today = '2026-12-29', day = '2026-12-30';
const q = (id, x = {}) => ({ id, type: 'memo', part: 'A', question: 'q', answer: 'a', wrongCount: 2, correctCount: 0, nextReviewDate: day, ...x });
const go = (items, x = {}) => C.weak(items, { today, day, last: (y) => y.studyDay || '', ...x }).map((y) => y.id);

test('두 번 이상 틀린 것만 고른다', () => {
  assert.deepEqual(go([q('a'), q('b', { wrongCount: 1 }), q('c', { wrongCount: 1, studyMisses: 2 })]), ['a', 'c']);
});
test('두 날을 맞혔거나 다 익힌 것은 빠진다', () => {
  assert.deepEqual(go([q('a', { correctCount: 1 }), q('b', { correctCount: 2 }), q('c', { mastered: true })]), ['a']);
});
test('한 번 맞힌 것은 복습 날이 와야 다시 나온다', () => {
  const x = q('a', { correctCount: 1, nextReviewDate: '2027-01-02' });
  assert.deepEqual(go([x]), []); assert.deepEqual(go([x], { day: '2027-01-02' }), ['a']);
});
test('오늘 이미 본 것은 오늘 계획에는 안 나오고 내일 계획에는 나온다', () => {
  const x = q('a', { studyDay: today });
  assert.deepEqual(go([{ ...x, nextReviewDate: today }], { day: today }), []); assert.deepEqual(go([x]), ['a']);
});
test('뺀 단원과 다른 날에 이미 넣은 것은 권하지 않는다', () => {
  assert.deepEqual(go([q('a'), q('b', { part: 'B' }), q(3)], { off: new Set(['B']), skip: new Set(['3']) }), ['a']);
});
test('급한 것부터 나오고, 같으면 많이 틀린 것부터 나온다', () => {
  assert.deepEqual(go([q('a'), q('b', { wrongCount: 3 }), q('c', { s: 9 })], { score: (y) => y.s || 0 }), ['c', 'b', 'a']);
});
