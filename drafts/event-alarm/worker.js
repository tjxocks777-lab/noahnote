// 일정 알람 시험판 (v20261230-H). 쓰는 앱(noahnote)과 저장 공간, 알림 열쇠, 비밀 키를 함께 쓰지 않는다. 앱 파일은 정해진 커밋에서 처음 한 번만 받아 둔다.
import { DurableObject } from 'cloudflare:workers';
import { onRequest as push } from '../../functions/api/push.js';
import { onRequest as alarm, StudyAlarm } from '../../functions/api/alarm.js';
export { StudyAlarm };
const C = '__COMMIT__', SRC = ['https://cdn.jsdelivr.net/gh/tjxocks777-lab/noahnote@' + C + '/', 'https://raw.githubusercontent.com/tjxocks777-lab/noahnote/' + C + '/'];
const NAME = /^[\w-][\w.-]*\.(js|mjs|css|png|jpg|webp|icc|webmanifest|html|mp3|json)$/;
const TYPE = { js: 'text/javascript; charset=utf-8', mjs: 'application/javascript', css: 'text/css; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', icc: 'application/octet-stream', webmanifest: 'application/manifest+json', html: 'text/html; charset=utf-8', mp3: 'audio/mpeg', json: 'application/json' };
// 파일을 저장하지 않고 알림만 받는 서비스워커. 받는 부분은 앱의 sw.js 와 같다.
const SW = `const shellURL=p=>new URL(p,self.registration.scope);
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{};}catch(_){}
 e.waitUntil(self.registration.showNotification(d.title||'NOAH NOTE',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||'noah-review',...(d.alarm?{requireInteraction:true,vibrate:[300,150,300,150,300]}:{}),data:{url:d.url||'./'}}));});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=shellURL(e.notification.data?.url||'./'),to=u.origin===shellURL('./').origin?u.href:'./';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs)if('focus' in c){c.postMessage({type:'noah-open',url:to});return c.focus();}return self.clients.openWindow(to);}));});`;
export class Files extends DurableObject {
  constructor(c, e) { super(c, e); this.sql = c.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS f(n TEXT,i INTEGER,b BLOB,PRIMARY KEY(n,i))'); }
  async fetch(r) {
    const n = new URL(r.url).pathname.slice(1); let p = this.sql.exec('SELECT b FROM f WHERE n=? ORDER BY i', n).toArray().map((x) => x.b);
    if (!p.length) {
      let g; for (let k = 0; k < 6; k++) { g = await fetch(SRC[k % 2] + (n === 'seed.js' ? 'drafts/event-alarm/' : '') + n); if (g.ok) break; await new Promise((r) => setTimeout(r, 250 * (k + 1))); }
      if (!g.ok) return new Response(null, { status: g.status === 404 ? 404 : 502 });
      const a = await g.arrayBuffer(); for (let i = 0; i * 1e6 < a.byteLength; i++) p.push(a.slice(i * 1e6, (i + 1) * 1e6));
      this.ctx.storage.transactionSync(() => p.forEach((b, i) => this.sql.exec('INSERT OR REPLACE INTO f VALUES(?,?,?)', n, i, b)));
    }
    return new Response(new Blob(p));
  }
}
export default { async fetch(request, env, ctx) {
  const p = new URL(request.url).pathname, api = { '/api/push': push, '/api/alarm': alarm }[p];
  if (api) { try { return await api({ request, env, ctx }); } catch (e) { console.error(e); return Response.json({ error: '시험판 서버 오류' }, { status: 500 }); } }
  if (p.startsWith('/api')) return Response.json({ error: '시험판에서는 쓸 수 없어요.' }, { status: 503 });
  if (p === '/again') return new Response(null, { status: 302, headers: { Location: '/', 'Clear-Site-Data': '"storage"', 'Cache-Control': 'no-store' } });
  if (p === '/sw.js') return new Response(SW, { headers: { 'Content-Type': TYPE.js, 'Cache-Control': 'no-cache' } });
  const key = p.slice(1) || 'index.html'; if (!NAME.test(key)) return new Response(null, { status: 404 });
  const f = await env.FILES.get(env.FILES.idFromName('1:' + C)).fetch('https://f/' + key); if (!f.ok) return new Response(null, { status: f.status });
  const h = { 'Content-Type': TYPE[key.split('.').pop()], 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex', 'X-Files': C.slice(0, 7) };
  if (key === 'manifest.webmanifest') { const m = await f.json(); return new Response(JSON.stringify({ ...m, name: '일정 알람 시험판', short_name: '일정 알람 시험판', shortcuts: undefined, share_target: undefined }), { headers: h }); }
  if (key === 'index.html') { const t = await f.text(), i = t.lastIndexOf('</body>'); return new Response(t.slice(0, i) + '<script src="seed.js"></script>' + t.slice(i), { headers: h }); }
  return new Response(f.body, { headers: h });
} };
