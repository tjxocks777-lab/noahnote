// Cloudflare Pages Function — 스캔(AI 인식) 프록시.
// 키는 Cloudflare 환경변수(Secret)에 보관: GEMINI_API_KEY(절약 모드), ANTHROPIC_API_KEY(정확 모드·대체용)
// 앱은 항상 Claude 형식으로 요청하고, Gemini 모델이면 여기서 변환해 같은 형식(content:[{type:'text',text}])으로 돌려준다.
//
// 이 주소는 공개돼 있고 호출할 때마다 요금이 나가므로 3중으로 막는다. 싼 검사부터 하는 순서가 중요하다 —
// 거절할 요청이 KV 를 건드리면 하루 쓰기 1,000번(무료 한도)을 태워서 같은 KV 를 쓰는 동기화까지 멈춘다.
//   1) SCAN_CODE   — 설정해 두면 x-scan-code 헤더가 맞아야 통과. 메모리 검사라 KV 를 안 쓴다.
//   2) SCAN_MAX_BYTES — 본문 크기 상한(기본 6MB). 호출 1번의 최대 비용에 천장을 씌운다.
//   3) SCAN_DAILY_LIMIT — 하루 횟수(기본 30). 여기서 처음 KV 를 쓴다.
// 그리고 장부(AI_LEDGER)가 있으면 제공자를 부를 때마다 한 달 비용 울타리(_lib/ai-cost.js)를 지난다 (v20261226-A).
import { isDev, reserveAI, scanCreditCost, settleAI, reserveAlternativeAI, holdCost, settleCost } from './beta.js';
import { MONTHLY_WON, worstCost, actualCost } from '../_lib/ai-cost.js';
import { store } from '../_lib/kv.js';
import { readSyncBody } from './sync.js';

const DEFAULT_MAX_BYTES = 6000000;
const DEFAULT_DAILY_LIMIT = 30;
// 출력 상한. 쓴 만큼만 요금이 나가므로 한 장에 문제가 많아도 JSON 이 중간에 잘리지 않게 넉넉히 둔다.
const MAX_OUT_TOKENS = 8000;

// 하루 경계는 한국 시간 기준 (Worker 는 UTC 로 돈다)
function kstDay(now = Date.now()) {
  return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

// 길이 정보를 덜 흘리도록 자리수를 맞춰 비교한다
function sameSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// 헤더에는 한글을 그대로 담을 수 없어서, 앱은 그런 코드를 UTF-8 16진수로 보낸다 (v20261224-W)
function givenCode(request) {
  const hex = request.headers.get('x-scan-code-utf8');
  if (hex === null) return (request.headers.get('x-scan-code') || '').trim();
  if (hex.length > 2048 || !/^(?:[a-f0-9]{2})+$/.test(hex)) return '';
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(hex.match(/../g), v => parseInt(v, 16))).trim(); } catch (_) { return ''; }
}
export const owns = async (request, env) => { const code = String(env.SCAN_CODE ?? '').trim(); return !!code && sameSecret(givenCode(request), code) || await isDev(env, request.headers.get('x-beta-token')); };   // 관리자나 개발자 아이디(v20270101-A)인지. 노아(noah.js)도 같은 코드를 쓴다
const SCAN_CODE_HELP = {
  unset: '서버에 스캔 접근 코드(SCAN_CODE)가 아직 없어요. Cloudflare 설정에 먼저 넣어 주세요.',
  missing: '이 기기에 AI 이용권이 없어요. 테스터는 설정 > AI 이용권에 받은 초대 링크를 붙여넣고, 관리자는 스캔 접근 코드를 넣어 주세요.',
  wrong: '스캔 접근 코드가 서버와 달라요. 설정 > 스캔 정확도 / 비용에서 다시 넣어 주세요.'
};

const CLAUDE = ['claude-haiku-4-5-20251001', 'claude-sonnet-4-6'];
const GEMINI = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];
const FALLBACK = 'claude-haiku-4-5-20251001';

const J = (status, obj) => new Response(typeof obj === 'string' ? obj : JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

// One deadline shared by every provider attempt, including response streams.
// Unknown outcomes are never retried or sent to a second paid provider.
export async function boundedProviderFetch(url, options, deadline, limit = 2 * 1024 * 1024) {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw Error('provider_timeout');
  const controller = new AbortController();
  let timer, reader, expired = false;
  const cancel = body => { try { Promise.resolve(body?.cancel()).catch(() => {}); } catch (_) {} };
  const work = async () => {
    const r = await fetch(url, {...options, signal: controller.signal});
    if (expired) { cancel(r.body); throw Error('provider_timeout'); }
    const declared = r.headers.get('content-length');
    if (declared !== null && /^\d+$/.test(declared) && Number(declared) > limit) {
      cancel(r.body); throw Error('provider_response_invalid');
    }
    if (!r.body?.getReader) throw Error('provider_response_invalid');
    reader = r.body.getReader();
    const decoder = new TextDecoder('utf-8', {fatal:true});
    let size = 0, text = '';
    try {
      for (;;) {
        const part = await reader.read();
        if (expired) throw Error('provider_timeout');
        if (part.done) break;
        size += part.value.byteLength;
        if (size > limit) throw Error('provider_response_invalid');
        text += decoder.decode(part.value, {stream:true});
      }
      text += decoder.decode();
    } catch(e) { cancel(reader); throw e; }
    finally { try { reader.releaseLock(); } catch (_) {} reader = null; }
    let data; try { data = JSON.parse(text); } catch (_) { throw Error('provider_response_invalid'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('provider_response_invalid');
    return {ok:r.ok,status:r.status,data};
  };
  try {
    const timeout = new Promise((_,reject) => { timer = setTimeout(() => {
      expired = true; reject(Error('provider_timeout')); controller.abort(); cancel(reader);
    }, remaining); });
    return await Promise.race([work(), timeout]);
  } catch(e) {
    controller.abort(); cancel(reader);
    // Do not return fetch exception text (may contain provider credentials or URLs).
    throw Error(expired || e.message === 'provider_timeout' ? 'provider_timeout' : 'provider_response_invalid');
  } finally { clearTimeout(timer); }
}

// Accept the text/image protocol used by the app, not arbitrary provider payloads.
const scanMime=new Set(['image/jpeg','image/png','image/webp','image/gif']);
function validScanMessages(messages){
  if(!Array.isArray(messages)||!messages.length||messages.length>50)return false;
  let hasUser=false,audio=0;
  for(const m of messages){
    if(!m||typeof m!=='object'||!['user','assistant'].includes(m.role))return false;
    if(m.role==='user')hasUser=true;
    if(typeof m.content==='string'){if(!m.content.trim())return false;continue;}
    if(!Array.isArray(m.content)||!m.content.length||m.content.length>100)return false;
    for(const p of m.content){
      if(p?.type==='text'){if(typeof p.text!=='string'||!p.text.trim())return false;}
      else if(p?.type==='image'){
        const src=p.source;
        if(!src||src.type!=='base64'||!scanMime.has(src.media_type)||typeof src.data!=='string'||!src.data.length||src.data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(src.data))return false;
      }else if(p?.type==='audio'){   // 말로 설명하기 (v20261225-AG): 앱이 만든 WAV 한 개만 받는다
        const src=p.source;
        if(m.role!=='user'||++audio>1||!src||src.type!=='base64'||src.media_type!=='audio/wav'||typeof src.data!=='string'||!src.data.startsWith('UklGR')||src.data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(src.data))return false;
      }else return false;
    }
  }
  return hasUser;
}
const outputTokens=value=>{const n=typeof value==='number'||typeof value==='string'?Number(value):NaN;return Number.isFinite(n)&&n>0?Math.max(1,Math.min(Math.floor(n),MAX_OUT_TOKENS)):1000;};

// 제공자가 분명히 거절해서 요금이 없는 답인지. 모르겠으면 false — 잡아 둔 돈을 쓴 것으로 둔다.
const GEMINI_REJECT = {400:'INVALID_ARGUMENT',401:'UNAUTHENTICATED',403:'PERMISSION_DENIED',404:'NOT_FOUND',429:'RESOURCE_EXHAUSTED',503:'UNAVAILABLE'};
const geminiRejected = r => r.data?.error?.code === r.status && !!GEMINI_REJECT[r.status] && GEMINI_REJECT[r.status] === r.data.error.status;
const claudeRejected = r => [400,401,403,404,413,429].includes(r.status) && r.data?.type === 'error';

// 돈이 나가는 호출은 모두 여기를 지난다: 가장 비싼 경우를 먼저 잡고, 답이 오면 실제 쓴 만큼으로 고친다.
async function paidFetch(meter, model, b, url, options, deadline) {
  if (!meter) return boundedProviderFetch(url, options, deadline);
  const held = await holdCost(meter.env, worstCost(model, b.messages, outputTokens(b.max_tokens)));
  if (held.status !== 200) throw Error(held.status === 429 ? 'monthly_budget' : 'cost_unavailable');
  meter.spent = held.body.spent;
  const r = await boundedProviderFetch(url, options, deadline);   // 끊기면 잡아 둔 돈이 그대로 남는다
  const cost = r.ok ? actualCost(model, r.data) : (model.startsWith('gemini-') ? geminiRejected(r) : claudeRejected(r)) ? 0 : null;
  if (cost !== null) {
    const done = await settleCost(meter.env, held.body.hold, cost);
    if (done.status === 200) meter.spent = done.body.spent;
  }
  return r;
}

async function callClaude(model, b, key, deadline, meter) {
  const r = await paidFetch(meter, model, b, 'https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: outputTokens(b.max_tokens), messages: b.messages })
  }, deadline);
  if (!r.ok) return J(r.status, {error:'AI 제공자가 요청을 처리하지 못했어요.'});
  if (!Array.isArray(r.data.content) || !r.data.content.some(p => p?.type === 'text' && typeof p.text === 'string' && p.text.trim())) throw Error('provider_response_invalid');
  return J(r.status, r.data);
}

function toGeminiParts(messages) {
  const parts = [];
  for (const m of messages) {
    const c = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : (m.content || []);
    for (const p of c) {
      if ((p.type === 'image' || p.type === 'audio') && p.source && p.source.data) parts.push({ inline_data: { mime_type: p.source.media_type || 'image/jpeg', data: p.source.data } });
      else if (p.type === 'text') parts.push({ text: p.text });
    }
  }
  return parts;
}

async function callGemini(model, b, key, deadline, retry=true, meter=null) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent';
  const gen = { maxOutputTokens: outputTokens(b.max_tokens), temperature: 0.1, responseMimeType: 'application/json' };
  const send = (cfg) => paidFetch(meter, model, b, url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts: toGeminiParts(b.messages) }], generationConfig: cfg })
  }, deadline);
  // 생각(thinking) 토큰은 출력 요금으로 청구되므로 최소로 줄여 본다. 모델이 이 옵션을 거부하면(400) 옵션 없이 다시 시도.
  let r = await send(Object.assign({}, gen, { thinkingConfig: { thinkingLevel: 'minimal' } }));
  if (retry && r.status === 400) r = await send(gen);
  const d = r.data;
  if (!r.ok) return { ok: false, status: r.status,
    // Only an explicit, matching provider rejection is safe to refund or reroute.
    rejected: geminiRejected(r),
    message: 'AI 제공자가 요청을 처리하지 못했어요.' };
  const cand = (d.candidates || [])[0];
  const text = cand && cand.content && cand.content.parts ? cand.content.parts.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('\n') : '';
  if (!text.trim()) throw Error('provider_response_invalid');
  // 출력 한도에서 끊겼으면 Claude 와 같은 이름으로 알려 준다 — 앱이 잘린 JSON 을 알아보고 건진 부분만 쓴다
  const stop_reason = cand?.finishReason === 'MAX_TOKENS' ? 'max_tokens' : (!cand?.finishReason || cand.finishReason === 'STOP') ? 'end_turn' : 'incomplete';
  return { ok: true, body: { content: [{ type: 'text', text }], stop_reason, usage: d.usageMetadata || null, model } };
}

// 한국 시간으로 일별 한 키만 쓴다. 월 한도를 켜면 같은 달의 지난 일별 카운터도 합산한다.
// KV의 동시 갱신과 지역 간 전파 지연으로 실제 요청 수와 다를 수 있다.
async function bumpDaily(env, limit) {
  const raw = String(env.SCAN_MONTHLY_LIMIT ?? '').trim();
  const monthly = raw ? Number(raw) : 0;
  if (raw && (!Number.isSafeInteger(monthly) || monthly <= 0)) return { unavailable: true };
  const day = kstDay(), key = 'day:' + day;
  try {
    const s = store(env, 'scan');
    const cur = Number(await s.get(key) || 0);
    if (!Number.isSafeInteger(cur) || cur < 0) throw new Error('counter');
    if (cur >= limit) return { over: 'daily_limit' };
    let used = cur;
    if (monthly) {
      if (cur < monthly) {
        const days = await s.list(key.slice(0, 12));
        for (const d of days) {
          if (d.key >= key || !/^day:\d{4}-\d{2}-\d{2}$/.test(d.key)) continue;
          const n = d.metadata?.count ?? await s.get(d.key);
          if (n == null || !Number.isSafeInteger(+n) || +n < 0) throw new Error('counter');
          used += +n;
          if (used >= monthly) break;
        }
      }
      if (used >= monthly) return { over: 'monthly_limit' };
    }
    await s.set(key, String(cur + 1), { day, count: cur + 1 });
    return { day, used: cur + 1, monthUsed: used + 1, monthly };
  } catch (_) {
    // 월 제한을 명시한 운영자는 사용량을 확인할 수 없을 때 외부 유료 호출도 막는다.
    return monthly ? { unavailable: true } : { skipped: true };
  }
}
export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return J(405, { error: 'Method not allowed' });

  // 1) 접근 코드 — 설정돼 있을 때만 검사한다 (없으면 예전처럼 동작)
  const code = String(env.SCAN_CODE ?? '').trim();   // 붙여넣다 섞인 앞뒤 공백·줄바꿈은 무시한다
  const given = givenCode(request);
  const token=request.headers.get('x-beta-token')||'';
  const owner=await owns(request,env);
  const beta=!!env.AI_LEDGER&&!!token&&!owner;
  const same=beta||owner&&!(code&&sameSecret(given,code));   // 개발자 아이디는 테스터와 같은 모델로 읽는다 (v20270101-A)
  if ((code||env.AI_LEDGER) && !owner && !beta) {
    const reason = !code ? 'unset' : given ? 'wrong' : 'missing';
    return J(401, { error: 'scan_code_invalid', reason, message: SCAN_CODE_HELP[reason] });
  }

  // 2) 본문 크기 — 파싱하기 전에 막는다
  const configured=Number(env.SCAN_MAX_BYTES),maxBytes=Number.isSafeInteger(configured)&&configured>0?configured:DEFAULT_MAX_BYTES;
  const input = await readSyncBody(request, maxBytes, 15000);
  if (input.status === 413) return J(413, { error: 'too_large', message: '사진이 너무 커요. 더 작게 찍거나 한 번에 한 장씩 올려주세요.' });
  if (input.status) return J(input.status, {error:input.status === 408 ? 'request_timeout' : '잘못된 요청'});
  let b; try { b = JSON.parse(input.text); } catch (e) { return J(400, { error: '잘못된 요청' }); }
  if (!b || !validScanMessages(b.messages)) return J(400, { error: 'messages가 필요합니다.' });
  const gKey = env.GEMINI_API_KEY, aKey = env.ANTHROPIC_API_KEY;
  // 소리는 Gemini 만 듣는다. 어떤 모델을 골랐든 Claude 로 보내지 않는다 (v20261225-AG)
  const spoken = b.messages.some(m => Array.isArray(m.content) && m.content.some(p => p.type === 'audio'));
  const want = same || spoken ? GEMINI[1] : (CLAUDE.includes(b.model) || GEMINI.includes(b.model)) ? b.model : FALLBACK;
  // Missing provider configuration must not consume the user's quota.
  if (same || spoken ? !gKey : GEMINI.includes(want) ? !gKey && !aKey : !aKey) return J(500, {error:spoken?'GEMINI_API_KEY가 설정되어 있지 않습니다.':'AI 제공자 키가 설정되어 있지 않습니다.'});

  // 3) 하루 횟수 — 여기서 처음 KV 를 쓴다
  const limit = parseInt(env.SCAN_DAILY_LIMIT, 10) || DEFAULT_DAILY_LIMIT;
  let quota=null;
  if(env.AI_LEDGER){
    const fingerprint=beta?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([b.messages,outputTokens(b.max_tokens)])))),v=>v.toString(16).padStart(2,'0')).join(''):undefined;
    quota=await reserveAI(env,token,owner,scanCreditCost(b.messages,outputTokens(b.max_tokens),owner),fingerprint);
    if(quota.status!==200)return J(quota.status,quota.body);
  }
  const day = quota?{day:quota.body.day,used:quota.body.globalToday,monthUsed:quota.body.globalMonth,monthly:quota.body.globalMonthlyLimit}:await bumpDaily(env, limit);
  if (day.unavailable) return J(503, { error:'usage_unavailable', message:'이번 달 사용량을 확인할 수 없어 AI 요청을 멈췄어요.' });
  if (day.over === 'monthly_limit') return J(429, { error:day.over, message:'이번 달 AI 이용 한도에 도달했어요. 다음 달 1일부터 다시 이용할 수 있어요.' });
  if (day.over) return J(429, { error: 'daily_limit', message: `오늘 스캔을 ${limit}번 다 썼어요. 내일 다시 쓸 수 있어요.` });
  function report(response) {
    if (!day.skipped) {
      if(beta&&quota)response.headers.set('X-Beta-Credits',quota.body.used+'/'+quota.body.limit);
      response.headers.set('X-Scan-Day', day.day);
      response.headers.set('X-Scan-Usage', day.used + '/' + limit);
      if (owner && meter?.spent) response.headers.set('X-AI-Won', Math.ceil(meter.spent / 1000) + '/' + MONTHLY_WON);
      if (day.monthly) response.headers.set('X-Scan-Month', day.monthUsed + '/' + day.monthly);
    }
    return response;
  }
  const meter = env.AI_LEDGER ? {env, spent:0} : null;
  const deadline = Date.now() + 65000;
  async function finishBeta(outcome,response){
    const r=await settleAI(env,quota.body.attempt,outcome);
    if(r.status===200){quota.body.used=r.body.used;quota.body.today=r.body.today;}
    else if(outcome==='rejected')response=J(response.status,{error:'AI 제공자가 거절했지만 이용량 복구를 확인하지 못했어요. 관리자 확인이 필요해요.'});
    // If settlement fails, leave the conservative original reservation intact.
    return report(response);
  }
  try {
    if(beta){
      let g=await callGemini(want,b,gKey,deadline,false,meter);
      if(g.ok)return finishBeta('success',J(200,g.body));
      if(g.rejected&&[404,429,503].includes(g.status)){
        const extra=await reserveAlternativeAI(env,quota.body.attempt);
        if(extra.status===200){
          day.used=extra.body.globalToday;day.monthUsed=extra.body.globalMonth;
          g=await callGemini(GEMINI[0],b,gKey,deadline,false,meter);
          if(g.ok)return finishBeta('success',J(200,g.body));
        }
      }
      return finishBeta(g.rejected?'rejected':'unknown',J(g.status||502,{error:g.rejected?'AI 제공자가 요청을 거절했어요. 개인 크레딧을 복구했으며 일일 시도 횟수는 유지돼요. 잠시 뒤 다시 시도해 주세요.':'AI 처리 결과를 확인하지 못했어요. 중복 과금을 방지하기 위해 자동 재요청하지 않았어요.'}));
    }
    if (GEMINI.includes(want)) {
      if (gKey) {
        const g = await callGemini(want, b, gKey, deadline,!beta,meter);
        if (g.ok) return report(J(200, g.body));
        // 5xx/unknown outcomes may already have incurred cost; do not fall back.
        if (beta || spoken || !aKey || ![400,401,403,404,429].includes(g.status)) return report(J(g.status || 502, { error: g.message }));
        // Gemini가 실패하면 Claude로 대신 처리해서 스캔이 끊기지 않게 한다
        return report(await callClaude(FALLBACK, b, aKey, deadline, meter));
      }
      if (aKey) return report(await callClaude(FALLBACK, b, aKey, deadline, meter));   // Gemini 키가 아직 없으면 Claude로 대체
      return J(500, { error: 'GEMINI_API_KEY가 설정되어 있지 않습니다.' });
    }
    if (!aKey) return J(500, { error: 'ANTHROPIC_API_KEY가 설정되어 있지 않습니다.' });
    return report(await callClaude(want, b, aKey, deadline, meter));
  } catch (err) {
    // 비용 울타리에 걸리면 제공자를 부르지 않았으므로 개인 크레딧은 돌려준다
    if (err.message === 'monthly_budget' || err.message === 'cost_unavailable') {
      const stopped = err.message === 'monthly_budget'
        ? J(429, {error:'monthly_budget', message:'이번 달 AI 이용 한도에 도달했어요. 다음 달 1일부터 다시 쓸 수 있고, 복습과 암기는 그대로 돼요.'})
        : J(503, {error:'usage_unavailable', message:'이번 달 AI 비용을 확인할 수 없어 요청을 멈췄어요. 잠시 뒤 다시 시도해 주세요.'});
      return beta ? finishBeta('rejected', stopped) : report(stopped);
    }
    const timedOut = err.message === 'provider_timeout';
    const failed=J(timedOut ? 504 : 502, {error:timedOut ? 'AI 응답 시간이 초과됐어요. 자동 재전송하지 않았어요.' : 'AI 응답을 확인하지 못했어요. 자동 재전송하지 않았어요.'});
    return beta?finishBeta('unknown',failed):report(failed);
  }
}
