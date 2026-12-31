// AI 비용 울타리 (v20261226-A) — 앱 전체의 한 달 AI 비용이 3만 원을 넘지 않게 막는다.
// 제공자를 부르기 직전에 그 호출의 가장 비싼 경우를 원으로 잡아 두고(장부의 cost-hold), 잡을 자리가 없으면 부르지 않는다.
// 답이 오면 제공자가 알려 준 실제 토큰으로 고쳐 적고(cost-settle), 결과를 모르면 잡아 둔 금액을 그대로 쓴 것으로 둔다.
// 금액은 모두 1/1000원 단위 정수. 한도는 바꾸기 쉬운 변수 대신 코드에 둔다 — 올리려면 태찬의 확인이 필요하다.
export const MONTHLY_WON = 30000;
// 2026-12-24 마감 1,335.4원에 부가세 10%, 해외 결제 수수료, 환율 오름폭을 더해 높게 잡은 값
export const WON_PER_DOLLAR = 1700;
// 100만 토큰당 달러 [입력, 출력(생각 포함)]. 2026-12-25 공식 가격표.
// 3.1 은 소리 입력값(글·사진은 0.25), 3.8 은 2027-01-01 부터 오르는 값으로 미리 센다.
export const PRICE = {
  'claude-haiku-4-5-20251001': [1, 5],
  'claude-sonnet-4-6': [3, 15],
  'gemini-3.1-flash-lite': [0.5, 1.5],
  'gemini-3.5-flash-lite': [0.3, 2.5],
  'gemini-3.8-flash': [1.5, 7.5],
  '@cf/google/gemma-4-26b-a4b-it': [0.1, 0.3]   // 노아와 대화하기(Cloudflare AI). 2026-12-30 가격표
};
const enc = new TextEncoder();
const count = n => Number.isSafeInteger(n) && n >= 0;

export function milliWon(model, input, output) {
  const p = PRICE[model];
  if (!p || !count(input) || !count(output)) throw Error('cost_unknown');
  return Math.ceil((input * p[0] + output * p[1]) * WON_PER_DOLLAR / 1000);
}

// 소리 길이(초)의 위쪽 어림. 앱이 만드는 WAV 머리(16kHz 16비트 한 줄)면 그대로, 아니면 아주 느린 녹음으로 본다.
function wavSeconds(data) {
  const size = Math.ceil(data.length * 3 / 4);
  let rate = 1000;
  try {
    const h = Uint8Array.from(atob(data.slice(0, 64)), c => c.charCodeAt(0)), v = new DataView(h.buffer);
    if (v.getUint32(12) === 0x666d7420 && v.getUint32(16, true) === 16) rate = Math.max(1000, Math.min(32000, v.getUint32(28, true)));
  } catch (_) {}
  return Math.ceil(size / rate) + 1;
}

// 이 호출이 가장 비쌀 때의 값. 토큰 하나는 글자 바이트 하나보다 잘게 쪼개지지 않으므로 바이트 수가 글 토큰의 천장이다.
export function worstCost(model, messages, out) {
  const gemini = model.startsWith('gemini-');
  let input = 200;
  for (const m of messages) {
    input += 20;
    for (const p of typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content) {
      input += 20;
      if (p.type === 'text') input += enc.encode(p.text).length;
      else if (p.type === 'audio') input += wavSeconds(p.source.data) * 32;
      else input += gemini ? 2240 : 1568;   // 사진 한 장의 토큰 천장
    }
  }
  // Gemini 는 생각 토큰까지 더하면 출력 상한의 두 배쯤 나왔다는 보고가 있어 두 배로 잡아 둔다
  return milliWon(model, input, gemini ? out * 2 : out);
}

// 제공자가 알려 준 실제 사용량. 빠졌거나 이상하면 null — 잡아 둔 금액을 그대로 둔다.
export function actualCost(model, data) {
  let input, output;
  if (model.startsWith('gemini-')) {
    const u = data?.usageMetadata;
    if (!u || !count(u.promptTokenCount) || !count(u.candidatesTokenCount ?? 0) || !count(u.thoughtsTokenCount ?? 0)) return null;
    input = u.promptTokenCount;
    output = (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0);
  } else {
    const u = data?.usage;
    if (!u || !count(u.input_tokens) || !count(u.output_tokens)) return null;
    input = u.input_tokens;
    output = u.output_tokens;
  }
  return input + output > 0 ? milliWon(model, input, output) : null;
}
