// Cloudflare Worker 진입점. 정적 파일(앱 화면)은 Cloudflare 가 직접 내주고, /api/* 요청만 이 코드로 들어온다.
// 각 기능은 functions/api/*.js 의 핸들러를 그대로 쓴다.
import { onRequest as study } from '../functions/api/study.js';
import { onRequest as vault } from '../functions/api/vault.js';
import { onRequest as sync } from '../functions/api/sync.js';
import { onRequest as scan } from '../functions/api/scan.js';
import { onRequest as group } from '../functions/api/group.js';
import { onRequest as push } from '../functions/api/push.js';
import { onRequest as pushRun } from '../functions/api/push-run.js';
import { j } from '../functions/_lib/kv.js';
import { runDue } from '../functions/_lib/push-lib.js';
import { onRequest as beta, AIQuotaLedger } from '../functions/api/beta.js';
import { onRequest as alarm, StudyAlarm } from '../functions/api/alarm.js';
import { onRequest as account } from '../functions/api/account.js';
import { onTalk, onVoice, onListen, NoahShelf } from '../functions/api/noah.js';
import { onRequest as apply, TesterApply } from '../functions/api/apply.js';
import { onRequest as friends, StudyRoom } from '../functions/api/friends.js';
export { AIQuotaLedger, StudyAlarm, TesterApply, NoahShelf, StudyRoom };
import { RELEASE } from './release.js';

const ROUTES = { '/api/beta':beta, '/api/study':study, '/api/vault': vault, '/api/sync': sync, '/api/scan': scan, '/api/group': group, '/api/push': push, '/api/push-run': pushRun, '/api/alarm': alarm, '/api/apply': apply, '/api/account': account, '/api/noah': onTalk, '/api/noah-voice': onVoice, '/api/noah-listen': onListen, '/api/friends': friends };

/* 앱 화면(/ 과 /index.html)은 캐시에 남으면 배포해도 옛 화면이 계속 나온다.
   _headers 는 요청 경로로 매칭돼서 "/" 에는 규칙이 안 붙었고, 실제로 그 문제가 났다.
   여기서 직접 no-store 를 붙여 두면 경로와 상관없이 항상 최신이 나간다.
   (wrangler.jsonc 의 run_worker_first 에 "/" 와 "/index.html" 이 함께 들어가야 이 코드로 들어온다) */
const SHELL = new Set(['/', '/index.html']);
// The invitation route bypasses the immutable root PWA cache even on older
// installed workers. Same origin: storage and invite entitlements are unchanged.
const INVITE_ASSETS = new Set(['ark-chart.webp','ark-core.js','ark-harbor-core.js','ark-harbor.css','ark-harbor.js','ark-ocean.webp','ark.css','ark.js','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','noah-exam-safe.js','noah-friends.css','noah-listen.css','noah-listen.png','noah-visit.js','noah-visit.css','noah-listen.js','noah-friends.js','noah-word.js','noah-learning-records.js','noah-ocr-review.js','noah-pdf-quick.js','noah-pdf-session.js','noah-planner-core.js','noah-pro-core.js','noah-pro.css','noah-pro.js','noah-review-priority.js','noah-studio-backup.js','noah-studio-core.js','noah-studio.css','noah-studio.js','noah-tools.css','noah-tutor-evidence.js','noah-variant-core.js','noah-viewport.css','noah-viewport.js','noah-white.css','noah-xlsx.js','noah-atelier.css','noah-atelier.js','noah-cover.css','noah-cover.js','noah-cover-art.js','noah-kind.css','noah-kind.js','noah-simple.css','noah-simple.js','noah-paper.css','noah-motion.css','noah-rule.css','noah-paper.js','noah-paper-grid.webp','noah-paper-ten.webp','noah-paper-ring.webp','noah-face.webp','noah-sfx.js','noah-sfx-page1.mp3','noah-sfx-page2.mp3','noah-sfx-card.mp3','noah-sfx-pen.mp3','noah-sfx-drop.mp3','noah-sfx-paste.mp3','noah-sfx-ok.mp3','noah-sfx-no.mp3','noah-sfx-bell.mp3','pdf-engine-5.6.205.mjs','pdf-resources-5.6.205-0.mjs','pdf-resources-5.6.205-1.mjs','pdf-resources-5.6.205-2.mjs','pdf-resources-5.6.205-3.mjs','pdf-resources-5.6.205-4.mjs','pdf-resources-5.6.205.mjs','pdf-worker-5.6.205.mjs','openjpeg_nowasm_fallback.js','CGATS001Compat-v2-micro.icc']);
async function inviteEntry(request, env, path) {
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  if(path==='/start')return new Response(null,{status:308,headers:{Location:'/start/'+new URL(request.url).search,'Cache-Control':'no-store'}});
  const key=path.slice('/start/'.length);
  // 아이폰 사파리가 홈 화면에 넣을 때만 읽는 설치 정보. 앱이 처음 여는 주소에 초대를 적어 저장 공간이 다른 앱까지 데려간다 (v20261226-A)
  const invite=new URL(request.url).searchParams.get('i');
  if(key==='manifest.webmanifest'&&/^[a-f0-9]{64}$/.test(invite||'')){
    const base=await env.ASSETS.fetch(new Request(new URL('/manifest.webmanifest',request.url)));
    if(!base.ok)return new Response(null,{status:502});
    const m=await base.json(),root=p=>'/'+p.replace(/^\.?\//,'');
    delete m.share_target;
    const body={...m,id:'/',scope:'/',start_url:'/#beta='+invite,icons:m.icons.map(x=>({...x,src:root(x.src)})),shortcuts:m.shortcuts.map(x=>({...x,url:root(x.url),icons:x.icons.map(y=>({...y,src:root(y.src)}))}))};
    return new Response(JSON.stringify(body),{headers:{'Content-Type':'application/manifest+json','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
  }
  if(key==='manifest.webmanifest')return new Response(null,{status:307,headers:{Location:'/manifest.webmanifest','Cache-Control':'no-store'}});
  if(key && !INVITE_ASSETS.has(key))return new Response(null,{status:404});
  const url=new URL(request.url);url.pathname=key?'/'+key:'/';url.search='';
  const asset=await env.ASSETS.fetch(new Request(url,request));
  const out=new Response(asset.body,asset);
  out.headers.set('Cache-Control','no-store, must-revalidate');
  out.headers.set('Referrer-Policy','no-referrer');
  if(!key)out.headers.set('X-Noah-Build',RELEASE.build);
  return out;
}


export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if(path==='/start'||path.startsWith('/start/'))return inviteEntry(request,env,path);
    // Read-only version marker; never accesses user data or environment bindings.
    if (path === '/api/health') {
      if (request.method !== 'GET') return new Response(JSON.stringify({error:'method not allowed'}), {status:405, headers:{'Content-Type':'application/json','Cache-Control':'no-store','Allow':'GET'}});
      return j(RELEASE);
    }
    const h = Object.hasOwn(ROUTES,path)?ROUTES[path]:null;
    if (!h) {
      if (path === '/api' || path.startsWith('/api/')) return j({ error: '지원하지 않는 API 경로예요.' }, 404);
      // Cloudflare's default HTML handling canonicalizes /index.html to /.
      // Both URLs are pinned in the offline shell, so resolve the alias internally
      // for safe reads instead of returning a redirect to release verification.
      let assetRequest = request;
      if (path === '/index.html' && (request.method === 'GET' || request.method === 'HEAD')) {
        const canonical = new URL(request.url);
        canonical.pathname = '/';
        assetRequest = new Request(canonical, request);
      }
      const res = await env.ASSETS.fetch(assetRequest);
      if (!SHELL.has(path)) return res;
      const out = new Response(res.body, res);
      out.headers.set('Cache-Control', 'no-store, must-revalidate');
      out.headers.set('X-Noah-Build',RELEASE.build);
      return out;
    }
    try { return await h({ request, env, ctx }); }
    catch (_) { return j({ error: '서버 요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, 500); }
  },
  // 매 시간 7분: 알림 시각이 된 사용자에게 복습 알림을 보낸다 (wrangler.jsonc 의 triggers.crons)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runDue(env, event.scheduledTime || Date.now(), ''));
  },
};
