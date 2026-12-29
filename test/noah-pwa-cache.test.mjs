import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {webcrypto,createHash} from 'node:crypto';
const code=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scope='https://example.test/';
const build=/const BUILD = '([^']+)'/.exec(code)[1];
const page=(v='future')=>new Response(`<html><span id="app-ver">${v}</span></html>`,{headers:{'Content-Type':'text/html'}});
const asset=(text='old JS')=>new Response(text,{headers:{'Content-Type':'application/javascript'}});
const shellType=url=>(url.endsWith('.js')||url.endsWith('.mjs'))?'application/javascript':url.endsWith('.icc')?'application/octet-stream':url.endsWith('.css')?'text/css':url.endsWith('.png')?'image/png':url.endsWith('.webp')?'image/webp':url.endsWith('.mp3')?'audio/mpeg':url.endsWith('.webmanifest')?'application/manifest+json':'text/html';
const realBytes=url=>fs.readFileSync(new URL('../'+(new URL(url).pathname.slice(1)||'index.html'),import.meta.url));
const real=url=>new Response(realBytes(url),{headers:{'Content-Type':shellType(url)}});
const currentCache='noah-note-ark-'+build.toLowerCase()+'-'+/const RELEASE_ID = "([^"]+)"/.exec(code)[1]+'-cache';
function setup({failInstall=false,wrongBuild=false,wrongRoot=false,badAsset=false,missingAsset=false,staleAsset=false,cacheUnavailable=false}={}){
 const events={},actions=[],entries=new Map([[scope+'index.html',real(scope+'index.html')],[scope+'noah-pro.js',real(scope+'noah-pro.js')]]);
 let network=async()=>page();
 const cache={async addAll(reqs){actions.push(['addAll',reqs.map(x=>x.url),reqs.every(x=>x.cache==='reload')]);if(failInstall)throw Error('missing asset');for(const r of reqs)entries.set(r.url,real(r.url));if(wrongBuild)entries.set(scope+'index.html',page('20261218-K'));if(wrongRoot)entries.set(scope,page('20261218-K'));if(badAsset)entries.set(scope+'noah-pro.js',page());if(missingAsset)entries.delete(scope+'ark-chart.webp');if(staleAsset)entries.set(scope+'noah-pro.js',asset());},async match(req){return entries.get(typeof req==='string'?req:req.url)?.clone();},async put(k,v){actions.push(['put',k]);entries.set(k,v);}};
 const caches={async open(k){actions.push(['open',k]);if(cacheUnavailable)throw Error('cache denied');return cache;},async keys(){return ['noah-note-ark-ac-mobile','noah-note-v-old','noah-share','noah-share-v2','other-app','noah-note-ark-int3-cache',currentCache];},async delete(k){actions.push(['delete',k]);return true;}};
 const self={registration:{scope},addEventListener(k,f){events[k]=f;},async skipWaiting(){actions.push(['skipWaiting']);},clients:{async claim(){actions.push(['claim']);}}};
 vm.runInNewContext(code,{self,caches,URL,Request,Response,crypto:webcrypto,fetch:(...a)=>network(...a)});
 return {actions,entries,setNet:f=>network=f,fire(k){let p;events[k]({waitUntil:x=>p=x});return p;},request(path,{method='GET',mode='cors'}={}){let p;events.fetch({request:{url:new URL(path,scope).href,method,mode},respondWith:x=>p=x});return p;}};
}
const sameJS=async res=>assert.equal(await res.text(),realBytes(scope+'noah-pro.js').toString());
const sameApp=async res=>assert.equal(await res.text(),html);
test('install validates all 71 release resources including offline images; waits naturally',async()=>{const a=setup();await a.fire('install');const add=a.actions.find(x=>x[0]==='addAll');assert.equal(add[1].length,71);assert.ok(add[1].includes(scope+'ark-chart.webp'));assert.ok(add[1].includes(scope+'ark-ocean.webp'));assert.ok(add[2]);assert.ok(!a.actions.some(x=>x[0]==='skipWaiting'));assert.ok(html.includes('id="app-ver">'+build+'<'));});
test('partial or stale install cannot skip waiting or delete the old cache',async()=>{for(const opts of [{failInstall:true},{wrongBuild:true}]){const a=setup(opts);await assert.rejects(a.fire('install'));assert.ok(!a.actions.some(x=>['skipWaiting','delete','claim'].includes(x[0])));}});
test('natural activation deletes only old app shell caches, never shared or unrelated data and does not claim clients',async()=>{const a=setup();await a.fire('activate');assert.deepEqual(a.actions.filter(x=>x[0]==='delete').map(x=>x[1]),['noah-note-ark-ac-mobile','noah-note-v-old','noah-note-ark-int3-cache']);assert.ok(!a.actions.some(x=>x[0]==='claim'));});
test('new HTML stays out of active release online and offline',async()=>{const a=setup();await sameApp(await a.request('/?quick=review',{mode:'navigate'}));a.setNet(async()=>{throw Error('offline');});await sameApp(await a.request('/?quick=review',{mode:'navigate'}));assert.ok(!a.actions.some(x=>x[0]==='put'));});
test('500, 404 and unexpected HTML preserve last valid app; no fallback preserves HTTP error',async()=>{const a=setup();for(const r of [new Response('error',{status:503}),new Response('<html>portal</html>',{headers:{'Content-Type':'text/html'}}),new Response('missing',{status:404})]){a.setNet(async()=>r);await sameApp(await a.request('/',{mode:'navigate'}));}a.entries.clear();a.setNet(async()=>new Response('missing',{status:404}));assert.equal((await a.request('/',{mode:'navigate'})).status,404);});
test('same-release static bytes use network, different bytes and offline use immutable cache',async()=>{const a=setup();a.setNet(async(req,opt)=>{assert.equal(opt.cache,'no-cache');return real(scope+'noah-pro.js');});await sameJS(await a.request('/noah-pro.js'));a.setNet(async()=>asset('new JS'));await sameJS(await a.request('/noah-pro.js'));a.setNet(async()=>{throw Error('offline');});await sameJS(await a.request('/noah-pro.js'));assert.ok(!a.actions.some(x=>x[0]==='put'));});
test('API, external, non-navigation version probes, arbitrary navigation and shared files bypass app cache',()=>{const a=setup();for(const path of ['/api/sync?k=x','/api/scan','https://example.org/api','/?_v=1','/shared-file/0','/unknown'])assert.equal(a.request(path),undefined);assert.equal(a.request('/unknown',{mode:'navigate'}),undefined);assert.equal(a.request('/api/sync',{method:'PUT'}),undefined);assert.deepEqual(a.actions,[]);});
test('cache failure allows identical online bytes, rejects foreign release',async()=>{const a=setup({cacheUnavailable:true});a.setNet(async()=>real(scope));await sameApp(await a.request('/',{mode:'navigate'}));a.setNet(async()=>page());assert.equal((await a.request('/',{mode:'navigate'})).status,502);});
test('new release stages exclusively into content-and-build-derived cache',async()=>{const a=setup();await a.fire('install');assert.deepEqual(a.actions.filter(x=>x[0]==='open'),[['open',currentCache]]);assert.ok(!a.actions.some(x=>x[0]==='delete'));});
test('stale root, HTML masquerading as JS, and missing cached image reject installation',async()=>{for(const opts of [{wrongRoot:true},{badAsset:true},{missingAsset:true}]){const a=setup(opts);await assert.rejects(a.fire('install'),/Offline shell/);assert.ok(!a.actions.some(x=>['skipWaiting','delete','claim'].includes(x[0])));}});
test('online HTML pretending to be JS uses verified offline copy',async()=>{const a=setup();a.setNet(async()=>page('portal'));await sameJS(await a.request('/noah-pro.js'));});
test('incorrect online asset with no valid fallback returns explicit 502 rather than HTML',async()=>{const a=setup();a.entries.set(scope+'noah-pro.js',page());a.setNet(async()=>page('portal'));assert.equal((await a.request('/noah-pro.js')).status,502);});
test('offline navigation refuses stale or corrupted snapshot even if cache name matches',async()=>{const a=setup();a.entries.set(scope+'index.html',page('wrong'));a.setNet(async()=>{throw Error('offline');});await assert.rejects(a.request('/',{mode:'navigate'}),/offline/);});
// INT7 regressions: MIME and build labels cannot substitute for exact bytes.
test('same-MIME different bytes reject install',async()=>{const a=setup({staleAsset:true});await assert.rejects(a.fire('install'),/integrity mismatch: noah-pro.js/);assert.ok(!a.actions.some(x=>['skipWaiting','delete','claim'].includes(x[0])));});
test('forged same-build HTML is rejected online and cached',async()=>{const a=setup();a.setNet(async()=>page(build));await sameApp(await a.request('/',{mode:'navigate'}));a.entries.set(scope+'index.html',page(build));assert.equal((await a.request('/',{mode:'navigate'})).status,502);});
test('same-MIME corrupted cache and mismatched online JS never run',async()=>{const a=setup();a.entries.set(scope+'noah-pro.js',asset('corrupted'));a.setNet(async()=>asset('different'));assert.equal((await a.request('/noah-pro.js')).status,502);});
test('query parameters cannot bypass version protection for assets or navigation',async()=>{const a=setup();a.setNet(async()=>asset('future'));await sameJS(await a.request('/noah-pro.js?x=1'));await sameJS(await a.request('/noah-pro.js?_v=1'));a.setNet(async()=>page());await sameApp(await a.request('/?_v=1',{mode:'navigate'}));});
test('embedded manifest matches real file hashes and all shell entries',()=>{const manifest=JSON.parse(/const RELEASE_HASHES = Object.freeze\((\{[\s\S]*?\})\);/.exec(code)[1]);const paths=[.../const SHELL = (\[.*?\]);/.exec(code)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);assert.deepEqual(Object.keys(manifest),paths);for(const p of paths)assert.equal(manifest[p],createHash('sha256').update(realBytes(new URL(p,scope).href)).digest('hex'));assert.equal(/const RELEASE_ID = "([^"]+)"/.exec(code)[1],createHash('sha256').update(JSON.stringify(manifest)).digest('hex').slice(0,16));});

import "./noah-invite-entry.test.mjs";

test('server-confirmed newer root navigates to network entry without mixing cache or losing query',async()=>{const a=setup();const b='20271222-INT999-ENTRY';a.setNet(async()=>new Response('<html><span id=\"app-ver\">'+b+'</span></html>',{headers:{'Content-Type':'text/html','X-Noah-Build':b}}));const r=await a.request('/?quick=review',{mode:'navigate'});assert.equal(r.status,302);assert.equal(r.headers.get('location'),scope+'start/?quick=review');assert.ok(!a.actions.some(x=>['put','delete','claim','skipWaiting'].includes(x[0])));});

test('tapping a lock screen banner tells the open app where to go, opens a new one otherwise, and never leaves the app',async()=>{
 const run=async(url,open)=>{const ev={},log=[],client={postMessage:m=>log.push(m.url),focus:async()=>log.push('focus')};
  const self={registration:{scope},addEventListener(k,f){ev[k]=f;},clients:{matchAll:async()=>open?[client]:[],openWindow:async u=>log.push('open '+u)}};
  vm.runInNewContext(code,{self,caches:{},URL,Request,Response,crypto:webcrypto});let p;ev.notificationclick({notification:{close(){},data:{url}},waitUntil:x=>p=x});await p;return log;};
 assert.deepEqual(await run('./?quick=timer&book=T',true),[scope+'?quick=timer&book=T','focus']);
 assert.deepEqual(await run('./?quick=review',false),['open '+scope+'?quick=review']);
 assert.deepEqual(await run('https://evil.test/',false),['open ./']);
});
