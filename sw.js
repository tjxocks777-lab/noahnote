/* NOAH NOTE 서비스워커 — 앱 껍데기를 저장해 두어 오프라인에서도 열리게 함 */
const BUILD = '20261221-INT102-PROBLEM-FOLIO';
// Every release must use its own cache: never stage new files into the active release.
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png','noah-tools.css','ark.css','ark-core.js','ark.js','ark-harbor.css','ark-harbor-core.js','ark-harbor.js','noah-pro-core.js','noah-exam-safe.js','noah-pdf-quick.js','noah-ocr-review.js','noah-variant-core.js','noah-planner-core.js','noah-tutor-evidence.js','noah-review-priority.js','noah-pro.js','noah-pro.css','noah-white.css','noah-studio.css','noah-studio-core.js','noah-studio.js','noah-studio-backup.js','noah-pdf-session.js','noah-learning-records.js','noah-xlsx.js','noah-viewport.css','noah-viewport.js','ark-chart.webp','ark-ocean.webp','noah-atelier.css','noah-atelier.js'];
// RELEASE_HASHES_BEGIN
const RELEASE_HASHES = Object.freeze({
  "./": "ff9673b2063f7577ff74b3ec3d7250b9348c89e3b3d6c3cc7578ff7ea6811605",
  "index.html": "ff9673b2063f7577ff74b3ec3d7250b9348c89e3b3d6c3cc7578ff7ea6811605",
  "manifest.webmanifest": "6f2ecc3aa69960741cd7cb0bd27d29a74d5647ae7447f20c8256fb17216c9ade",
  "icon-192.png": "2ea8f8817c7676321589d5bb10c94ca16e13978901f26e6d84cd42a92c819bba",
  "icon-512.png": "ceb0dd950cd8731d171ad6b2f2ffe3e42146c036d237051342f7c01752f3540f",
  "icon-180.png": "e390900c21b84db6f207feef7f06de55794fffedf58d34bdfac1a554466ae9c0",
  "noah-tools.css": "a94fb3fc7dcf75c858fd2162a9b64614ce29523a87c66b1c4aaa95fc3d5043d3",
  "ark.css": "31087fc23ab27240688e4e79d2a5684070cb5dd8c4a8dc2aae69b872379c5943",
  "ark-core.js": "b97d54d686264a41cb6eca92181db31acbaf5ed351d9caa6e05cb23b4d1bc8e3",
  "ark.js": "77c8758fe75ce59ee81e6e81fc430282171e40beab2a69c3ebaa13d08a754b43",
  "ark-harbor.css": "1edc7b6ef6ce786d661d6788542826836239645ac3216effff5a5dde516a9967",
  "ark-harbor-core.js": "55955adb98bd50a79319d8623f0f247349e1cd418f962e7ee3b5283ac7afb31e",
  "ark-harbor.js": "54142007942cae17941178715bce37d9150b401877c8b47f93acbc4967da77bc",
  "noah-pro-core.js": "b3ad930b1a1be20c9833f76a5b8cb7e67e4b53320685974c776d1209ef166f64",
  "noah-exam-safe.js": "d305839c5bcf675da50e8595ba2d10c6329392c8672e5a292950ee35fc7b0231",
  "noah-pdf-quick.js": "32da71e0dbc8327a843085651906262e354a055c84d9d28dbe82b6b0cedab236",
  "noah-ocr-review.js": "5125f5f6535e835af590881b8e9ebebb1484a6b67c2a1b12cf0c4d699efff8f0",
  "noah-variant-core.js": "860a658024229a56fe9652351d7f750dafc3d0fcc64a79cf0e768de5cc370d25",
  "noah-planner-core.js": "25cd86ab36321a33f346a6afa8a2f2316190e56b8b64822cff18d8192bb5fc8b",
  "noah-tutor-evidence.js": "4af43028d9e626ad021e347c007796cf2d37a8e929a9a2cd0ade65ee42f30229",
  "noah-review-priority.js": "1d744379b62ce6bc89f439dfd60c9a62d4c1678b478c64e4a70e9577af66c2e7",
  "noah-pro.js": "3b676abf8229ece69077dc7d1debdfdbd3c8fbaf7ebb12ef6538dc0a15ac031c",
  "noah-pro.css": "faa4d990097d4b328f1f77f3fef670c3fb8b0fe155196de2cd33fbceec3bbf5a",
  "noah-white.css": "ff48f55521370e35c21cd840e0266e3ce989caf7f1cc7747b94718d5e1ab8f10",
  "noah-studio.css": "9638cecfa6bd4ecc549cdb588a1f2fd4114bf8031311dd981f2e1ad64790dbca",
  "noah-studio-core.js": "f508af3f9cc71a62dfd054b5604b13f832cedd6a41e829b914759066b6e8fc29",
  "noah-studio.js": "09c9d4344f252cb845a095fe7bdb69f4c5878602fcd50608ad109965448d9935",
  "noah-studio-backup.js": "9368b4b228d3ade562d81d344b0e01b10f43811e3f3ee5fe6a849aea60fa18cc",
  "noah-pdf-session.js": "da0d1247161f62b5d1540e9471a5d70b3feb76cf37f51a18447347affd74b21d",
  "noah-learning-records.js": "ca764f8688e9ad776b1a157e97527d19b512bde3864e9bb77dd971975b75cebe",
  "noah-xlsx.js": "da911625845b78753f6e728f357e7a8b854a9ae4f3e54e3ba3575436a4f3618f",
  "noah-viewport.css": "9f5a6529bf6a09a0dc44225391675abcc9c55e92830a9724eddbbc51b4e4c95e",
  "noah-viewport.js": "d7c17573f577a16b9cd6e1ec17efb639b4cfa70a9c5895c1240ed19a610397a5",
  "ark-chart.webp": "9bfd5a498a6add2e12f59d1d8efaac2c153d45e9e2067b410bfaa6af6e64960f",
  "ark-ocean.webp": "f320c2fbd374dfb9c13c3dc3dcc643e78b68987670728c498d6724fbc2aca486",
  "noah-atelier.css": "41796e1e8b65323211ca6aebe560b576046b0fde813f9eba4528e48c61668bd8",
  "noah-atelier.js": "ccca603d14472919a1c2229122a9f7b363fc8c25a56e5937f5bb787fc397d15d"
});
const RELEASE_ID = "7cb670adc8e9d1e0"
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
  if(path.endsWith('.js')) return /^(?:text|application)\/(?:x-)?(?:java|ecma)script$/.test(type);
  if(path.endsWith('.css')) return type==='text/css';
  if(path.endsWith('.webmanifest')) return type==='application/manifest+json'||type==='application/json';
  if(path.endsWith('.png')) return type==='image/png';
  if(path.endsWith('.webp')) return type==='image/webp';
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
/* 복습 알림 */
self.addEventListener('push', e => {
  let d = {}; try{ d = e.data ? e.data.json() : {}; }catch(_){}
  e.waitUntil(self.registration.showNotification(d.title || 'NOAH NOTE', { body: d.body || '오늘 복습할 시간이에요', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'noah-review', data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for(const c of cs){ if('focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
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
