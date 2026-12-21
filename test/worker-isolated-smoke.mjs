// INT89: real local workerd/KV integration; never accept or contact a production origin.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, createHash } from 'node:crypto';
import { RELEASE } from '../worker/release.js';
const base = 'http://127.0.0.1:8787';
const root = new URL('../', import.meta.url);
if (process.argv[2] === '--config') {
  const config = JSON.parse(readFileSync(new URL('wrangler.jsonc', root),'utf8').replace(/^\s*\/\/.*$/gm,''));
  config.name = 'noahnote-ci-isolated';
  config.kv_namespaces = [{binding:'NOAH_KV',id:'00000000000000000000000000000000'}];
  config.triggers = {crons:[]};
  config.keep_vars = false;
  writeFileSync(new URL('.noahnote-ci.json',root),JSON.stringify(config));
  process.exit(0);
}
assert.equal(process.argv.length,2,'This test takes no target argument');
const request = (path,opts={}) => fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(10000),...opts});
let ready=false;
for(let i=0;i<60;i++){
  try { const r=await request('/api/health'); if(r.ok){assert.deepEqual(await r.json(),RELEASE);ready=true;break;} }
  catch(e){if(e.code==='ERR_ASSERTION')throw e;}
  await new Promise(r=>setTimeout(r,1000));
}
assert.ok(ready,'isolated Worker did not start');
const sw = readFileSync(new URL('sw.js',root));
const manifest=JSON.parse(sw.toString().match(/const RELEASE_HASHES = Object\.freeze\((\{[\s\S]*?\})\);/)[1]);
manifest['sw.js']=createHash('sha256').update(sw).digest('hex');
for(const [file,hash] of Object.entries(manifest)){
  const path=file==='./'?'/':'/'+file;
  const r=await request(path);assert.equal(r.status,200,path);
  assert.equal(createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'),hash,path);
  if(path==='/'||path==='/index.html')assert.match(r.headers.get('cache-control')||'',/no-store/);
}
for(const path of ['/wrangler.jsonc','/functions/api/sync.js','/worker/index.js','/test/worker-isolated-smoke.mjs','/.noahnote-ci.json','/.github/noahnote-release-sha256.txt']){
  const r=await request(path);assert.ok([403,404].includes(r.status),path+' was public');await r.body?.cancel();
}
const key=randomBytes(32).toString('hex');
const sync=(qs='',method='GET',body)=>request('/api/sync?k='+key+qs,{method,body});
const snap=(savedAt,subjects)=>JSON.stringify({app:'noah-note',version:1,savedAt,subjects});
const first=snap('1',{TEST:{questions:[{id:'q1',question:'synthetic'}]}});
const second=snap('2',{TEST:{questions:[{id:'q1'},{id:'q2'}]}});
assert.equal((await sync('','GET')).status,404);
assert.equal((await sync('&expect=','PUT',first)).status,200);
assert.equal((await sync('&expect=1','PUT',second)).status,200);
assert.equal((await sync('&expect=1','PUT',first)).status,409);
assert.equal((await sync('&expect=2','PUT',snap('3',{}))).status,422);
assert.equal(await (await sync()).text(),second);
assert.equal((await (await sync('&meta=1')).json()).savedAt,'2');
const attachment='data:image/png;base64,AAAA';
assert.equal((await sync('&att=img1','PUT',attachment)).status,200);
assert.equal((await sync('&att=img1','PUT','data:image/png;base64,BBBB')).status,409);
assert.equal(await (await sync('&att=img1')).text(),attachment);
assert.equal(await (await sync()).text(),second);
const id=randomBytes(12).toString('hex'),proof=randomBytes(32).toString('hex');
const call=(op,body,p=proof)=>request('/api/vault?op='+op,{method:'POST',headers:{Origin:base,'X-Notebook':id,Authorization:'Bearer '+p},body});
assert.equal((await call('register')).status,200);
const packet=new Uint8Array(80);packet[0]=1;packet[1]=0;packet.set(randomBytes(78),2);
const save=await call('save',packet);assert.equal(save.status,200);const saved=await save.json();
assert.equal((await call('list',undefined,'f'.repeat(64))).status,403);
assert.deepEqual((await (await call('list')).json()).versions,[saved.version]);
assert.deepEqual(new Uint8Array(await (await call('read&v='+encodeURIComponent(saved.version))).arrayBuffer()),packet);
assert.deepEqual(await (await request('/api/health')).json(),RELEASE);
console.log('INT89 isolated real Worker: '+Object.keys(manifest).length+' exact public files, 6 private path probes, sync conflict and attachment immutability, vault registration/list/save/readback passed.');
