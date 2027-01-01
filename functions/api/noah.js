// 노아와 대화하기, 노아에게 가르쳐 주기 (v20261230-P)
//   /api/noah        말을 받아 적고(위스퍼) 노아의 답을 만들어(젬마) 글이 나오는 대로 흘려보낸다. Cloudflare AI 를 쓴다.
//   /api/noah-voice  노아의 말을 ElevenLabs 목소리로 바꾼다. 키나 한도가 없으면 앱이 기기의 목소리로 읽는다.
//   /api/noah-listen 이어 듣기(v20261231-F): 읽을 글 여럿을 받아 만들어 둔 소리를 한 번에 내주고, 없는 것은 조금씩 만든다.
//   따라 말하기(v20261230-Q)도 /api/noah 가 받아 적기만 해서 돌려준다. 배운 낱말과 예문(keep)의 소리는 한 번만 만들어 NoahShelf(Durable Object)에 두고 다시 쓴다.
// 이용권이 있어야 쓰고, 하루 한도는 장부(AI_LEDGER)의 noah 표에 따로 센다. 사진 인식 횟수와 개인 크레딧은 줄지 않는다. KV 는 쓰지 않는다.
import { hash, ledger, holdCost, settleCost } from './beta.js';
import { owns } from './scan.js';
import { milliWon, WON_PER_DOLLAR } from '../_lib/ai-cost.js';
import { readSyncBody } from './sync.js';

export const NOAH_TURNS = { each: 60, all: 600 };                       // 하루에 답하는 횟수: 한 사람, 모두. 모두 600번이면 Cloudflare AI 하루 무료 몫의 3분의 2쯤
export const NOAH_ECHO = { each: 100, all: 700 };                       // 하루에 따라 말하는 문장: 따로 센다. 받아쓰기만 해서 한 번에 드는 몫이 대화의 절반 아래
export const NOAH_CHARS = { each: 6000, all: 20000, month: 100000 };   // 목소리로 바꾸는 글자: 한 사람 하루, 모두 하루, 모두 한 달
const EAR = '@cf/openai/whisper-large-v3-turbo', MIND = '@cf/google/gemma-4-26b-a4b-it', EAR_DOLLAR = 0.000513;   // 받아쓰기는 1분에
const HI = "Hi, I'm Noah!";   // 대화마다 똑같이 하는 인사. 한 번 만든 소리를 다시 쓴다
const J = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const enc = new TextEncoder();

// 누구인지: 관리자(접근 코드)나 테스터(초대). 아니면 null
async function who(request, env) {
  if (!env.AI_LEDGER) return null;
  if (await owns(request, env)) return { id: 'owner', owner: true };
  const token = request.headers.get('x-beta-token') || '';
  return /^[a-f0-9]{64}$/.test(token) ? { id: await hash(token), owner: false } : null;
}
async function gate(request, env, bytes) {
  if (request.method !== 'POST') return { res: J(405, { error: 'method' }) };
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return { res: J(403, { error: 'origin' }) };
  const me = await who(request, env);
  if (!me) return { res: J(401, { error: 'scan_code_invalid', reason: 'missing', message: '이 기기에 AI 이용권이 없어요. 설정 > AI 이용권에 받은 초대 링크를 붙여넣어 주세요.' }) };
  const input = await readSyncBody(request, bytes, 15000);
  if (input.status) return { res: J(input.status, { error: 'body', message: input.status === 413 ? '녹음이 너무 길어요. 조금 짧게 말해 주세요.' : '보낸 내용을 읽지 못했어요. 다시 보내 주세요.' }) };
  try { const b = JSON.parse(input.text); if (b && typeof b === 'object') return { me, b }; } catch (_) {}
  return { res: J(400, { error: 'body' }) };
}
async function count(env, me, turns, chars, kind = '') {   // 장부에 먼저 적고 부른다. 적지 못하면 부르지 않는다
  try {
    const r = await ledger(env, 'noah', { ...me, kind, turns, chars, turnsEach: (kind ? NOAH_ECHO : NOAH_TURNS).each, turnsAll: (kind ? NOAH_ECHO : NOAH_TURNS).all, charsEach: NOAH_CHARS.each, charsAll: NOAH_CHARS.all, charsMonth: NOAH_CHARS.month });
    if (r.status === 200) return null;
    if (r.status === 403) return J(403, r.body);
    if (r.status === 429) return J(429, { error: r.body.error, message: kind ? '오늘은 따라 말하기를 충분히 했어요. 내일 다시 만나요.' : r.body.error === 'noah_each' ? '오늘은 노아와 충분히 이야기했어요. 내일 다시 만나요.' : '오늘은 노아가 많은 친구와 이야기해서 쉬고 있어요. 내일 다시 만나요.' });
  } catch (_) {}
  return J(503, { error: 'usage_unavailable', message: '오늘 쓴 양을 확인할 수 없어 멈췄어요. 잠시 뒤 다시 해 주세요.' });
}

/* 앱이 보낸 요청에서 녹음과 지시문을 꺼낸다. 앱이 만드는 세 가지 지시문만 받는다 */
export function noahAsk(b) {
  const parts = b?.messages?.length === 1 && b.messages[0]?.content;
  if (!Array.isArray(parts) || !parts.length || parts.length > 2) return null;
  const text = parts.filter(p => p?.type === 'text'), sound = parts.filter(p => p?.type === 'audio');
  if (text.length !== 1 || text.length + sound.length !== parts.length || typeof text[0].text !== 'string') return null;
  const prompt = text[0].text, wav = sound[0]?.source?.data ?? '';
  if (sound.length && (typeof wav !== 'string' || !wav.startsWith('UklGR') || wav.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(wav))) return null;
  const kind = prompt.includes('학생에게 배우는 중입니다') ? 'teach' : prompt.startsWith("당신은 '노아'입니다") ? 'talk' : prompt.includes('영어 문장을 소리 내어 읽은 녹음') && wav ? 'echo' : '';
  return kind && prompt.length <= 9000 ? { kind, prompt, wav } : null;
}
export function noahPrompt({ kind, prompt }, heard) {   // 받아 적은 글로 답하게 지시문을 바꾼다
  if (kind === 'teach') return prompt.replace('녹음을 듣고', '받아 적은 글을 읽고').replace(/^heard는 .*$/m, 'heard는 빈 문자열입니다.') + '\n받아 적는 기계가 소리가 비슷한 다른 낱말로 잘못 적었을 수 있습니다. 소리가 비슷하면 맞게 말한 것으로 보고 wrong에 넣지 않습니다.\n학생이 말한 것을 받아 적은 글: ' + JSON.stringify(heard);
  return prompt.replace('녹음된 친구의 말을 듣고', '받아 적은 친구의 말을 읽고').replace(/^heard는 .*$/m, 'heard는 빈 문자열입니다.') + '\n받아 적은 친구의 말: ' + JSON.stringify(heard);
}
const costOf = (input, out, wav) => milliWon(MIND, input, out) + Math.ceil(wav.length * .75 / 32000 / 60 * EAR_DOLLAR * WON_PER_DOLLAR * 1000);

export async function onTalk({ request, env, ctx }) {
  if (!env.AI) return J(503, { error: 'ai', message: '노아가 아직 준비 중이에요.' });
  const { res, me, b } = await gate(request, env, 5000000);
  if (res) return res;
  const it = noahAsk(b);
  if (!it) return J(400, { error: 'messages', message: '보낸 내용을 읽지 못했어요. 다시 보내 주세요.' });
  const echo = it.kind === 'echo';
  if (echo && it.wav.length > 1400000) return J(413, { error: 'body', message: '녹음이 너무 길어요. 조금 짧게 말해 주세요.' });   // 30초쯤
  const full = await count(env, me, 1, 0, echo ? 'echo' : '');
  if (full) return full;
  // 한 달 3만 원 울타리: 가장 비싼 경우를 먼저 잡고, 끝나면 글 길이로 어림한 값으로 고친다
  const size = enc.encode(it.prompt).length, held = await holdCost(env, echo ? costOf(0, 0, it.wav) : costOf(size + 2000, 1500, it.wav));
  if (held.status !== 200) return held.status === 429 ? J(429, { error: 'monthly_budget', message: '이번 달 AI 이용 한도에 도달했어요. 다음 달 1일부터 다시 쓸 수 있어요.' }) : J(503, { error: 'usage_unavailable', message: '이번 달 AI 비용을 확인할 수 없어 멈췄어요. 잠시 뒤 다시 해 주세요.' });
  const settle = out => settleCost(env, held.body.hold, costOf(Math.ceil(size / 2), Math.ceil(enc.encode(out).length / 2), it.wav));
  const done = (text, model) => ({ content: [{ type: 'text', text }], stop_reason: 'end_turn', model });
  if (echo) {   // 읽을 문장은 알려 주지 않고 들리는 대로만 적게 한다. 견주는 일은 앱이 한다
    try {
      const w = await env.AI.run(EAR, { audio: it.wav, language: 'en', vad_filter: true });
      return J(200, done(JSON.stringify({ heard: String(w?.text || '').trim() }), 'whisper'));
    } catch (_) { return J(502, { error: 'ai', message: '녹음을 듣지 못했어요. 다시 보내 주세요.' }); }
    finally { ctx?.waitUntil(settleCost(env, held.body.hold, costOf(0, 0, it.wav))); }
  }
  let heard = '', stream;
  try {
    if (it.wav) {
      const note = it.kind === 'teach' ? JSON.parse(it.prompt.slice(it.prompt.lastIndexOf('\n') + 1)) : null;
      const w = await env.AI.run(EAR, { audio: it.wav, language: note ? 'ko' : 'en', vad_filter: true, ...(note ? { initial_prompt: (note.단원 + ', ' + note.이름 + ' 설명.').slice(0, 200) } : {}) });
      heard = String(w?.text || '').trim();
      if (!heard) { ctx?.waitUntil(settle('')); return J(200, done('{"heard":"","points":[]}', 'whisper')); }
    }
    stream = await env.AI.run(MIND, { messages: [{ role: 'user', content: it.wav ? noahPrompt(it, heard) : it.prompt }], max_tokens: 1500, temperature: it.kind === 'talk' ? .6 : .1, stream: true, chat_template_kwargs: { enable_thinking: false } });
  } catch (_) { return J(502, { error: 'ai', message: '노아가 대답하지 못했어요. 다시 보내 주세요.' }); }
  // {heard} 한 번, {text} 여러 번, 끝에 {done} 이나 {error}
  const { readable, writable } = new TransformStream(), w = writable.getWriter(), send = o => w.write(enc.encode('data: ' + JSON.stringify(o) + '\n\n'));
  const work = (async () => {
    let text = '', buf = '';
    const dec = new TextDecoder(), row = async l => {
      if (!l.startsWith('data:') || l.includes('[DONE]')) return;
      let e; try { e = JSON.parse(l.slice(5)); } catch (_) { return; }
      const x = e.choices?.[0]?.delta?.content ?? e.response ?? '';
      if (x) { text += x; await send({ text: String(x) }); }
    };
    try {
      if (it.wav) await send({ heard });
      for await (const c of stream) { buf += dec.decode(c, { stream: true }); const rows = buf.split('\n'); buf = rows.pop(); for (const l of rows) await row(l); }
      await row(buf);
      const out = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
      if (it.wav) out.heard = heard;
      await send({ done: done(JSON.stringify(out), 'whisper+gemma') });
    } catch (_) { await send({ error: '노아가 말을 끝까지 하지 못했어요. 다시 보내 주세요.' }).catch(() => {}); }
    await w.close().catch(() => {});
    await settle(text);
  })().catch(() => {});
  ctx?.waitUntil(work);
  return new Response(readable, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Encoding': 'identity' } });
}

const voiceOf = (env, text, lang) => fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(env.NOAH_VOICE) + '?output_format=mp3_44100_64', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'Content-Type': 'application/json', 'xi-api-key': env.ELEVENLABS_API_KEY }, body: JSON.stringify({ text, model_id: 'eleven_v4_turbo', language_code: lang }) });

export async function onVoice({ request, env, ctx }) {
  if (!env.ELEVENLABS_API_KEY || !env.NOAH_VOICE) return J(404, { error: 'voice' });   // 앱은 한동안 다시 묻지 않고 기기의 목소리로 읽는다
  const { res, me, b } = await gate(request, env, 4096);
  if (res) return res;
  const text = typeof b.text === 'string' ? b.text.trim() : '';
  if (!text || text.length > 500 || !['ko', 'en'].includes(b.lang)) return J(400, { error: 'text' });
  const shelf = text === HI ? globalThis.caches?.default : null, key = new Request(new URL('/api/noah-voice/hi-' + encodeURIComponent(env.NOAH_VOICE), request.url)), kept = await shelf?.match(key);
  if (kept) return new Response(kept.body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
  // 배운 낱말과 예문: 만들어 둔 소리가 있으면 그것을 내주고 글자 수도 세지 않는다
  const box = b.keep === true && b.lang === 'en' && text.length <= 200 && env.NOAH_SHELF ? env.NOAH_SHELF.get(env.NOAH_SHELF.idFromName('say-1')) : null, spot = box && 'https://shelf/' + await hash(env.NOAH_VOICE + '|' + text);
  if (box) { const old = await box.fetch(spot).catch(() => null); if (old?.ok) return new Response(old.body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } }); }
  const full = await count(env, me, 0, text.length);
  if (full) return full;
  let r;
  try { r = await voiceOf(env, text, b.lang); } catch (_) { return J(502, { error: 'voice' }); }
  if (!r.ok) { console.log('noah-voice', r.status); return J(502, { error: 'voice' }); }
  if (box) { const sound = await r.arrayBuffer(); ctx?.waitUntil(box.fetch(spot, { method: 'PUT', body: sound }).catch(() => {})); return new Response(sound, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } }); }
  if (shelf) { const sound = await r.arrayBuffer(); ctx?.waitUntil(shelf.put(key, new Response(sound, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'max-age=2592000' } }))); return new Response(sound, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } }); }
  return new Response(r.body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
}

/* 노아와 이어 듣기 (v20261231-F): 답은 글마다 [길이 4바이트][mp3]. 길이가 0이면 아직 없는 소리라서 앱이 다시 부탁한다.
   한 번에 LISTEN_MAKE 개까지만 만들고 만든 만큼만 목소리 글자 수에 넣는다. peek 이면 만들지 않고 있는 것만 준다. 더 만들 수 없으면 X-Noah-Stop 을 붙인다 */
const LISTEN_MAKE = 12, LISTEN_ITEMS = 400;
export async function onListen({ request, env, ctx }) {
  if (!env.ELEVENLABS_API_KEY || !env.NOAH_VOICE || !env.NOAH_SHELF) return J(404, { error: 'voice', message: '노아의 목소리가 아직 준비 중이에요.' });
  const { res, me, b } = await gate(request, env, 200000);
  if (res) return res;
  const items = b.items;
  if (!Array.isArray(items) || !items.length || items.length > LISTEN_ITEMS || items.some(x => typeof x?.text !== 'string' || !x.text.trim() || x.text.length > 200 || !['ko', 'en'].includes(x.lang))) return J(400, { error: 'text', message: '읽을 글을 확인하지 못했어요. 다시 눌러 주세요.' });
  const box = env.NOAH_SHELF.get(env.NOAH_SHELF.idFromName('say-1')), ids = await Promise.all(items.map(x => hash(env.NOAH_VOICE + '|' + x.text.trim())));   // 낱말 듣기와 같은 번호라서 소리를 함께 쓴다
  let old; try { old = await box.fetch('https://shelf/many', { method: 'POST', body: JSON.stringify(ids) }); } catch (_) {}
  if (!old?.ok) return J(502, { error: 'voice', message: '만들어 둔 소리를 꺼내지 못했어요. 다시 눌러 주세요.' });
  const pack = new Uint8Array(await old.arrayBuffer()), headers = { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' };
  if (b.peek === true) return new Response(pack, { headers });
  const view = new DataView(pack.buffer), cuts = [], miss = new Map(); let at = 0;
  ids.forEach((id, i) => { const n = view.getUint32(at, true); cuts.push(pack.subarray(at + 4, at + 4 + n)); at += 4 + n; if (!n && miss.size < LISTEN_MAKE) miss.set(id, items[i]); });
  if (!miss.size) return new Response(pack, { headers });
  const full = await count(env, me, 0, [...miss.values()].reduce((n, x) => n + x.text.trim().length, 0));
  if (full) { if (full.status !== 429) return full; return new Response(pack, { headers: { ...headers, 'X-Noah-Stop': 'limit' } }); }
  const made = new Map(), todo = [...miss], saves = [];
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let one; (one = todo.shift());) try {
      const [id, x] = one, r = await voiceOf(env, x.text.trim(), x.lang);
      if (!r.ok) { console.log('noah-listen', r.status); continue; }
      const sound = await r.arrayBuffer(); if (!sound.byteLength) continue;
      made.set(id, new Uint8Array(sound)); saves.push(box.fetch('https://shelf/' + id, { method: 'PUT', body: sound }).catch(() => {}));
    } catch (_) {}
  }));
  ctx?.waitUntil(Promise.all(saves));
  return new Response(new Blob(ids.flatMap((id, i) => { const s = cuts[i].length ? cuts[i] : made.get(id) || cuts[i], n = new Uint8Array(4); new DataView(n.buffer).setUint32(0, s.length, true); return [n, s]; })), { headers });
}

/* 만들어 둔 소리 (v20261230-Q). KV 하루 쓰기 한도를 동기화에 남겨 두려고 따로 둔다. 글은 적지 않고 글에서 만든 번호와 소리만 둔다 */
export class NoahShelf {
  constructor(ctx) { this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS say (id TEXT PRIMARY KEY, sound BLOB NOT NULL)'); }
  async fetch(request) {
    const id = new URL(request.url).pathname.slice(1);
    if (request.method === 'PUT') {
      const sound = await request.arrayBuffer();
      if (!sound.byteLength || sound.byteLength > 1000000) return new Response(null, { status: 413 });
      this.sql.exec('INSERT OR REPLACE INTO say(id,sound) VALUES(?,?)', id, sound); return new Response(null, { status: 204 });
    }
    if (request.method === 'POST') {   // 이어 듣기: 번호 여럿의 소리를 [길이][소리]로 이어서 준다
      const out = [];
      for (const one of await request.json()) { const s = this.sql.exec('SELECT sound FROM say WHERE id=?', one).toArray()[0]?.sound, n = new Uint8Array(4); new DataView(n.buffer).setUint32(0, s?.byteLength || 0, true); out.push(n); if (s) out.push(s); }
      return new Response(new Blob(out));
    }
    const [row] = this.sql.exec('SELECT sound FROM say WHERE id=?', id).toArray();
    return row ? new Response(row.sound) : new Response(null, { status: 404 });
  }
}
