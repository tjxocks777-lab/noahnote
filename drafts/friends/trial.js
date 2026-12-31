// 시험판에만 있는 예시 친구 둘 (v20261231-C). 혼자 눌러 봐도 함께하는 모습이 보이고, 도장을 찍어 주면 도장으로 답한다.
import { StudyRoom } from '../../functions/api/friends.js';
const MIN = 60000, BOTS = [['b0'.repeat(6), '민지', 40, 95, 25], ['b1'.repeat(6), '준호', 80, 150, 0]];
export class TrialRoom extends StudyRoom {
  async fetch(request) {
    const url = request.url, op = new URL(url).pathname.slice(1), text = await request.text(), p = JSON.parse(text), now = Date.now();
    const again = (o, b) => super.fetch(new Request('https://room.internal/' + o, { method: 'POST', body: JSON.stringify(b) }));
    const room = op === 'create' ? null : await this.store.get('room');
    if (room && p.day) {
      for (const [id, , today, past, on] of BOTS) {
        const m = room.members.find((x) => x.id === id); if (!m) continue;
        const y = new Date(Date.parse(p.day) - 86400000).toISOString().slice(0, 10);
        m.days = { [y]: past, [p.day]: today };
        if (on && !(m.until > now)) { m.on = now - on * MIN; m.until = now + 90 * MIN; }
        for (const c of room.cheers.filter((c) => c.to === id && c.day === p.day && c.at < now - 3000))
          if (!room.cheers.some((x) => x.from === id && x.to === c.from && x.day === p.day)) room.cheers.push({ from: id, to: c.from, day: p.day, kind: id === BOTS[0][0] ? 3 : 0, at: now });
      }
      await this.store.put('room', room);
    }
    const r = await again(op, p);
    if (op !== 'create' || !r.ok) return r;
    const made = await this.store.get('room');
    for (const [id, nick] of BOTS) made.members.push({ id, key: id, nick, days: {} });
    made.cheers.push({ from: BOTS[0][0], to: made.members[0].id, day: p.day, kind: 0, at: now });
    await this.store.put('room', made);
    return this.fetch(new Request('https://room.internal/name', { method: 'POST', body: text }));
  }
}
