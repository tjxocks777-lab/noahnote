// 공부 시작 알람 (v20261224-R)
//  POST /api/alarm {action:'set', id, sub, items:[{at, text, kind?}]}  → 이 기기의 알람을 통째로 바꾼다
//    kind: 없음 = 시작할 시간, 'late' = 시간이 지났는데 아직 시작 전, 'end' = 타이머가 목표 시간을 채움 (v20261224-T)
//    n: 시작 알람은 몇 분 전에 울리는지, 'end' 는 채운 목표 분. book: 누르면 펼 공책 (v20261225-AF)
//  POST /api/alarm {action:'off', id}                            → 이 기기의 알람을 모두 지운다
// 기기마다 Durable Object 하나가 다음 알람 시각에 스스로 깨어나 웹 푸시를 보낸다.
// 한 시간에 한 번 도는 예약 실행(복습 알림)으로는 분 단위 시각을 맞출 수 없고, KV 하루 쓰기 한도도 쓰지 않으려고 따로 둔다.
import { j } from '../_lib/kv.js';
import { okEndpoint, vapid, subjectFor } from '../_lib/push-lib.js';
import { sendWebPush } from '../_lib/webpush.js';

const KINDS = ['late', 'end', 'event'];   // 'event' = 할 일이 아닌 약속. 타이머를 권하지 않는다 (v20261230-H)
/* 잠금화면 배너의 글 (v20261225-AF). 배너 모양은 폰이 정하므로, 제목만 봐도 할 일이 보이게 이름을 앞에 둔다. */
export function bannerFor(x) {
  const m = /^(\d{1,2}):(\d{2}) ([\s\S]+)$/.exec(x.text), name = m ? m[3] : x.text;
  const when = m ? m[1].padStart(2, '0') + ':' + m[2] : '';   // 앱과 같은 24시 표시 (v20261228-R)
  const link = (k) => './?quick=' + k + (x.book ? '&book=' + encodeURIComponent(x.book) : '');
  if (x.kind === 'end') return { title: x.n ? '목표 ' + spanText(x.n) + '을 채웠어요' : '목표 시간을 채웠어요', body: x.text, url: link('timer') };
  if (x.kind === 'late') return { title: name + ', 지금 할까요?', body: (when ? when + ' 계획이 지났어요. ' : '') + '시간을 미뤄도 돼요.', url: link('late') };
  const early = x.n >= 1440 ? '내일, ' : x.n ? spanText(x.n) + ' 뒤, ' : '', start = when ? (x.n >= 1440 ? '내일 ' : '') + when + '에 시작해요.' : '';
  if (x.kind === 'event') return { title: early ? early + name : name + ' 시작할 시간이에요', body: start, url: link('late') };
  return { title: early ? early + name : name + ' 시작할 시간이에요', body: (start ? start + ' ' : '') + '누르면 타이머가 열려요.', url: link('timer') };
}
const spanText = (n) => [n >= 60 ? Math.floor(n / 60) + '시간' : '', n % 60 ? (n % 60) + '분' : ''].filter(Boolean).join(' ');
const MAX_BODY = 30000, MAX_ITEMS = 60, AHEAD = 400 * 86400000, LATE = 10 * 60000;

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return j({ error: 'method' }, 405);
  if (Number(request.headers.get('Content-Length')) > MAX_BODY) return j({ error: 'too large' }, 413);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return j({ error: 'too large' }, 413);
  let b; try { b = JSON.parse(raw); } catch (_) { return j({ error: 'bad json' }, 400); }
  if (!b || typeof b.id !== 'string' || !/^[\w-]{8,64}$/.test(b.id)) return j({ error: 'bad id' }, 400);
  let rec = null;
  if (b.action === 'set') {
    const s = b.sub, now = Date.now();
    if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1000 || !okEndpoint(s.endpoint) || typeof s.keys?.p256dh !== 'string' || typeof s.keys?.auth !== 'string') return j({ error: 'bad sub' }, 400);
    if (!Array.isArray(b.items) || b.items.length > MAX_ITEMS) return j({ error: 'bad items' }, 400);
    const items = b.items.filter((x) => x && Number.isFinite(x.at) && x.at > now && x.at < now + AHEAD && typeof x.text === 'string')
      .map((x) => ({ at: Math.round(x.at), text: x.text.slice(0, 120), ...(KINDS.includes(x.kind) ? { kind: x.kind } : {}), ...(Number.isInteger(x.n) && x.n > 0 && x.n <= 1440 ? { n: x.n } : {}), ...(typeof x.book === 'string' && x.book ? { book: x.book.slice(0, 60) } : {}) })).sort((x, y) => x.at - y.at);
    rec = { sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, items, origin: new URL(request.url).origin };
  } else if (b.action !== 'off') return j({ error: 'bad action' }, 400);
  if (!env.STUDY_ALARM) return j({ error: 'unavailable' }, 503);
  const stub = env.STUDY_ALARM.get(env.STUDY_ALARM.idFromName(b.id));
  const r = await stub.fetch('https://alarm.internal/', { method: 'POST', body: JSON.stringify(rec) });
  return r.ok ? j({ ok: true, count: rec ? rec.items.length : 0 }) : j({ error: 'unavailable' }, 503);
}

export class StudyAlarm {
  constructor(state, env) { this.storage = state.storage; this.env = env; }
  async clear() { await this.storage.deleteAlarm(); await this.storage.deleteAll(); }
  async fetch(request) {
    const rec = await request.json();
    if (!rec || !rec.items.length) await this.clear();
    else { await this.storage.put('rec', rec); await this.storage.setAlarm(rec.items[0].at); }
    return new Response(null, { status: 204 });
  }
  async alarm() {
    const rec = await this.storage.get('rec');
    if (!rec) return;
    const now = Date.now(), same = (a, b) => a.at === b.at && a.text === b.text && a.kind === b.kind, finished = [];
    for (const x of rec.items.filter((i) => i.at <= now + 1000)) {
      if (now - x.at > LATE) { finished.push(x); continue; }   // 너무 늦은 알람은 보내지 않는다
      try {
        await sendWebPush(rec.sub, { ...bannerFor(x), tag: 'noah-alarm-' + (x.kind || '') + x.at, alarm: true }, await vapid(this.env), subjectFor(this.env, rec.origin), LATE / 1000, 'high');
        finished.push(x);
      } catch (e) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) {   // 알림 권한이 사라진 기기
          const cur = await this.storage.get('rec');
          if (cur && cur.sub.endpoint === rec.sub.endpoint) await this.clear();
          return;
        }
      }
    }
    // 보내는 사이에 계획이 바뀌었을 수 있어서 다시 읽고, 보낸 것만 뺀다
    const cur = await this.storage.get('rec');
    if (!cur) return;
    cur.items = cur.items.filter((x) => !finished.some((y) => same(x, y)));
    if (!cur.items.length) return this.clear();
    await this.storage.put('rec', cur);
    await this.storage.setAlarm(Math.max(cur.items[0].at, Date.now() + (cur.items[0].at <= now + 1000 ? 30000 : 0)));
  }
}
