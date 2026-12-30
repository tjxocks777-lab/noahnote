// 친구와 같이 공부하기 (v20261231-A)
//  POST /api/friends?op=create {key, nick, day}                       → 모임 만들기. 여덟 글자 초대 코드를 돌려준다
//  POST /api/friends?op=peek   {code}                                 → 들어가기 전에 누가 있는지 보기 (별명만)
//  POST /api/friends?op=join   {code, key, nick, day}                 → 들어가기
//  POST /api/friends?op=beat   {code, key, day, days, on, until}      → 내 공부 시간을 알리고 모두의 시간을 받기
//  POST /api/friends?op=cheer  {code, key, day, to, kind}             → 응원 도장 찍기 (한 사람에게 하루 하나, 다시 찍으면 바뀐다)
//  POST /api/friends?op=name · leave · kick {to} · open               → 별명 바꾸기 · 나가기 · 내보내기와 초대 다시 열기(만든 사람만)
// 나누는 것은 별명, 공부한 시간(분), 지금 공부 중인지뿐이다. 무엇을 공부했는지와 사진은 받지 않고, 글도 주고받지 않는다.
// 자주 오가는 기록이라 하루 쓰기 한도가 빠듯한 KV 대신 모임마다 Durable Object 하나에 둔다. 달라진 것이 없으면 쓰지 않는다.
import { j } from '../_lib/kv.js';
import { readSyncBody } from './sync.js';
import { hash, randomCode } from './beta.js';

const MAX = 12, DAY = 86400000, IDLE = 90 * DAY, KEEP = 3, STAMPS = 4;
const OPS = ['create', 'peek', 'join', 'beat', 'cheer', 'name', 'leave', 'kick', 'open'];
const CODE = /^[2-9A-HJKMNP-Z]{8}$/, KEY = /^[a-f0-9]{64}$/, DEV = /^[a-f0-9]{8}$/, ID = /^[a-f0-9]{12}$/, DATE = /^\d{4}-\d{2}-\d{2}$/;
const shift = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const monday = (d) => shift(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
/* 폰 시계가 조금 달라도 되지만, 어제와 내일을 벗어난 날짜는 받지 않는다 */
const near = (d, now) => DATE.test(d) && Math.abs(Date.parse(d + 'T12:00:00Z') - now) < 1.6 * DAY;
export function cleanNick(s) {
  if (typeof s !== 'string') return '';
  const n = s.normalize('NFC').replace(/[\p{C}\p{Z}]+/gu, ' ').trim();
  return n && [...n].length <= 8 ? n : '';
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return j({ error: 'method' }, 405);
  const url = new URL(request.url), op = url.searchParams.get('op'), origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return j({ error: 'origin' }, 403);
  if (!OPS.includes(op)) return j({ error: 'op' }, 400);
  const r = await readSyncBody(request, 4000, 5000);
  if (r.status) return j({ error: 'body' }, r.status);
  let b; try { b = JSON.parse(r.text); } catch (_) {}
  if (!b || typeof b !== 'object') return j({ error: 'body' }, 400);
  const now = Date.now(), p = {};
  if (op === 'create') p.code = randomCode(8);
  else { if (!CODE.test(b.code)) return j({ error: 'code' }, 400); p.code = b.code; }
  if (op !== 'peek') {
    if (!KEY.test(b.key) || !near(b.day, now)) return j({ error: 'key' }, 400);
    /* 열쇠 원문은 저장하지 않는다. 남에게 보이는 id 로는 열쇠를 알 수 없다 */
    p.key = await hash('noah-friends:' + p.code + ':' + b.key); p.day = b.day;
  }
  if (['create', 'join', 'name'].includes(op) && !(p.nick = cleanNick(b.nick))) return j({ error: 'nick' }, 400);
  if (['cheer', 'kick'].includes(op)) { if (!ID.test(b.to)) return j({ error: 'to' }, 400); p.to = b.to; }
  if (op === 'cheer') { if (!Number.isInteger(b.kind) || b.kind < 0 || b.kind >= STAMPS) return j({ error: 'kind' }, 400); p.kind = b.kind; }
  if (op === 'beat') {
    const days = b.days && typeof b.days === 'object' ? Object.entries(b.days) : [], from = shift(b.day, -7);
    if (days.length > 8 || days.some(([d, m]) => !DATE.test(d) || d < from || d > b.day || !Number.isInteger(m) || m < 0 || m > 1440)) return j({ error: 'days' }, 400);
    if (b.dev !== undefined && !DEV.test(b.dev)) return j({ error: 'dev' }, 400);
    p.dev = b.dev || '';
    p.days = Object.fromEntries(days.filter(([, m]) => m).sort());
    /* 폰이 꺼져 '끝'을 알리지 못해도 네 시간 뒤에는 공부 중 표시가 꺼진다. 쉬는 중이거나 시계가 다 된 시간도 기록으로 남기 전까지 여섯 시간은 센다 */
    const on = Number(b.on), until = Number(b.until);
    if (b.on && Number.isFinite(on) && on > now - DAY && on < now + 60000 && until > now - 6 * 3600000 && until >= on) { p.on = Math.round(on); p.until = Math.round(Math.min(until, now + 4 * 3600000)); }
  }
  if (!env.STUDY_ROOM) return j({ error: 'unavailable' }, 503);
  const stub = env.STUDY_ROOM.get(env.STUDY_ROOM.idFromName(p.code));
  const res = await stub.fetch('https://room.internal/' + op, { method: 'POST', body: JSON.stringify(p) });
  return j(await res.json(), res.status);
}

export class StudyRoom {
  constructor(state) { this.store = state.storage; }
  async fetch(request) {
    const op = new URL(request.url).pathname.slice(1), p = await request.json(), now = Date.now();
    let room = await this.store.get('room');
    if (op === 'create') {
      if (room) return j({ error: 'again' }, 409);
      room = { code: p.code, members: [], cheers: [], seen: now };
      await this.store.setAlarm(now + IDLE);
    }
    if (!room) return j({ error: 'gone' }, 404);
    if (op === 'peek') return j({ names: room.members.map((m) => m.nick), closed: !!room.closed, full: room.members.length >= MAX });
    let me = room.members.find((m) => m.key === p.key), dirty = false;
    if ((op === 'join' || op === 'create') && !me) {
      if (room.closed) return j({ error: 'closed' }, 403);
      if (room.members.length >= MAX) return j({ error: 'full' }, 409);
      me = { id: p.key.slice(0, 12), key: p.key, nick: '', days: {} }; room.members.push(me);
    }
    if (!me) return j({ error: 'gone' }, 404);
    const host = room.members[0];
    if (p.nick && p.nick !== me.nick) { me.nick = p.nick; dirty = true; }
    if (op === 'beat') {
      const old = JSON.stringify([me.days, me.on, me.until, me.dev]);
      /* 한 사람이 폰과 컴퓨터를 같이 쓰면 자리 하나를 나눠 쓴다. 타이머를 켠 기기의 말을 따르고, 아직 기록을 못 받은 다른 기기는 시간을 줄이거나 '공부 중'을 끄지 못한다 */
      const same = !me.dev || me.dev === p.dev;
      if (!same && !p.on) {
        const from = shift(p.day, -7);
        p.days = Object.fromEntries([...new Set([...Object.keys(me.days), ...Object.keys(p.days)])].filter((d) => d >= from).sort().map((d) => [d, Math.max(me.days[d] || 0, p.days[d] || 0)]));
        if (me.until > now) { p.on = me.on; p.until = me.until; }
      } else me.dev = p.dev;
      me.days = p.days;
      /* 네 시간에서 잘린 끝 시각은 물을 때마다 조금씩 밀리므로, 30분 넘게 달라졌을 때만 고쳐 적는다 */
      if (p.on) { me.on = p.on; if (!(me.until && p.until > now + 3.9 * 3600000 && Math.abs(me.until - p.until) < 1800000)) me.until = p.until; } else { delete me.on; delete me.until; }
      if (JSON.stringify([me.days, me.on, me.until, me.dev]) !== old || room.seen < now - DAY) dirty = true;
    }
    if (op === 'cheer') {
      if (p.to === me.id || !room.members.some((m) => m.id === p.to)) return j({ error: 'to' }, 400);
      room.cheers = room.cheers.filter((c) => c.day > shift(p.day, -KEEP) && !(c.from === me.id && c.to === p.to && c.day === p.day));
      room.cheers.push({ from: me.id, to: p.to, day: p.day, kind: p.kind, at: now }); dirty = true;
    }
    if (op === 'open' || op === 'kick') {
      if (host !== me) return j({ error: 'host' }, 403);
      if (op === 'open') delete room.closed;
      else if (p.to === me.id) return j({ error: 'to' }, 400);
      else { this.drop(room, p.to); room.closed = true; }   // 내보낸 사람이 같은 코드로 바로 돌아오지 않게 초대를 닫는다
      dirty = true;
    }
    if (op === 'leave') {
      this.drop(room, me.id);
      if (!room.members.length) { await this.store.deleteAlarm(); await this.store.deleteAll(); } else await this.store.put('room', room);
      return j({ ok: true });
    }
    if (dirty) { room.seen = now; await this.store.put('room', room); }
    return j(this.board(room, me, p.day, now));
  }
  drop(room, id) {
    room.members = room.members.filter((m) => m.id !== id);
    room.cheers = room.cheers.filter((c) => c.from !== id && c.to !== id);
  }
  /* 화면에 필요한 것만 내보낸다: 날마다의 기록은 빼고 오늘과 이번 주 합계만 */
  board(room, me, day, now) {
    const mon = monday(day), today = room.cheers.filter((c) => c.day === day);
    return {
      code: room.code, me: me.id, host: room.members[0] === me, closed: !!room.closed, full: room.members.length >= MAX, now,
      members: room.members.map((m) => ({
        id: m.id, nick: m.nick, today: m.days[day] || 0,
        week: Object.entries(m.days).reduce((n, [d, x]) => n + (d >= mon && d <= day ? x : 0), 0),
        ...(m.until > now - 6 * 3600000 ? { on: m.on, until: m.until } : {}),
      })),
      got: today.filter((c) => c.to === me.id).map((c) => ({ from: c.from, kind: c.kind, at: c.at })),
      sent: Object.fromEntries(today.filter((c) => c.from === me.id).map((c) => [c.to, c.kind])),
    };
  }
  /* 석 달 동안 아무도 오지 않은 모임은 지운다 */
  async alarm() {
    const room = await this.store.get('room'), now = Date.now();
    if (room && room.seen > now - IDLE) return this.store.setAlarm(room.seen + IDLE);
    await this.store.deleteAll();
  }
}
