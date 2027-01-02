/* NOAH NOTE 서비스워커 — 앱 껍데기를 저장해 두어 오프라인에서도 열리게 함 */
const BUILD = '20270102-INT296-IOS-WIDGET';
// Every release must use its own cache: never stage new files into the active release.
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png','icon-maskable-512.png','noah-friends.js','noah-friends.css','noah-listen.js','noah-listen.css','noah-listen.png','noah-visit.js','noah-visit.css','noah-tools.css','ark.css','ark-core.js','ark.js','ark-harbor.css','ark-harbor-core.js','ark-harbor.js','noah-pro-core.js','noah-exam-safe.js','noah-pdf-quick.js','noah-ocr-review.js','noah-variant-core.js','noah-planner-core.js','noah-tutor-evidence.js','noah-review-priority.js','noah-pro.js','noah-pro.css','noah-white.css','noah-studio.css','noah-studio-core.js','noah-studio.js','noah-studio-backup.js','noah-pdf-session.js','noah-learning-records.js','noah-xlsx.js','noah-viewport.css','noah-viewport.js','ark-chart.webp','ark-ocean.webp','noah-atelier.css','noah-atelier.js','noah-cover.css','noah-cover.js','noah-cover-art.js','noah-kind.css','noah-kind.js','noah-simple.css','noah-word.js','noah-simple.js','noah-paper.css','noah-motion.css','noah-rule.css','noah-paper.js','noah-paper-grid.webp','noah-paper-ten.webp','noah-paper-ring.webp','noah-face.webp','noah-sfx.js','noah-sfx-page1.mp3','noah-sfx-page2.mp3','noah-sfx-card.mp3','noah-sfx-pen.mp3','noah-sfx-drop.mp3','noah-sfx-paste.mp3','noah-sfx-ok.mp3','noah-sfx-no.mp3','noah-sfx-bell.mp3','pdf-engine-5.6.205.mjs','pdf-resources-5.6.205-0.mjs','pdf-resources-5.6.205-1.mjs','pdf-resources-5.6.205-2.mjs','pdf-resources-5.6.205-3.mjs','pdf-resources-5.6.205-4.mjs','pdf-resources-5.6.205.mjs','pdf-worker-5.6.205.mjs','openjpeg_nowasm_fallback.js','CGATS001Compat-v2-micro.icc'];
// RELEASE_HASHES_BEGIN
const RELEASE_HASHES = Object.freeze({
  "./": "5b0f38582de1fac547b24902c56eb05ec171019b4b090da52419423d6da5d909",
  "index.html": "5b0f38582de1fac547b24902c56eb05ec171019b4b090da52419423d6da5d909",
  "manifest.webmanifest": "decfa788b657374509322742b026a1518c096a9e726b26fd73ac1142d8ce156e",
  "icon-192.png": "8b4040592b3c3ac3bde0d2f9bfeb8f2259da207d55a67e57d1900d2da958a54e",
  "icon-512.png": "a75bd8e9c04866cb78c481d5a9166c6b4740e1db74ecea52348d673b01cd25ca",
  "icon-180.png": "0a2843fde5e5996d2aceba3cd98b7da126363486949e9035d394ac3f352abd87",
  "icon-maskable-512.png": "d32ba80ee9bed8c1c74f1bc20771b39c4974527f33955fb774f0fec6e8025de1",
  "noah-friends.js": "a9faf97f4216ba3de39848613408c7767b62f219191ec9e422d4ac5a197df3ec",
  "noah-friends.css": "4472f99248a22ea7f1f1b61e2b70398c763bfc449da0185adc20bb1179638b88",
  "noah-listen.js": "0d8a56f5b3a27b9f49e5052baa8818c9664fe2de89e306cae4d2546ecdd835f4",
  "noah-listen.css": "675d5e4b1602762ab3d3f875a07e9186bccfe95cfff94010a4e6031ed035ff53",
  "noah-listen.png": "f0782feb4cf4f49684a7ecc978626deb33b1ba7484570701b73cda8169ba69e2",
  "noah-visit.js": "3e5740c0f69d96b2b557cadedbab8b10617953661cc05b6335e858a955c20980",
  "noah-visit.css": "25a5e60056e6d8527fbf62d46abfdd24cae8b4ef212d7078804a2cea57408590",
  "noah-tools.css": "5479625633b9222fe9b6d8d8a5f39c316e2351469aac0189dadba5622cc2f056",
  "ark.css": "6f449be17f9ec6b78a46d8d5c6c83ccca813141e9fd2023134c3aa7b397449fe",
  "ark-core.js": "f898e7b9d6896f34e7c7b440801d174d3120bf61832f0e42f0ff9eb91db15389",
  "ark.js": "0575c5a5d6218ebaaffb5f50cb7389b8af461b06e5ad095e0506a1568c6d7899",
  "ark-harbor.css": "1edc7b6ef6ce786d661d6788542826836239645ac3216effff5a5dde516a9967",
  "ark-harbor-core.js": "1df88410074763dcf09812327c2d894998d66c4f2d15f43aea17a1179279d305",
  "ark-harbor.js": "d8ceca4a00ad0c121e632bd305c2abff69412a4c3527b2f769b4f9ac6162bd99",
  "noah-pro-core.js": "b3ad930b1a1be20c9833f76a5b8cb7e67e4b53320685974c776d1209ef166f64",
  "noah-exam-safe.js": "5a9d8f430ac12210c5027b6a9528728b3f4d29ee474500f950f83d4a7a66c7bf",
  "noah-pdf-quick.js": "4ce0abdcd7edb2880b243631aaa0a37f18b84033998b6a64d17f37137d1b6603",
  "noah-ocr-review.js": "d93167569dfa296a1431bf8620eef483a2d38524e2f50aaf05a99f238035d275",
  "noah-variant-core.js": "8126d8a3b85788e51ec51fc17b6e737488d3e39f508812303c824cb59c473c16",
  "noah-planner-core.js": "a4f09b1e85c5849878576633f87754ef8876a36c2857b79dd3354510b2b406af",
  "noah-tutor-evidence.js": "d811fb6e52986f414c7583b89d34c053bc5761e2bfc0c572cd757404d73bb7d1",
  "noah-review-priority.js": "ca1e679309ffaaa6a65f82ae58ce694f5ae8732bac693c1c4d4d219d23f785a2",
  "noah-pro.js": "0cab824ba9cfa6756770c49e90506581b7840f3598807e51aecdbad6506d65fc",
  "noah-pro.css": "faa4d990097d4b328f1f77f3fef670c3fb8b0fe155196de2cd33fbceec3bbf5a",
  "noah-white.css": "ff48f55521370e35c21cd840e0266e3ce989caf7f1cc7747b94718d5e1ab8f10",
  "noah-studio.css": "d2f011002858aed03f67be92936f53978d9ed2b082d916baccf263cca04aeeb0",
  "noah-studio-core.js": "b260f9e9252d37c5dd2b4b7c2a3003da96381441de76d5ef127e1540cead4304",
  "noah-studio.js": "70026810fd55662c493a3a32569e796f4e0852077439f5b097235d700303a0b0",
  "noah-studio-backup.js": "8ff1f10df276e25e6f92d45dc9229f09b4b0d292bdceab5e1a93cb71aecbbe07",
  "noah-pdf-session.js": "da0d1247161f62b5d1540e9471a5d70b3feb76cf37f51a18447347affd74b21d",
  "noah-learning-records.js": "ca764f8688e9ad776b1a157e97527d19b512bde3864e9bb77dd971975b75cebe",
  "noah-xlsx.js": "da911625845b78753f6e728f357e7a8b854a9ae4f3e54e3ba3575436a4f3618f",
  "noah-viewport.css": "4ec166d0b25a52a0961277e55af835b45badae872077c60726f5a679ec48b9e1",
  "noah-viewport.js": "647bb6bf6622032ebdb710fd4b72ff7302c4420115c9e1af3494daf1856a914b",
  "ark-chart.webp": "9bfd5a498a6add2e12f59d1d8efaac2c153d45e9e2067b410bfaa6af6e64960f",
  "ark-ocean.webp": "f320c2fbd374dfb9c13c3dc3dcc643e78b68987670728c498d6724fbc2aca486",
  "noah-atelier.css": "5dd62fafdca0620bd46414a3fe3ff05da54b9bf13b120620830077a2d8629c52",
  "noah-atelier.js": "81a7e4324712be49cfe1433a366f33e0b4f60737154035b3089e7bec4aa4fe82",
  "noah-cover.css": "8fd11816968f10663f8e106d2ec166a0d88aa8fd24c0ed2e98b5429de7c9dc0b",
  "noah-cover.js": "054fe42fc12281f83b78fbac24d046ea7731519f656ff06d025accfc532d74e4",
  "noah-cover-art.js": "265112923b96f66d32dee9ce2a45e517bf016cedb74aa17f305d15719109a54c",
  "noah-kind.css": "551473e8c43e2ee9c99467cf605b107991ff48e694ee08af3434253d945daa61",
  "noah-kind.js": "920784e8842795e43edc520921517ab18b865e9d8013a9745d0c5d6ec122832d",
  "noah-simple.css": "2719fc7c47b30fd4b459a5753111c338728aee90455f04f66365ce87338150e5",
  "noah-word.js": "feda6ec310a3fbf5a8b76ba6f1b3609678514f9b16857201eb76b1acced893da",
  "noah-simple.js": "3e2c8c310e6b2f90e6a5b57e94f460732fe8e0ac4874dda3673663c6a4a0984c",
  "noah-paper.css": "7d3a2670d88521ade8c6eb30070a224987c19f60ade6328359f8a5eac2f1d515",
  "noah-motion.css": "c20fca1a43d1076d520b31607f1d6c6356dd4d00ed9a965f1f720e4a3ee4b9f1",
  "noah-rule.css": "72ffcf42f1fe0b724cd8032014da291d8d86e88cf0810e8aa001112e0d74167f",
  "noah-paper.js": "2119a05ee3d0edff1547d789617ce6f079d53c5d40c758f6a72cfaaade4b938f",
  "noah-paper-grid.webp": "bbac056a2a51ee089fbee7998ca8f21f141fa7d0d03a157f749be3345273100e",
  "noah-paper-ten.webp": "a9bc7ec48b9c9e3855e963a3c0ed7afab6ca2e1ec8a993855ef080a9ecf896b4",
  "noah-paper-ring.webp": "cb0ad077d94b4e70e7d13977a6b0e1c1d183c658f8e67d83af9c666ca1c6487d",
  "noah-face.webp": "df354f67b5a4d20beb5590fe374cc8d7226c0950ecb67dd657c963c13e59af65",
  "noah-sfx.js": "80241f62501f28f729c80249f6817bff865a67df00aa0b9d91b9e627c8812ced",
  "noah-sfx-page1.mp3": "ac8a5a9e98e76db6770ce42f98ff996cdf54fa19aee0930b183d2ad8ec8a7ba7",
  "noah-sfx-page2.mp3": "1f60a1c8c94793560ff89d1e5ce1785e5f3439e812ac70b627513800685ffb58",
  "noah-sfx-card.mp3": "717ea1c32d30faba4da6e9699db5cebd042c797aa065c8efa0c710503571dea4",
  "noah-sfx-pen.mp3": "37f790bb17f9f77b3ec52f56417d3b5a009513ae00e18fdea5219804313e9cf0",
  "noah-sfx-drop.mp3": "7e4e42ea08695c08b021533f32aa6459424156419093f8c07f303c4935146704",
  "noah-sfx-paste.mp3": "df5b59156d4ae5a7d70a2f12b12f13cbfbffe6605122a618f38e859aac881f24",
  "noah-sfx-ok.mp3": "96ef9ee4c51e5514d9c11078bf266a5bf7650a9fe820c514a8b46b42656c35fd",
  "noah-sfx-no.mp3": "78e27f6926b45e30fe9ffcef2f2b4a1be029e9f4a246ad688646d99eeb3edb2c",
  "noah-sfx-bell.mp3": "7cc1dfdd8b44cf752af5d62d277349ecd77ec31b2dade7e674496c1addde0626",
  "pdf-engine-5.6.205.mjs": "0d29c4871eff0b72f3896825f2673ddf7dfbccf815a7095a5d14f5aa68fab0e5",
  "pdf-resources-5.6.205-0.mjs": "256d3e2268ce7cea398ee749637cd986c413f2d128ceef2d612524e90b33e010",
  "pdf-resources-5.6.205-1.mjs": "03d2eddaaa22c25ba5ba3c5c05beaaad7ff2e8c68f19acfdac2cf4a3c6939a77",
  "pdf-resources-5.6.205-2.mjs": "8042c6a4c495de2b33a1eb99799426202c037ea483299fb811b3823c7e8449b8",
  "pdf-resources-5.6.205-3.mjs": "e6e00957eebf8902ac6fc0be16205d8b686a107345aee53188618f2c4b3cf58d",
  "pdf-resources-5.6.205-4.mjs": "87154bb79dbaf3db790d36fc59d74b774cb3a0a32a161c3749a5fc681b650260",
  "pdf-resources-5.6.205.mjs": "21a56eea4ed6aebb8bb72756ed538652b30535b719499094126984d31cc83e04",
  "pdf-worker-5.6.205.mjs": "7fc442c268d107d656755252cf38c422a88e825b7f0caaac6a5f58364dff4179",
  "openjpeg_nowasm_fallback.js": "07c3c3361827308741bc31c561b59e705ebb4d1e8efb84e4d24884e230dbb894",
  "CGATS001Compat-v2-micro.icc": "73e1ba37d2bad5bab2a964f40a9eed96209666efc067c3322626214bbef234a0"
});
const RELEASE_ID = "37ee229682805a45"
// RELEASE_HASHES_END
const VER = 'noah-note-ark-' + BUILD.toLowerCase() + '-' + RELEASE_ID + '-cache';
// Do not activate a partial shell or erase the last working offline cache.
const shellURL = path => new URL(path, self.registration.scope);
const shellPaths = new Set(SHELL.map(path => shellURL(path).pathname));
const appPaths = new Set(['./','index.html'].map(path => shellURL(path).pathname));
const appURL = shellURL('index.html').href;
const pathKeys = new Map(SHELL.map(p=>[shellURL(p).pathname,p]));
const marker = /id="app-ver">([^<]+)</;
async function validApp(response, expected){
  if(!response || !response.ok || response.redirected) return false;
  if(!/text\/html/i.test(response.headers.get('content-type')||'')) return false;
  try { const m=marker.exec(await response.clone().text()); return !!m && (!expected || m[1].trim()===expected); }
  catch (_) { return false; }
}
// A successful HTTP response can still be an HTML login/error page in place of JS/CSS.
function validAsset(response,path){
  if(!response || !response.ok || response.redirected) return false;
  const type=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  if(path.endsWith('.js')||path.endsWith('.mjs')) return /^(?:text|application)\/(?:x-)?(?:java|ecma)script$/.test(type);
  if(path.endsWith('.css')) return type==='text/css';
  if(path.endsWith('.webmanifest')) return type==='application/manifest+json'||type==='application/json';
  if(path.endsWith('.png')) return type==='image/png';
  if(path.endsWith('.webp')) return type==='image/webp';
  if(path.endsWith('.mp3')) return type==='audio/mpeg';
  if(path.endsWith('.icc')) return ['application/octet-stream','application/vnd.iccprofile','application/vnd.icc-profile','application/x-iccprofile'].includes(type);
  return false;
}
// Match actual bytes, not just a status code/MIME/build label. The expected
// digests are embedded in this worker, not fetched from a possibly newer release.
async function validRelease(response,path){
  const key=pathKeys.get(path);
  if(!key||!Object.prototype.hasOwnProperty.call(RELEASE_HASHES,key))return false;
  if(appPaths.has(path)?!await validApp(response,BUILD):!validAsset(response,path))return false;
  try{
    const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
    const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    return hex===RELEASE_HASHES[key];
  }catch(_){return false;}
}
self.addEventListener('install', e => {
  e.waitUntil((async()=>{
    const cache=await caches.open(VER);
    await cache.addAll(SHELL.map(path=>new Request(shellURL(path), {cache:'reload'})));
    for(const path of SHELL){
      const url=shellURL(path);
      if(!await validRelease(await cache.match(url.href),url.pathname))throw Error('Offline shell integrity mismatch: '+path);
    }
    // Natural waiting lifecycle: existing controlled tabs keep their own code.
    // Never skipWaiting() into an older document or claim an uncontrolled tab.
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async()=>{
    const ks=await caches.keys();
    await Promise.all(ks.filter(k=>k!==VER&&(k.startsWith('noah-note-v')||k.startsWith('noah-note-ark-'))).map(k=>caches.delete(k)));
  })());
});
/* 다른 앱의 '공유' 메뉴로 보낸 사진·PDF·글을 받아 잠깐 보관했다가 앱으로 넘김 (안드로이드 설치 앱) */
async function handleShare(req){
  try{
    const fd=await req.formData(),payload=new FormData();
    for(const k of ['title','text','url']){const v=fd.get(k);if(typeof v==='string'&&v.trim())payload.append(k,v);}
    for(const f of fd.getAll('media'))if(typeof f!=='string')payload.append('media',f,f.name||'file');
    if(!Array.from(payload.keys()).length)throw Error('empty share');
    // One cache write commits the entire request. Never clear an earlier share to make room.
    const cache=await caches.open('noah-share-v2');
    const key=shellURL('shared-batch/'+crypto.randomUUID()).href;
    await cache.put(key,new Response(payload));
    return Response.redirect(new URL('./?share=1',self.registration.scope).href,303);
  }catch(_){
    return new Response('공유 자료를 보관하지 못했어요. 저장 공간을 확인하고 원래 앱에서 다시 공유해 주세요. 기존 공유 원본은 지우지 않았어요.',{status:503,headers:{'content-type':'text/plain;charset=utf-8'}});
  }
}
/* 복습 알림 · 공부 시작 알람 */
self.addEventListener('push', e => {
  let d = {}; try{ d = e.data ? e.data.json() : {}; }catch(_){}
  e.waitUntil(self.registration.showNotification(d.title || 'NOAH NOTE', { body: d.body || '오늘 복습할 시간이에요', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'noah-review', ...(d.alarm ? { requireInteraction: true, vibrate: [300, 150, 300, 150, 300] } : {}), data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  // 배너를 누르면 타이머나 복습이 바로 열린다. 열려 있는 앱은 새로 띄우지 않고 어디로 갈지만 알려 준다 (v20261225-AF)
  let to = './'; try{ const u = shellURL(e.notification.data?.url || './'); if(u.origin === shellURL('./').origin && appPaths.has(u.pathname)) to = u.href; }catch(_){}
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for(const c of cs){ if('focus' in c){ c.postMessage({ type: 'noah-open', url: to }); return c.focus(); } }
    return self.clients.openWindow(to);
  }));
});
async function serveShell(req, isApp){
  const cache=await caches.open(VER).catch(()=>null);
  const key=isApp?appURL:shellURL(pathKeys.get(new URL(req.url).pathname)).href;
  const path=new URL(req.url).pathname;
  const fallback=async()=>{try{
    const saved=cache?await cache.match(key):undefined;
    return await validRelease(saved,isApp?shellURL('index.html').pathname:path)?saved:undefined;
  }catch(_){return undefined;}};
  try{
    // The installed shell is an immutable offline snapshot. Do not mix later
    // HTML and JS/CSS into it while a different release is being installed.
    const response=await fetch(req,{cache:'no-cache'});
    const serverBuild=response.headers.get('X-Noah-Build');
    if(isApp&&serverBuild&&serverBuild!==BUILD&&/^\d{8}-INT\d+-[A-Z0-9-]+$/.test(serverBuild)&&await validApp(response,serverBuild)){
      const next=new URL(req.url);next.pathname=shellURL('start/').pathname;
      return Response.redirect(next.href,302);
    }
    const unexpected=response.ok&&!await validRelease(response,path);
    if(!response.ok||unexpected){const saved=await fallback();if(saved)return saved;
      if(unexpected)return new Response('Invalid app resource',{status:502,headers:{'content-type':'text/plain'}});
    }
    return response;
  }catch(error){const saved=await fallback();if(saved)return saved;throw error;}
}
self.addEventListener('fetch', e => {
  const req=e.request, url=new URL(req.url), scope=shellURL('./');
  // API, external resources, and any non-shell GET must not enter the app cache.
  if(url.origin!==scope.origin || !url.pathname.startsWith(scope.pathname))return;
  if(req.method==='POST'&&url.pathname===shellURL('share-target').pathname){e.respondWith(handleShare(req));return;}
  if(req.method!=='GET')return;
  // Only the non-navigation app version probe may read the newer HTML.
  if(req.mode!=='navigate'&&appPaths.has(url.pathname)&&url.searchParams.has('_v'))return;
  if(req.mode==='navigate'&&appPaths.has(url.pathname)){e.respondWith(serveShell(req,true));return;}
  if(req.mode==='navigate'||!shellPaths.has(url.pathname))return;
  e.respondWith(serveShell(req,false));
});
