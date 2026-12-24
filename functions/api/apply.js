// 1차 테스터 신청서 (v20261225-G)
//  POST /api/apply {id, answers, agree:true}   → 신청 한 건 저장. 같은 id 를 다시 보내면 한 번만 저장한다
//  POST /api/apply?op=list                     → 신청 목록 (관리자 인증 키 필요)
//  POST /api/apply?op=delete {id}              → 신청 한 건 지우기 (관리자 인증 키 필요)
// 신청서는 누구나 열 수 있어서, 몰려도 동기화가 쓰는 KV 하루 쓰기 한도를 축내지 않게 Durable Object 에 따로 둔다.
import { j } from '../_lib/kv.js';
import { readSyncBody } from './sync.js';
import { isAdmin } from './beta.js';

// 이름: [최대 글자 수, 꼭 있어야 하는지]
const FIELDS = { 이름: [60, 1], 인스타아이디: [30, 1], 공부분야: [200], 시험이름: [100], 시험시기: [40, 1], 하루공부시간: [40, 1], 써본앱: [200], 다른앱: [100], 아쉬웠던점: [1000], 써보고싶은기능: [200, 1], 쓰는기기: [100, 1], 사용빈도: [40, 1], 하고싶은말: [1000] };
const PER_DAY = 500, TOTAL = 5000, PER_HOUR_IP = 20, ID = /^[a-f0-9-]{36}$/;

function clean(a) {
  if (!a || typeof a !== 'object') return null;
  const out = {};
  for (const [k, [max, must]] of Object.entries(FIELDS)) {
    const v = a[k] === undefined ? '' : a[k];
    if (typeof v !== 'string' || v.length > max || (must && !v.trim())) return null;
    out[k] = v.trim();
  }
  if (!/^[A-Za-z0-9._]{1,30}$/.test(out.인스타아이디) || !(out.공부분야 || out.시험이름) || !(out.써본앱 || out.다른앱)) return null;
  return out;
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return j({ error: 'method' }, 405);
  const url = new URL(request.url), op = url.searchParams.get('op') || 'add', origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return j({ error: 'origin' }, 403);
  if (!['add', 'list', 'delete'].includes(op)) return j({ error: 'op' }, 400);
  if (op !== 'add' && !await isAdmin(request, env)) return j({ error: 'admin_required' }, 403);
  let b = {};
  if (op !== 'list') {
    const r = await readSyncBody(request, 16000, 5000);
    if (r.status) return j({ error: 'body' }, r.status);
    try { b = JSON.parse(r.text); } catch (_) { return j({ error: 'body' }, 400); }
    if (!b || typeof b.id !== 'string' || !ID.test(b.id)) return j({ error: 'id' }, 400);
  }
  const send = { id: b.id };
  if (op === 'add') {
    send.answers = clean(b.answers);
    if (!send.answers || b.agree !== true) return j({ error: 'answers' }, 400);
    send.ip = request.headers.get('CF-Connecting-IP') || '';
  }
  if (!env.TESTER_APPLY) return j({ error: 'unavailable' }, 503);
  const stub = env.TESTER_APPLY.get(env.TESTER_APPLY.idFromName('round-1'));
  const r = await stub.fetch('https://apply.internal/' + op, { method: 'POST', body: JSON.stringify(send) });
  return j(await r.json(), r.status);
}

export class TesterApply {
  constructor(state) {
    this.sql = state.storage.sql;
    this.recent = new Map();   // 주소마다 최근에 보낸 시각. 저장하지 않고 메모리에만 잠깐 둔다
    this.sql.exec('CREATE TABLE IF NOT EXISTS apply (id TEXT PRIMARY KEY, created INTEGER NOT NULL, answers TEXT NOT NULL)');
  }
  async fetch(request) {
    const op = new URL(request.url).pathname.slice(1), p = await request.json(), now = Date.now();
    if (op === 'list') return j({ items: this.sql.exec('SELECT id, created, answers FROM apply ORDER BY created DESC').toArray().map((x) => ({ id: x.id, created: x.created, answers: JSON.parse(x.answers) })) });
    if (op === 'delete') { this.sql.exec('DELETE FROM apply WHERE id=?', p.id); return j({ ok: true }); }
    const count = (q, ...a) => this.sql.exec(q, ...a).toArray()[0].n;
    if (count('SELECT COUNT(*) AS n FROM apply WHERE id=?', p.id)) return j({ ok: true });
    for (const [k, v] of this.recent) if (!v.some((t) => t > now - 3600000)) this.recent.delete(k);
    const mine = (this.recent.get(p.ip) || []).filter((t) => t > now - 3600000);
    if ((p.ip && mine.length >= PER_HOUR_IP) || count('SELECT COUNT(*) AS n FROM apply WHERE created>?', now - 86400000) >= PER_DAY || count('SELECT COUNT(*) AS n FROM apply') >= TOTAL) return j({ error: 'limit' }, 429);
    this.sql.exec('INSERT INTO apply VALUES(?,?,?)', p.id, now, JSON.stringify(p.answers));
    if (p.ip) this.recent.set(p.ip, [...mine, now]);
    return j({ ok: true });
  }
}
