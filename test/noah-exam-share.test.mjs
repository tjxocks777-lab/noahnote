// 시험까지 나눈 하루 몫과 못 한 날 다시 나누기 (v20261228-V)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../noah-planner-core.js');
const week = [0, 1, 2, 3, 4, 5, 6];
const bank = (memo, quiz, seen = 0, today = 0) => [
  ...Array.from({ length: memo }, (_, i) => ({ id: 'm' + i, type: 'memo', part: i % 2 ? 'A' : 'B', question: 'q', answer: 'a', seen: i < seen, now: i < today })),
  ...Array.from({ length: quiz }, (_, i) => ({ id: 'z' + i, type: 'quiz', part: 'C', question: 'q', answer: 'a' })),
];
const go = (items, x = {}) => C.shares(items, { today: '2026-12-28', exam: '2027-01-24', week, isNew: (q) => !q.seen, startedToday: (q) => q.now, ...x });

test('남은 것을 시험 전날까지 똑같이 나눈다', () => {
  const r = go(bank(340, 270));
  assert.equal(r.memo.n, 13); assert.equal(r.quiz.n, 10); assert.equal(r.memo.days.length, 27);
  assert.equal(r.memo.days.reduce((n, d) => n + d.n, 0), 340);
});
test('이미 잡았거나 공부한 만큼은 다시 권하지 않는다', () => {
  assert.equal(go(bank(340, 0), { planned: { memo: 13, quiz: 0 } }).memo.n, 0);
  const r = go(bank(340, 0, 13, 13));
  assert.equal(r.memo.quota, 13); assert.equal(r.memo.n, 0);
});
test('시험 날과 지난 시험, 공부하지 않는 요일에는 몫이 없다', () => {
  assert.equal(go(bank(50, 0), { exam: '2026-12-28' }).memo.n, 0);
  assert.equal(go(bank(50, 0), { exam: '2026-12-01' }).memo.n, 0);
  assert.equal(go(bank(50, 0), { week: [2] }).memo.n, 0);
});
test('너무 잘게 나누지 않고, 남은 것보다 많이 권하지도 않는다', () => {
  assert.equal(go(bank(30, 0)).memo.n, 5); assert.equal(go(bank(3, 0)).memo.n, 3);
});
test('뺀 단원은 세지 않는다', () => assert.equal(go(bank(100, 0), { off: new Set(['A']) }).memo.remain, 50));
test('내일 몫은 오늘 하기로 한 것을 뺀 나머지에서 나눈다', () => {
  const r = go(bank(40, 0), { day: '2026-12-29', exam: '2027-01-02', held: { memo: 20, quiz: 0 } });
  assert.equal(r.memo.n, 5);
});
test('못 하고 지나간 수만 세고, 자료를 더 넣어도 늘지 않는다', () => {
  const base = { day: '2026-12-28', per: { memo: 13, quiz: 0 }, put: { memo: 13, quiz: 0 }, seen: { memo: 0, quiz: 0 } };
  const at = (items) => C.missed(base, go(items, { today: '2026-12-31', day: '2026-12-31' }), '2026-12-31', week).memo;
  assert.equal(at(bank(340, 0)), 39); assert.equal(at(bank(540, 0)), 39); assert.equal(at(bank(340, 0, 13)), 26); assert.equal(at(bank(340, 0, 60)), 0);
  assert.equal(C.missed(base, go(bank(340, 0)), '2026-12-28', week).memo, 0);
  assert.equal(C.missed({}, go(bank(340, 0)), '2026-12-31', week).memo, 0);
});
test('걸리는 시간은 20분보다 짧지 않고 10분 단위다', () => {
  assert.equal(C.minutes(5, 45), 20); assert.equal(C.minutes(40, 45), 30);
  assert.equal(C.pace([], 'memo'), 45);
});
test('요점도 시험 전날까지 나누고, 번호가 같은 단어와 섞이지 않는다', () => {
  const note = (i, x) => ({ id: 'm' + i, type: 'note', part: 'A', question: 't', answer: 'c', ...x }), notes = Array.from({ length: 54 }, (_, i) => note(i));
  const r = go([...bank(340, 0), ...notes]);
  assert.equal(r.note.n, 2); assert.equal(r.memo.n, 13); assert.equal(r.note.remain, 54);
  assert.equal(go([note(1), note(2), note(3)]).note.n, 2);
  assert.equal(go(notes.map((n, i) => ({ ...n, seen: i < 2, now: i < 2 }))).note.n, 0);
  assert.equal(C.minutes(2, C.pace([], 'note')), 20);
});
test('요점 몫이 없던 예전 기록과 견주어도 못 한 요점으로 세지 않는다', () => {
  const base = { day: '2026-12-28', per: { memo: 13, quiz: 0 }, put: { memo: 13, quiz: 0 }, seen: { memo: 0, quiz: 0 } };
  const now = go([{ id: 'n', type: 'note', part: 'A', question: 't', answer: 'c' }], { today: '2026-12-31', day: '2026-12-31' });
  assert.equal(C.missed(base, now, '2026-12-31', week).note, 0);
});
