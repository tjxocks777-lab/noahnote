import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {readVaultPacket,onRequest} from '../functions/api/vault.js';
import {gzipSync} from 'node:zlib';
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=src.slice(src.indexOf(' const VAULT_LIMIT='),src.indexOf(' function accountStatus(t){'));
const size=16*1024*1024;
const ctx=vm.createContext({Uint8Array,Blob,TextEncoder,TextDecoder,CompressionStream,DecompressionStream,AbortController,crypto:globalThis.crypto,setTimeout,clearTimeout,fetch:async()=>{throw Error('offline')}});
vm.runInContext('const enc=new TextEncoder();'+code+'\nthis.api={pack,unpack,vault,vaultReadBytes,vaultVersions};',ctx);
const {pack,unpack,vault,vaultReadBytes}=ctx.api;
const account={id:'a'.repeat(24),proof:'b'.repeat(64),key:await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])};
const ver='1766200000000-12345678-1234-1234-1234-123456789abc';
const data={app:'noah-note',version:1,subjects:{'공책':{notes:[{id:'n',text:'한글\n😀'}]}}};
const req=(body,declared)=>new Request('https://example.test/',{method:'POST',body,duplex:'half',headers:declared==null?{}:{'content-length':String(declared)}});
const bytes=async blob=>new Uint8Array(await blob.arrayBuffer());
const fixture=new Uint8Array(80);fixture[0]=1;fixture[1]=1;
const error=(fn,re)=>assert.rejects(fn,re);
test('INT57 real AES-GCM compressed backup roundtrip preserves Unicode and original format',async()=>{const packed=await bytes(await pack(account,JSON.stringify(data)));assert.equal(packed[0],1);assert.equal(packed[1],1);assert.equal(JSON.stringify(await unpack(account,packed)),JSON.stringify(data));});
test('INT57 legacy uncompressed encrypted packet remains readable',async()=>{const old=ctx.CompressionStream;try{ctx.CompressionStream=undefined;const p=await bytes(await pack(account,JSON.stringify(data)));assert.equal(p[1],0);assert.equal(JSON.stringify(await unpack(account,p)),JSON.stringify(data));}finally{ctx.CompressionStream=old;}});
test('INT57 tamper, wrong key/ID, truncated packet and unknown compression flag fail before recovery',async()=>{const p=await bytes(await pack(account,JSON.stringify(data)));const b=p.slice();b[b.length-1]^=1;await error(unpack(account,b));await error(unpack({...account,id:'c'.repeat(24)},p));await error(unpack(account,p.slice(0,29)),/손상/);const flag=p.slice();flag[1]=2;await error(unpack(account,flag),/손상/);});
test('INT57 actual gzip decompression cap rejects expansion beyond budget and bad gzip',async()=>{const raw=new Uint8Array(500000).fill(65),compressed=gzipSync(raw);const s=()=>new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));assert.equal((await vaultReadBytes(s(),raw.length)).length,raw.length);await error(vaultReadBytes(s(),1000),/크기/);await error(vaultReadBytes(new Blob(['not gzip']).stream().pipeThrough(new DecompressionStream('gzip')),1000));});
test('INT57 full encrypted packet with more than 64MiB expanded bytes is rejected',async()=>{const compressed=gzipSync(Buffer.alloc(64*1024*1024+1,65));const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(account.id)},account.key,compressed);const p=await bytes(new Blob([Uint8Array.of(1,1),iv,cipher]));await error(unpack(account,p),/크기/);});
test('INT57 stalled byte stream is cancelled and returns timeout',async()=>{let cancelled=false;const stream=new ReadableStream({cancel(){cancelled=true;}});await error(vaultReadBytes(stream,1024,12),/초과/);assert.equal(cancelled,true);});
test('INT57 valid server receipt and binary download, malformed success never clears save uncertainty',async()=>{ctx.fetch=async()=>new Response(JSON.stringify({version:ver,versions:[ver]}));assert.equal((await vault(account,'save',new Blob())).version,ver);ctx.fetch=async()=>new Response(fixture);assert.deepEqual(await vault(account,'read',null,ver),fixture);ctx.fetch=async()=>new Response('{"versions":[]}');await assert.rejects(vault(account,'save',new Blob()),e=>e.uncertain===true);ctx.fetch=async()=>new Response(JSON.stringify({versions:[ver,ver]}));await error(vault(account,'login'),/확인/);});
test('INT57 failed/aborted save is uncertain, auth denial is definitive and stale account never sends',async()=>{let calls=0;ctx.fetch=async()=>{calls++;throw Error('lost');};await assert.rejects(vault(account,'save',new Blob()),e=>e.uncertain===true);await error(vault(account,'save',new Blob(),null,()=>false),/변경/);assert.equal(calls,1);ctx.fetch=async()=>new Response('denied',{status:403});await assert.rejects(vault(account,'save',new Blob()),e=>!e.uncertain&&/403/.test(e.message));});
test('INT57 oversized response and invalid UTF-8 receipt fail without trusting arbitrary server error strings',async()=>{ctx.fetch=async()=>new Response('x',{headers:{'content-length':String(size+1)}});await error(vault(account,'read',null,ver),/크기/);ctx.fetch=async()=>new Response(Uint8Array.of(0xff));await assert.rejects(vault(account,'save',new Blob()),e=>e.uncertain===true);});
test('INT57 server exact binary ingress, flag and length verification',async()=>{assert.deepEqual(new Uint8Array((await readVaultPacket(req(fixture,80))).payload),fixture);assert.equal((await readVaultPacket(req(fixture,79))).status,400);assert.equal((await readVaultPacket(req(fixture,81))).status,400);assert.equal((await readVaultPacket(req(fixture,'8e1'))).status,413);const invalid=fixture.slice();invalid[1]=2;assert.equal((await readVaultPacket(req(invalid,80))).status,400);});
test('INT57 server streaming size and stalled request fail before KV write',async()=>{let cancelled=false;const st=new ReadableStream({cancel(){cancelled=true;}});assert.equal((await readVaultPacket(req(st,80),100,12)).status,408);assert.equal(cancelled,true);assert.equal((await readVaultPacket(req(fixture,80),79)).status,413);});
test('INT57 real server handler stores exact encrypted packet in isolated binary KV and preserves old version on invalid packet',async()=>{const map=new Map(),kv={get:async(k,t)=>{const x=map.get(k);return t==='stream'&&x instanceof ArrayBuffer?new Blob([x]).stream():x??null;},put:async(k,v)=>map.set(k,v),list:async({prefix})=>({keys:[...map.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true}),delete:async(k)=>map.delete(k)};const call=async(op,body)=>onRequest({request:new Request('https://example.test/api/vault?op='+op,{method:'POST',headers:{origin:'https://example.test','x-notebook':account.id,authorization:'Bearer '+account.proof,...(body?{'content-length':String(body.length)}:{})},body}),env:{NOAH_KV:kv}});assert.equal((await call('register')).status,200);const p=await bytes(await pack(account,JSON.stringify(data)));const result=await (await call('save',p)).json();assert.ok(result.version);const r=await call('read&v='+result.version);assert.deepEqual(await bytes(await r.blob()),p);assert.equal(JSON.stringify(await unpack(account,p)),JSON.stringify(data));const before=map.size;const bad=p.slice();bad[1]=2;assert.equal((await call('save',bad)).status,400);assert.equal(map.size,before);});

test('INT68 exact encrypted readback comparison rejects truncated, extra, corrupt and stalled streams',async()=>{
 const {verifyVaultPacket}=await import('../functions/api/vault.js');const b=fixture.slice();
 assert.equal(await verifyVaultPacket(new Blob([b]).stream(),b.buffer),true);
 for(const x of [b.slice(0,-1),Uint8Array.from([...b,0]),b.map((v,i)=>i===2?v^1:v)])assert.equal(await verifyVaultPacket(new Blob([x]).stream(),b.buffer),false);
 let cancelled=false;assert.equal(await verifyVaultPacket(new ReadableStream({cancel(){cancelled=true;}}),b.buffer,10),false);assert.equal(cancelled,true);
});
test('INT68 missing new cloud snapshot readback returns uncertain 503 and never rotates older copies',async(t)=>{
 // Unique increasing timestamps make the stable-list rotation case deterministic.
 // Same-millisecond UUID ordering may correctly defer rotation.
 let tick=1767000000000;t.mock.method(Date,'now',()=>tick++);
 const map=new Map(),removed=[],id='c'.repeat(24),proof='d'.repeat(64);let hide=false;
 const kv={get:async(k,t)=>{const x=map.get(k);if(t==='stream'&&hide)return null;return t==='stream'&&x instanceof ArrayBuffer?new Blob([x]).stream():x??null;},put:async(k,v)=>map.set(k,v),list:async({prefix})=>({keys:[...map.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true}),delete:async k=>{removed.push(k);map.delete(k);}};
 const call=(op,body)=>onRequest({request:new Request('https://example.test/api/vault?op='+op,{method:'POST',headers:{origin:'https://example.test','x-notebook':id,authorization:'Bearer '+proof,'cf-connecting-ip':'int68-isolated',...(body?{'content-length':String(body.length)}:{})},body}),env:{NOAH_KV:kv}});
 assert.equal((await call('register')).status,200);
 const prefix='vault1:versions:'+id+':';for(let i=0;i<15;i++)map.set(prefix+String(1760000000000+i)+'-12345678-1234-1234-1234-123456789abc',fixture.buffer.slice(0));
 hide=true;assert.equal((await call('save',fixture)).status,503);assert.equal(removed.length,0);assert.equal([...map.keys()].filter(k=>k.startsWith(prefix)).length,16);
 hide=false;assert.equal((await call('save',fixture)).status,200);assert.equal([...map.keys()].filter(k=>k.startsWith(prefix)).length,14);assert.equal(removed.length,3);
});
test('INT88 save rejected before fetch is definitive but attempted fetch remains uncertain',async()=>{
 let calls=0;ctx.fetch=async()=>{calls++;throw Error('network');};
 await assert.rejects(vault(account,'save',new Blob(),null,()=>false),e=>e.definite===true&&!e.uncertain);
 assert.equal(calls,0);
 await assert.rejects(vault(account,'save',new Blob()),e=>e.uncertain===true&&!e.definite);
 assert.equal(calls,1);
});
test('INT88 exact encrypted backup outside newest 14 recovers through actual vault handler and WebCrypto',async()=>{
 const {makeKV}=await import('./fake-kv.mjs'),kv=makeKV(),origin='https://int88.invalid',a={...account,id:'e'.repeat(24),versions:[]},calls=[];
 const stored=new Map();ctx.localStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)};
 ctx.hex=b=>Buffer.from(b).toString('hex');ctx.Rescue={has:subjects=>JSON.stringify(subjects)===JSON.stringify(data.subjects)};
 const api=vm.runInContext('({reserveVaultReceipt,checkVaultReceipt})',ctx);
 ctx.fetch=async(path,opts)=>{
  const url=new URL(path,origin),op=url.searchParams.get('op');calls.push(op);
  const headers=new Headers(opts.headers);headers.set('origin',origin);headers.set('cf-connecting-ip','int88-isolated');
  if(opts.body instanceof Blob)headers.set('content-length',String(opts.body.size));
  return onRequest({request:new Request(url,{method:opts.method,headers,body:opts.body,signal:opts.signal}),env:{NOAH_KV:kv}});
 };
 await vault(a,'register');const encrypted=await pack(a,JSON.stringify(data));const receipt=await api.reserveVaultReceipt(a,encrypted,()=>true);
 const saved=await vault(a,'save',encrypted); // Simulate loss of receipt before client records the returned version.
 const prefix='vault1:versions:'+a.id+':';const storedBytes=await bytes(encrypted);const stamp=Number(saved.version.slice(0,13));
 for(let i=1;i<=30;i++){const different=storedBytes.slice();different[different.length-1]^=1;await kv.put(prefix+String(stamp+i)+'-12345678-1234-1234-1234-123456789abc',different.buffer);}
 const before=kv._map.size;calls.length=0;
 assert.equal(await api.checkVaultReceipt(a,receipt,()=>true),false);
 assert.equal(await api.checkVaultReceipt(a,receipt,()=>true),false);
 assert.equal(await api.checkVaultReceipt(a,receipt,()=>true),true);
 assert.equal(stored.size,0);assert.equal(kv._map.size,before);assert.equal(calls.includes('save'),false);assert.equal(calls.filter(x=>x==='read').length,31);
});
