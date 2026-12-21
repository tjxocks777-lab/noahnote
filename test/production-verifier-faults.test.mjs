import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RELEASE} from '../worker/release.js';
import {verifyRelease,verifyPrivatePaths} from './verify-deployed-release.mjs';
const origin='https://noahnote-fixture.invalid/';
const hashes=JSON.parse(readFileSync(new URL('../sw.js',import.meta.url),'utf8').match(/const RELEASE_HASHES = Object\.freeze\((\{[\s\S]*?\})\);/)[1]);
const names=new Set([...Object.keys(hashes),'sw.js']);
function fixture(fault=()=>undefined){
 let health=0;const seen=[];
 const fetcher=async(url,opts)=>{
  assert.equal(url.origin,new URL(origin).origin);
  assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');
  assert.equal(opts.cache,'no-store');assert.ok(opts.signal);
  const p=url.pathname;seen.push(p);
  if(p==='/api/health')health++;
  const changed=fault(p,health,opts);if(changed!==undefined)return changed;
  if(p==='/api/health')return Response.json(RELEASE,{headers:{'cache-control':'no-store'}});
  if(p==='/start'||p==='/start/manifest.webmanifest'){
   assert.equal(opts.redirect,'manual');
   return new Response(null,{status:p==='/start'?308:307,headers:{location:p==='/start'?'/start/':'/manifest.webmanifest','cache-control':'no-store'}});
  }
  const invite=p.startsWith('/start/');
  const name=(invite?p.slice(7):p.slice(1))||'index.html';
  if(!names.has(name)||(invite&&['sw.js','manifest.webmanifest'].includes(name)))return new Response(null,{status:404});
  assert.equal(opts.redirect,'error');
  return new Response(readFileSync(new URL('../'+name,import.meta.url)),{headers:{'cache-control':'no-store'}});
 };
 return {fetcher,seen};
}
test('all invite assets, redirect routes and blocked paths are verified with exact release bytes',async()=>{
 const f=fixture();const r=await verifyRelease(origin,f.fetcher);const p=await verifyPrivatePaths(origin,f.fetcher);
 assert.equal(r.inviteFiles,Object.keys(hashes).length-2);
 for(const n of Object.keys(hashes).filter(n=>n!=='./'&&n!=='manifest.webmanifest'))assert.ok(f.seen.includes(n==='index.html'?'/start/':'/start/'+n),n);
 assert.equal(f.seen.filter(x=>x==='/api/health').length,2);assert.equal(p.privatePaths,12);
});
test('old release and mixed worker rollout are both rejected',async()=>{
 for(const when of [1,2]){
  const f=fixture((p,h)=>p==='/api/health'&&h===when?Response.json({...RELEASE,release:'wrong',build:'old'},{headers:{'cache-control':'no-store'}}):undefined);
  await assert.rejects(verifyRelease(origin,f.fetcher),/health .* mismatch/);
 }
});
test('a broken non-core invite asset and stale cache policy fail verification',async()=>{
 for(const mode of ['missing','cached','wrong']){
  const f=fixture(p=>p==='/start/ark-chart.webp'?(mode==='missing'?new Response(null,{status:503}):new Response('bad',{headers:{'cache-control':mode==='cached'?'public,max-age=60':'no-store'}})):undefined);
  await assert.rejects(verifyRelease(origin,f.fetcher),/HTTP 503|cache policy mismatch|bytes mismatch/);
 }
});
test('unexpected invite redirect is refused, not followed',async()=>{
 const f=fixture(p=>p==='/start'?new Response(null,{status:308,headers:{location:'https://foreign.invalid/','cache-control':'no-store'}}):undefined);
 await assert.rejects(verifyRelease(origin,f.fetcher),/invite redirect mismatch/);
});
test('private invite path response triggers failure without reading its body',async()=>{
 const f=fixture(p=>p==='/start/.env'?new Response('synthetic forbidden content',{status:200}):undefined);
 await assert.rejects(verifyPrivatePaths(origin,f.fetcher),/nonpublic path not blocked/);
});
test('network failure, non-HTTPS or credential-bearing target fail closed',async()=>{
 const f=fixture(()=>{throw Error('fixture offline');});
 await assert.rejects(verifyRelease(origin,f.fetcher),/fixture offline/);
 for(const url of ['http://example.invalid/','https://a:b@example.invalid/','https://example.invalid/path'])await assert.rejects(verifyRelease(url,f.fetcher),/explicit HTTPS origin/);
});
