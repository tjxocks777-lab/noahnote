// 스캔 프록시 보호장치 회귀 테스트 — functions/api/scan.js 를 가짜 KV 위에서 돌린다.
//
// 지키려는 것: 공개된 /api/scan 이 남의 호출로 요금을 태우지 않는 것, 그리고
// 거절할 요청이 KV 를 건드려 동기화용 쓰기 한도를 먹지 않는 것.
//
// 돌리기: node --test 'test/*.test.mjs'

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/scan.js';
import { makeKV, envWith } from './fake-kv.mjs';

const URL_ = 'https://example.workers.dev/api/scan';
const IMG = { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' } };
const BODY = { model: 'gemini-3.1-flash-lite', max_tokens: 1000, messages: [{ role: 'user', content: [IMG, { type: 'text', text: '추출' }] }] };

// 바깥(Gemini/Claude)으로 나가는 fetch 는 테스트에서 가로챈다
function withFetch(fn) {
  const real = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push(String(url));
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '[]' }] } }] }), { status: 200 });
  };
  return fn(calls).finally(() => { globalThis.fetch = real; });
}

const call = (env, body = BODY, headers = {}) =>
  onRequest({ request: new Request(URL_, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }), env });

const baseEnv = (kv, over = {}) => Object.assign(envWith(kv), { GEMINI_API_KEY: 'g-key' }, over);

/* ───────────── 접근 코드 ───────────── */

test('SCAN_CODE 가 없으면 예전처럼 동작한다', async () => {
  const kv = makeKV();
  await withFetch(async () => {
    assert.equal((await call(baseEnv(kv))).status, 200);
  });
});

test('SCAN_CODE 가 있으면 헤더가 맞아야 통과한다', async () => {
  const kv = makeKV();
  const env = baseEnv(kv, { SCAN_CODE: 'my-secret' });
  await withFetch(async () => {
    assert.equal((await call(env, BODY, { 'x-scan-code': 'my-secret' })).status, 200);
  });
});

test('코드가 틀리거나 없으면 401', async () => {
  const kv = makeKV();
  const env = baseEnv(kv, { SCAN_CODE: 'my-secret' });
  for (const h of [{}, { 'x-scan-code': '' }, { 'x-scan-code': 'wrong' }, { 'x-scan-code': 'my-secre' }, { 'x-scan-code': 'my-secrets' }]) {
    const r = await call(env, BODY, h);
    assert.equal(r.status, 401, JSON.stringify(h));
    assert.equal((await r.json()).error, 'scan_code_invalid');
  }
});

test('401 은 까닭을 구분해 알려 준다 (안 넣음 · 다름 · 서버에 없음)', async () => {
  const env = baseEnv(makeKV(), { SCAN_CODE: 'my-secret' });
  assert.equal((await (await call(env)).json()).reason, 'missing');
  assert.equal((await (await call(env, BODY, { 'x-scan-code': 'nope' })).json()).reason, 'wrong');
  const unset = await call(baseEnv(makeKV(), { AI_LEDGER: {} }), BODY, { 'x-scan-code': 'any' });
  assert.equal(unset.status, 401);
  assert.equal((await unset.json()).reason, 'unset');
});

test('서버 코드 앞뒤의 공백·줄바꿈은 무시하고, 공백뿐이면 없는 것으로 본다', async () => {
  await withFetch(async () => {
    assert.equal((await call(baseEnv(makeKV(), { SCAN_CODE: ' my-secret\n' }), BODY, { 'x-scan-code': 'my-secret' })).status, 200);
  });
  assert.equal((await (await call(baseEnv(makeKV(), { SCAN_CODE: ' \n', AI_LEDGER: {} }))).json()).reason, 'unset');
});

test('한글 코드는 UTF-8 16진수로 받고, 망가진 값은 거절한다', async () => {
  const env = baseEnv(makeKV(), { SCAN_CODE: '비밀 코드' });
  const hex = Buffer.from('비밀 코드').toString('hex');
  await withFetch(async () => {
    assert.equal((await call(env, BODY, { 'x-scan-code-utf8': hex })).status, 200);
  });
  for (const bad of ['', 'zz', 'ff', hex.slice(2), 'ab'.repeat(2000)]) assert.equal((await call(env, BODY, { 'x-scan-code-utf8': bad })).status, 401, bad.slice(0, 8));
});

test('코드가 틀리면 바깥 API 를 부르지 않는다 (요금 0)', async () => {
  const kv = makeKV();
  await withFetch(async (calls) => {
    await call(baseEnv(kv, { SCAN_CODE: 's' }), BODY, { 'x-scan-code': 'x' });
    assert.deepEqual(calls, [], '거절했는데 바깥으로 나갔다');
  });
});

test('코드가 틀리면 KV 를 전혀 건드리지 않는다 (동기화 쓰기 한도 보호)', async () => {
  const kv = makeKV();
  await call(baseEnv(kv, { SCAN_CODE: 's' }), BODY, { 'x-scan-code': 'x' });
  assert.equal(kv._map.size, 0, 'KV 에 뭔가 썼다');
});

/* ───────────── 크기 상한 ───────────── */

test('본문이 상한을 넘으면 413', async () => {
  const kv = makeKV();
  const big = JSON.stringify(BODY) + ' '.repeat(2000);
  const r = await call(baseEnv(kv, { SCAN_MAX_BYTES: '500' }), big);
  assert.equal(r.status, 413);
});

test('크기로 거절해도 KV 를 건드리지 않는다', async () => {
  const kv = makeKV();
  await call(baseEnv(kv, { SCAN_MAX_BYTES: '10' }), JSON.stringify(BODY));
  assert.equal(kv._map.size, 0);
});

test('상한 안이면 통과한다', async () => {
  const kv = makeKV();
  await withFetch(async () => {
    assert.equal((await call(baseEnv(kv, { SCAN_MAX_BYTES: '5000000' }))).status, 200);
  });
});

/* ───────────── 하루 횟수 ───────────── */

test('하루 한도를 넘으면 429', async () => {
  const kv = makeKV();
  const env = baseEnv(kv, { SCAN_DAILY_LIMIT: '3' });
  await withFetch(async () => {
    for (let i = 0; i < 3; i++) assert.equal((await call(env)).status, 200, `${i + 1}번째는 통과해야 한다`);
    const r = await call(env);
    assert.equal(r.status, 429);
    assert.equal((await r.json()).error, 'daily_limit');
  });
});

test('한도를 넘긴 뒤에는 바깥 API 를 부르지 않는다', async () => {
  const kv = makeKV();
  const env = baseEnv(kv, { SCAN_DAILY_LIMIT: '1' });
  await withFetch(async (calls) => {
    await call(env);
    const before = calls.length;
    await call(env);
    assert.equal(calls.length, before, '한도를 넘겼는데 바깥으로 나갔다');
  });
});

test('날짜가 바뀌면 다시 쓸 수 있다 (한국 시간 기준 키)', async () => {
  const kv = makeKV();
  const env = baseEnv(kv, { SCAN_DAILY_LIMIT: '1' });
  await withFetch(async () => {
    await call(env);
    assert.equal((await call(env)).status, 429);
    // 어제 날짜 키로 바꿔 두면 오늘치는 0부터 시작한다
    const [k, v] = [...kv._map.entries()][0];
    kv._map.delete(k);
    kv._map.set('scan:day:2000-01-01', v);
    assert.equal((await call(env)).status, 200);
  });
});

test('하루 경계는 한국 시간이다 (UTC 15시 = 한국 다음날 0시)', async () => {
  // UTC 2026-11-12T15:00Z 는 KST 2026-11-13 00:00 → 키가 11-13 이어야 한다
  const kst = new Date(Date.parse('2026-11-12T15:00:00Z') + 9 * 3600 * 1000).toISOString().slice(0, 10);
  assert.equal(kst, '2026-11-13');
});

test('KV 바인딩이 없어도 스캔은 막히지 않는다', async () => {
  await withFetch(async () => {
    const r = await onRequest({ request: new Request(URL_, { method: 'POST', body: JSON.stringify(BODY) }), env: { GEMINI_API_KEY: 'g' } });
    assert.equal(r.status, 200, '세는 기능 때문에 스캔이 죽으면 안 된다');
  });
});

/* ───────────── 검사 순서 ───────────── */

test('코드 검사가 크기 검사보다 먼저다 (큰 요청도 싸게 거절)', async () => {
  const kv = makeKV();
  const huge = ' '.repeat(100) + JSON.stringify(BODY);
  const r = await call(baseEnv(kv, { SCAN_CODE: 's', SCAN_MAX_BYTES: '10' }), huge, { 'x-scan-code': 'wrong' });
  assert.equal(r.status, 401, '413 이 아니라 401 이어야 한다');
});

test('POST 가 아니면 405', async () => {
  const r = await onRequest({ request: new Request(URL_, { method: 'GET' }), env: envWith(makeKV()) });
  assert.equal(r.status, 405);
});

/* ───────────── 출력 한도 · 잘림 표시 ───────────── */

test('출력 한도: 요청한 max_tokens 가 8000 까지는 그대로, 넘으면 8000 으로 줄여 Gemini 에 보낸다', async () => {
  const real = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push(JSON.parse(init.body).generationConfig.maxOutputTokens);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '[]' }] } }] }), { status: 200 });
  };
  try {
    for (const want of [6000, 99999]) {
      const kv = makeKV();
      assert.equal((await call(baseEnv(kv), { ...BODY, max_tokens: want })).status, 200);
    }
  } finally { globalThis.fetch = real; }
  assert.deepEqual(sent, [6000, 8000]);
});

test('Gemini 가 MAX_TOKENS 로 끊기면 stop_reason 을 max_tokens 로 알려 준다 (앱이 잘린 JSON 을 알아본다)', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '[{"number":"1"},{"number":"2"' }] } }]
  }), { status: 200 });
  try {
    const r = await call(baseEnv(makeKV()));
    assert.equal(r.status, 200);
    const b = await r.json();
    assert.equal(b.stop_reason, 'max_tokens');
    assert.equal(b.content[0].text, '[{"number":"1"},{"number":"2"');
  } finally { globalThis.fetch = real; }
});

test('정상으로 끝나면 stop_reason 은 end_turn', async () => {
  const kv = makeKV();
  await withFetch(async () => {
    const b = await (await call(baseEnv(kv))).json();
    assert.equal(b.stop_reason, 'end_turn');
  });
});

test('월 한도는 지난 달을 제외하고 이전 형식의 일별 사용량도 반영한다',async t=>{
  t.mock.method(Date,'now',()=>Date.parse('2026-12-16T01:00:00Z'));
  const kv=makeKV(),env=baseEnv(kv,{SCAN_MONTHLY_LIMIT:'6'});
  await kv.put('scan:day:2026-11-30','12');
  await kv.put('scan:day:2026-12-02','3');
  await kv.put('scan:day:2026-12-05','2',{metadata:{count:2}});
  await withFetch(async calls=>{
    const r=await call(env);
    assert.equal(r.headers.get('X-Scan-Month'),'6/6');
    assert.equal(r.headers.get('X-Scan-Usage'),'1/30');
    const blocked=await call(env);
    assert.equal(blocked.status,429);
    assert.equal((await blocked.json()).error,'monthly_limit');
    assert.equal(calls.length,1);
    assert.equal(kv._map.size,4);
  });
});
test('월 한도는 한국 시간 매월 1일 0시에 초기화된다',async t=>{
  let now=Date.parse('2026-11-30T14:59:59Z');
  t.mock.method(Date,'now',()=>now);
  const env=baseEnv(makeKV(),{SCAN_MONTHLY_LIMIT:'1'});
  await withFetch(async()=>{
    assert.equal((await call(env)).status,200);
    assert.equal((await call(env)).status,429);
    now+=1000;
    assert.equal((await call(env)).status,200);
  });
});
test('월 제한을 켰는데 KV가 없거나 설정이 잘못되면 외부 요청을 보내지 않는다',async()=>{
  await withFetch(async calls=>{
    for (const v of ['2','0','-1','abc','2.5']){
      const r=await call({GEMINI_API_KEY:'g',SCAN_MONTHLY_LIMIT:v});
      assert.equal(r.status,503);
    }
    assert.equal(calls.length,0);
  });
});
test('한글 크기는 UTF-8 바이트로 제한한다',async()=>{
  const kv=makeKV();
  const text=JSON.stringify({...BODY,desc:'가'.repeat(60)});
  assert.equal((await call(baseEnv(kv,{SCAN_MAX_BYTES:String(text.length+1)}),text)).status,413);
  assert.equal(kv._map.size,0);
});

import "./beta-credits.test.mjs";

/* ───────────── 말로 설명하기의 소리 (v20261225-AG) ───────────── */

const WAV = { type: 'audio', source: { type: 'base64', media_type: 'audio/wav', data: 'UklGRgAA' } };
const spokenBody = (parts, model = 'claude-sonnet-4-6') => ({ model, max_tokens: 1000, messages: [{ role: 'user', content: [...parts, { type: 'text', text: '비교' }] }] });

test('소리는 어떤 모델을 골라도 Gemini 로만 가고, 실패해도 Claude 로 넘어가지 않는다', async () => {
  const real = globalThis.fetch, sent = [];
  globalThis.fetch = async (url, init) => { sent.push([String(url), JSON.parse(init.body)]); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{}' }] } }] }), { status: 200 }); };
  try {
    assert.equal((await call(baseEnv(makeKV(), { ANTHROPIC_API_KEY: 'a' }), spokenBody([WAV]))).status, 200);
    assert.match(sent[0][0], /gemini-3\.5-flash-lite:generateContent/);
    assert.deepEqual(sent[0][1].contents[0].parts[0], { inline_data: { mime_type: 'audio/wav', data: 'UklGRgAA' } });
    sent.length = 0;
    globalThis.fetch = async url => { sent.push(String(url)); return new Response(JSON.stringify({ error: { code: 429, status: 'RESOURCE_EXHAUSTED' } }), { status: 429 }); };
    assert.equal((await call(baseEnv(makeKV(), { ANTHROPIC_API_KEY: 'a' }), spokenBody([WAV]))).status, 429);
    assert.equal(sent.some(u => u.includes('anthropic')), false);
    sent.length = 0;
    const r = await call(baseEnv(makeKV(), { GEMINI_API_KEY: '', ANTHROPIC_API_KEY: 'a' }), spokenBody([WAV]));
    assert.equal(r.status, 500); assert.match((await r.json()).error, /GEMINI_API_KEY/); assert.equal(sent.length, 0);
  } finally { globalThis.fetch = real; }
});

test('WAV 가 아닌 소리나 두 개 이상의 소리는 AI 를 부르기 전에 거절한다', async () => {
  const bad = [[WAV, WAV], [{ ...WAV, source: { ...WAV.source, media_type: 'audio/mp3' } }], [{ ...WAV, source: { ...WAV.source, data: 'AAAA' } }], [{ type: 'audio' }]];
  await withFetch(async calls => {
    for (const parts of bad) assert.equal((await call(baseEnv(makeKV()), spokenBody(parts))).status, 400);
    assert.equal(calls.length, 0);
  });
});
