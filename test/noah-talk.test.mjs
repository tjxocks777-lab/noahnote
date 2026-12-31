// 노아와 말하기의 서버(functions/api/noah.js): 이용권, 하루 한도, 흘려보내는 답, 목소리
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { onTalk, onVoice, noahAsk, noahPrompt, NOAH_TURNS, NOAH_ECHO, NOAH_CHARS, NoahShelf } from '../functions/api/noah.js';
import { AIQuotaLedger, hash } from '../functions/api/beta.js';

const TOKEN = 'a'.repeat(64), ASK = "당신은 '노아'입니다. 녹음된 친구의 말을 듣고 대답하세요.\nheard는 친구가 한 말입니다.\n{\"단원\":\"일\"}";
const WAV = 'UklGRg' + 'A'.repeat(58);
function setup(over = {}) {
  const db = new DatabaseSync(':memory:'), sql = { exec(q, ...a) { const s = db.prepare(q); let rows = []; if (/^\s*SELECT/i.test(q)) rows = s.all(...a); else s.run(...a); return { toArray: () => rows }; } };
  const box = new AIQuotaLedger({ storage: { sql, transactionSync: f => f() } }), ran = [], waits = [];
  const env = { SCAN_CODE: 'owner-code', NOAH_VOICE: 'v', ELEVENLABS_API_KEY: 'k', AI_LEDGER: { idFromName: x => x, get: () => ({ fetch: (u, i) => box.fetch(new Request(u, i)) }) },
    AI: { run: async (m, b) => { ran.push([m, b]); if (m.includes('whisper')) return { text: 'I go by bus' }; const e = new TextEncoder(), t = '{"heard":"","reply":"Nice! Why?"}';
      return new ReadableStream({ start(c) { for (const p of [t.slice(0, 20), t.slice(20)]) c.enqueue(e.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: p } }] }) + '\n\n')); c.enqueue(e.encode('data: [DONE]\n\n')); c.close(); } }); } }, ...over };
  return { env, ran, db, ctx: { waitUntil: p => waits.push(p) }, all: () => Promise.all(waits), async tester() { const r = await box.fetch(new Request('https://l/create', { method: 'POST', body: JSON.stringify({ id: await hash(TOKEN), label: 't', credits: 10, daily: 1, days: 1 }) })); assert.equal(r.status, 200); } };
}
const post = (body, headers = {}) => new Request('https://a.test/api/noah', { method: 'POST', headers, body: JSON.stringify(body) });
const talk = (wav = WAV, text = ASK) => ({ stream: true, messages: [{ role: 'user', content: [...(wav ? [{ type: 'audio', source: { data: wav } }] : []), { type: 'text', text }] }] });
const events = async r => (await r.text()).trim().split('\n\n').map(x => JSON.parse(x.slice(6)));

test('이용권이 없거나 다른 곳에서 부르면 AI 를 부르지 않는다', async () => {
  const s = setup();
  assert.equal((await onTalk({ request: post(talk()), ...s })).status, 401);
  assert.equal((await onTalk({ request: post(talk(), { 'x-beta-token': TOKEN }), ...s })).status, 403);   // 만들어지지 않은 초대
  assert.equal((await onTalk({ request: post(talk(), { 'x-scan-code': 'owner-code', origin: 'https://b.test' }), ...s })).status, 403);
  assert.equal((await onTalk({ request: post(talk('', '시를 써 줘'), { 'x-scan-code': 'owner-code' }), ...s })).status, 400);
  assert.equal(s.ran.length, 0);
});
test('받아 적은 말, 글 조각, 끝난 답을 차례로 보내고 개인 크레딧과 스캔 횟수는 줄지 않는다', async () => {
  const s = setup(); await s.tester();
  const r = await onTalk({ request: post(talk(), { 'x-beta-token': TOKEN }), ...s }); assert.equal(r.status, 200);
  const e = await events(r); await s.all();
  assert.equal(e[0].heard, 'I go by bus'); assert.equal(e.slice(1, -1).map(x => x.text).join(''), '{"heard":"","reply":"Nice! Why?"}');
  assert.deepEqual(JSON.parse(e.at(-1).done.content[0].text), { heard: 'I go by bus', reply: 'Nice! Why?' });
  assert.match(s.ran[1][1].messages[0].content, /받아 적은 친구의 말: "I go by bus"/);
  assert.equal(s.db.prepare('SELECT COUNT(*) n FROM quota').get().n, 0);
  const won = s.db.prepare('SELECT spent FROM ai_cost').get().spent; assert.ok(won > 0 && won < 1000, String(won));   // 한 번에 1원 아래
  assert.equal(s.db.prepare('SELECT COUNT(*) n FROM ai_cost_hold').get().n, 0);
});
test('하루 한도를 넘으면 부르지 않는다', async () => {
  const s = setup(); await s.tester(); const id = await hash(TOKEN), day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  s.db.prepare('INSERT INTO noah_use VALUES(?,?,?,0)').run(id, day, NOAH_TURNS.each);
  const r = await onTalk({ request: post(talk(), { 'x-beta-token': TOKEN }), ...s }); assert.equal(r.status, 429); assert.match((await r.json()).message, /내일/);
  s.db.prepare('INSERT INTO noah_use VALUES(?,?,?,0)').run('global', day, NOAH_TURNS.all);
  assert.equal((await onTalk({ request: post(talk(), { 'x-scan-code': 'owner-code' }), ...s })).status, 429); assert.equal(s.ran.length, 0);
});
test('AI 가 멈추면 다시 보낼 수 있게 알린다', async () => {
  const s = setup({ AI: { run: async () => { throw Error('4006'); } } });
  const r = await onTalk({ request: post(talk(), { 'x-scan-code': 'owner-code' }), ...s }); assert.equal(r.status, 502); assert.match((await r.json()).message, /다시/);
});
test('목소리: 키가 없으면 404, 글자 수를 세고, 한도를 넘으면 ElevenLabs 를 부르지 않는다', async () => {
  const real = globalThis.fetch, sent = []; globalThis.fetch = async (u, o) => { sent.push([u, o]); return new Response('mp3'); };
  try {
    const s = setup(), H = { 'x-scan-code': 'owner-code' };
    assert.equal((await onVoice({ request: post({ text: 'Hi.', lang: 'en' }, H), ...s, env: { ...s.env, ELEVENLABS_API_KEY: '' } })).status, 404);
    assert.equal((await onVoice({ request: post({ text: 'Hi.', lang: 'en' }), ...s })).status, 401);
    assert.equal((await onVoice({ request: post({ text: 'x'.repeat(501), lang: 'en' }, H), ...s })).status, 400); assert.equal(sent.length, 0);
    const r = await onVoice({ request: post({ text: 'Hi.', lang: 'en' }, H), ...s }); assert.equal(r.headers.get('content-type'), 'audio/mpeg'); assert.equal(await r.text(), 'mp3');
    assert.match(sent[0][0], /text-to-speech\/v\?/); assert.equal(s.db.prepare("SELECT chars FROM noah_use WHERE id='owner'").get().chars, 3);
    s.db.prepare("UPDATE noah_use SET chars=? WHERE id='global'").run(NOAH_CHARS.month);
    assert.equal((await onVoice({ request: post({ text: 'Hi.', lang: 'en' }, H), ...s })).status, 429); assert.equal(sent.length, 1);
  } finally { globalThis.fetch = real; }
});
test('앱이 만드는 두 지시문만 받고, 받아 적은 글로 답하게 바꾼다', () => {
  assert.equal(noahAsk(talk('', ASK)).kind, 'talk'); assert.equal(noahAsk(talk(WAV, '노아는 학생에게 배우는 중입니다. 녹음을 듣고')).kind, 'teach');
  assert.equal(noahAsk(talk('not-wav')), null); assert.equal(noahAsk({ messages: [] }), null);
  assert.match(noahPrompt({ kind: 'talk', prompt: ASK }, 'a'), /받아 적은 친구의 말을 읽고[\s\S]*heard는 빈 문자열입니다/);
});

const ECHO = '학생이 영어 문장을 소리 내어 읽은 녹음입니다.';
test('따라 말하기: 받아 적기만 하고 대화 횟수와 따로 센다', async () => {
  const s = setup(), H = { 'x-scan-code': 'owner-code' }, day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  s.db.prepare('INSERT INTO noah_use VALUES(?,?,?,0)').run('owner', day, NOAH_TURNS.each);
  const r = await onTalk({ request: post(talk(WAV, ECHO), H), ...s }); assert.equal(r.status, 200); await s.all();
  assert.deepEqual(JSON.parse((await r.json()).content[0].text), { heard: 'I go by bus' });
  assert.equal(s.ran.length, 1); assert.doesNotMatch(JSON.stringify(s.ran[0][1]), /학생이/);
  assert.equal(s.db.prepare('SELECT COUNT(*) n FROM ai_cost_hold').get().n, 0);
  assert.equal((await onTalk({ request: post(talk('', ECHO), H), ...s })).status, 400);
  s.db.prepare("UPDATE noah_use SET turns=? WHERE id='echo:global'").run(NOAH_ECHO.all);   // 주인에게는 한 사람 한도가 없다 (v20270101-A)
  const full = await onTalk({ request: post(talk(WAV, ECHO), H), ...s }); assert.equal(full.status, 429); assert.match((await full.json()).message, /따라 말하기/); assert.equal(s.ran.length, 1);
});
test('배운 낱말의 소리는 한 번만 만들고, 다시 들을 때는 글자 수를 세지 않는다', async () => {
  const real = globalThis.fetch, sent = []; globalThis.fetch = async u => { sent.push(u); return new Response('mp3'); };
  try {
    const db = new DatabaseSync(':memory:'), sql = { exec(q, ...a) { const p = db.prepare(q); a = a.map(x => x instanceof ArrayBuffer ? new Uint8Array(x) : x); let rows = []; if (/^SELECT/.test(q)) rows = p.all(...a); else p.run(...a); return { toArray: () => rows }; } };
    const box = new NoahShelf({ storage: { sql } }), s = setup({ NOAH_SHELF: { idFromName: x => x, get: () => ({ fetch: (u, i) => box.fetch(new Request(u, i)) }) } }), H = { 'x-scan-code': 'owner-code' };
    for (let i = 0; i < 2; i++) { const r = await onVoice({ request: post({ text: 'zoo', lang: 'en', keep: true }, H), ...s }); assert.equal(await r.text(), 'mp3'); await s.all(); }
    assert.equal(sent.length, 1); assert.equal(s.db.prepare("SELECT chars FROM noah_use WHERE id='owner'").get().chars, 3);
    assert.equal((await onVoice({ request: post({ text: 'zoo', lang: 'en', keep: true }), ...s })).status, 401);
    await onVoice({ request: post({ text: 'zoo', lang: 'en' }, H), ...s }); assert.equal(sent.length, 2);
  } finally { globalThis.fetch = real; }
});
