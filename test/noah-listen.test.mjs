// 노아와 이어 듣기: 서버가 소리 묶음을 주는 법(functions/api/noah.js)과 앱이 이어 붙이는 법(noah-listen.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onListen, onVoice, NOAH_CHARS, NoahShelf } from '../functions/api/noah.js';
import { AIQuotaLedger } from '../functions/api/beta.js';

const H = { 'x-scan-code': 'owner-code' }, make = db => ({ exec(q, ...a) { const p = db.prepare(q); a = a.map(x => x instanceof ArrayBuffer ? new Uint8Array(x) : x); let rows = []; if (/^\s*SELECT/i.test(q)) rows = p.all(...a); else p.run(...a); return { toArray: () => rows }; } });
function setup(over = {}) {
  const db = new DatabaseSync(':memory:'), waits = [], ledger = new AIQuotaLedger({ storage: { sql: make(db), transactionSync: f => f() } }), shelf = new NoahShelf({ storage: { sql: make(new DatabaseSync(':memory:')) } }), to = box => ({ idFromName: x => x, get: () => ({ fetch: (u, i) => box.fetch(new Request(u, i)) }) });
  return { db, env: { SCAN_CODE: 'owner-code', NOAH_VOICE: 'v', ELEVENLABS_API_KEY: 'k', AI_LEDGER: to(ledger), NOAH_SHELF: to(shelf), ...over }, ctx: { waitUntil: p => waits.push(p) }, all: () => Promise.all(waits), used: () => db.prepare("SELECT chars FROM noah_use WHERE id='owner'").get()?.chars || 0 };
}
const ask = (body, headers = H) => new Request('https://a.test/api/noah-listen', { method: 'POST', headers, body: JSON.stringify(body) });
const words = n => ({ items: Array.from({ length: n }, (_, i) => ({ text: 'word' + (10 + i), lang: 'en' })) });
const open = async r => { const u = new Uint8Array(await r.arrayBuffer()), v = new DataView(u.buffer), out = []; for (let at = 0; at < u.length;) { const n = v.getUint32(at, true); out.push(new TextDecoder().decode(u.subarray(at + 4, at + 4 + n))); at += 4 + n; } return out; };
async function eleven(fn, reply = b => new Response('mp3:' + b.text)) { const real = globalThis.fetch, sent = []; globalThis.fetch = async (u, o) => { const b = JSON.parse(o.body); sent.push(b); return reply(b); }; try { await fn(sent); } finally { globalThis.fetch = real; } }

test('이용권이 없거나 글이 잘못되면 소리를 만들지 않는다', () => eleven(async sent => {
  const s = setup();
  assert.equal((await onListen({ request: ask(words(1), {}), ...s })).status, 401);
  assert.equal((await onListen({ request: ask(words(1), { ...H, origin: 'https://b.test' }), ...s })).status, 403);
  for (const items of [[], 'x', words(401).items, [{ text: ' ', lang: 'en' }], [{ text: 'a', lang: 'jp' }], [{ text: 'a'.repeat(201), lang: 'en' }], [null]]) assert.equal((await onListen({ request: ask({ items }), ...s })).status, 400);
  assert.equal((await onListen({ request: ask(words(1)), ...s, env: { ...s.env, ELEVENLABS_API_KEY: '' } })).status, 404);
  assert.equal(sent.length, 0); assert.equal(s.used(), 0);
}));
test('한 번에 12개까지만 만들고, 만든 소리는 다시 만들지도 세지도 않는다', () => eleven(async sent => {
  const s = setup(), go = async b => { const r = await onListen({ request: ask(b), ...s }); assert.equal(r.status, 200); const x = await open(r); await s.all(); return x; };
  assert.deepEqual(await go({ ...words(15), peek: true }), Array(15).fill('')); assert.equal(sent.length, 0);
  assert.equal((await go(words(15))).filter(Boolean).length, 12); assert.equal(s.used(), 12 * 6);
  assert.deepEqual(await go(words(15)), words(15).items.map(x => 'mp3:' + x.text)); assert.equal(sent.length, 15);
  await go(words(15)); assert.equal(sent.length, 15); assert.equal(s.used(), 15 * 6);
  assert.deepEqual(await go({ items: [{ text: 'zoo', lang: 'en' }, { text: 'zoo', lang: 'en' }] }), ['mp3:zoo', 'mp3:zoo']); assert.equal(sent.length, 16);   // 같은 글은 한 번만
  const ear = await onVoice({ request: ask({ text: 'zoo', lang: 'en', keep: true }), ...s }); assert.equal(await ear.text(), 'mp3:zoo'); assert.equal(sent.length, 16);   // 낱말 듣기와 함께 쓴다
}));
test('한도가 차면 있는 소리만 주고 멈추라고 알린다', () => eleven(async sent => {
  const s = setup(); await onListen({ request: ask(words(1)), ...s }); await s.all();
  s.db.prepare("UPDATE noah_use SET chars=? WHERE id='global'").run(NOAH_CHARS.all);   // 주인에게는 한 사람 한도가 없다 (v20270101-A)
  const r = await onListen({ request: ask(words(2)), ...s }); assert.equal(r.headers.get('x-noah-stop'), 'limit'); assert.deepEqual(await open(r), ['mp3:word10', '']); assert.equal(sent.length, 1);
}));
test('ElevenLabs 가 몇 개를 못 주면 그것만 비워 둔다', () => eleven(async () => {
  const s = setup(), r = await onListen({ request: ask(words(3)), ...s }); assert.deepEqual(await open(r), ['mp3:word10', '', 'mp3:word12']);
}, b => b.text === 'word11' ? new Response('', { status: 429 }) : new Response('mp3:' + b.text)));

const src = readFileSync(new URL('../noah-listen.js', import.meta.url), 'utf8'), box = vm.createContext({ Blob, Uint8Array, DataView, String, Math, Map });
vm.runInContext(src.slice(0, src.indexOf('/* ── 소리 받기')) + ';Object.assign(globalThis,{listenJoin,listenFrames,listenText,listenQuiet,listenSteps,LISTEN_FRAME});', box);
const frame = (pad, fill) => { const f = new Uint8Array(208 + pad).fill(fill); f.set([255, 251, 0x50 | pad << 1, 0xc4]); return f; };
test('mp3 에서 머리표를 빼고 프레임만 꺼낸다', () => {
  const info = frame(0, 0); info.set(new TextEncoder().encode('Info'), 21);
  const id3 = new Uint8Array(20); id3.set([73, 68, 51, 4, 0, 0, 0, 0, 0, 10]);
  const all = new Uint8Array([...id3, ...info, ...frame(1, 7), ...frame(0, 8), 255, 251]), f = box.listenFrames(all);
  assert.deepEqual([...f].map(x => [x.length, x[100]]), [[209, 7], [208, 8]]);
});
test('이어 붙인 소리의 때가 프레임 수와 맞고, 소리가 없는 낱말은 건너뛴다', async () => {
  const card = w => ({ word: { text: w, lang: 'en' }, mean: { text: w + '뜻', lang: 'ko' }, ex: null, ko: null }), sounds = new Map([['en|a', [frame(1, 1), frame(1, 1)]], ['ko|a뜻', [frame(1, 2)]], ['en|c', [frame(1, 3)]], ['ko|c뜻', [frame(1, 4)]]]);
  const j = box.listenJoin([card('a'), card('b'), card('c')], true, sounds), bytes = new Uint8Array(await j.blob.arrayBuffer()), f = box.listenFrames(bytes);
  assert.ok(Math.abs(f.length * box.LISTEN_FRAME - j.total) < 1e-9); assert.equal(j.starts[1], undefined); assert.ok(j.starts[2] > j.starts[0]);
  assert.equal(f[Math.round(j.starts[0] / box.LISTEN_FRAME)][100], 1); assert.equal(f[Math.round(j.starts[2] / box.LISTEN_FRAME)][100], 3);
  assert.ok(Math.abs(bytes.length / 8000 - j.total) < .03);   // 바이트로 어림한 길이도 맞아야 폰이 제자리로 넘긴다
});
test('읽을 글에서 기호를 풀어 준다', () => { assert.equal(box.listenText('~을 맡은; 담당하는'), '무엇을 맡은, 담당하는'); assert.equal(box.listenText('She **approved** it.'), 'She approved it.'); });
