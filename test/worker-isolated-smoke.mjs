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
  config.main = 'test/worker-beta-fixture.js';
  config.kv_namespaces = [{binding:'NOAH_KV',id:'00000000000000000000000000000000'}];
  config.triggers = {crons:[]};
  config.keep_vars = false;
  config.vars = {BETA_ADMIN_KEY:'test-admin-12345',SCAN_CODE:'isolated-owner', GEMINI_API_KEY:'test-only-not-real'};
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
// 공부 시작 알람: 진짜 Durable Object 에 맡기고 지운다. 받는 주소는 허용 목록에 있지만 시각이 멀어 아무것도 보내지 않는다.
const alarm=body=>request('/api/alarm',{method:'POST',body:JSON.stringify({id:'isolated-'+key.slice(0,12),...body})});
const alarmSub={endpoint:'https://fcm.googleapis.com/fcm/send/isolated',keys:{p256dh:'x',auth:'y'}};
assert.deepEqual(await (await alarm({action:'set',sub:alarmSub,items:[{at:Date.now()+3600000,text:'10:00 단어'},{at:1,text:'지난 일'}]})).json(),{ok:true,count:1});
assert.equal((await alarm({action:'set',sub:{...alarmSub,endpoint:'https://example.com/x'},items:[]})).status,400);
assert.equal((await alarm({action:'off'})).status,200);
const id=randomBytes(12).toString('hex'),proof=randomBytes(32).toString('hex');
const call=(op,body,p=proof)=>request('/api/vault?op='+op,{method:'POST',headers:{Origin:base,'X-Notebook':id,Authorization:'Bearer '+p},body});
assert.equal((await call('register')).status,200);
const packet=new Uint8Array(80);packet[0]=1;packet[1]=0;packet.set(randomBytes(78),2);
const save=await call('save',packet);assert.equal(save.status,200);const saved=await save.json();
assert.equal((await call('list',undefined,'f'.repeat(64))).status,403);
assert.deepEqual((await (await call('list')).json()).versions,[saved.version]);
assert.deepEqual(new Uint8Array(await (await call('read&v='+encodeURIComponent(saved.version))).arrayBuffer()),packet);
assert.deepEqual(await (await request('/api/health')).json(),RELEASE);
// A real SQLite-backed quota object, without external AI traffic.
const beta=(op,body,headers={})=>request('/api/beta?op='+op,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body||{})});
const admin={'x-beta-admin':'test-admin-12345'};
assert.equal((await beta('create',{label:'no access'})).status,403);
assert.equal((await beta('list',{}, {'x-beta-admin':'test-admin-1234'})).status,403);
const created=await beta('create',{label:'Synthetic tester',credits:12,daily:2,days:1},admin);
assert.equal(created.status,200);const invitation=await created.json();
const token=new URL(invitation.link).hash.slice(6),auth={'x-beta-token':token};
assert.match(token,/^[a-f0-9]{64}$/);
assert.equal((await beta('status',{},auth)).status,200);
assert.equal((await beta('status',{}, {'x-beta-token':'a'.repeat(64)})).status,403);
assert.equal((await beta('list',{},admin)).status,200);
assert.equal((await beta('list',{}, {'x-beta-admin-utf8':Buffer.from('test-admin-12345').toString('hex')})).status,200);
assert.equal((await beta('list',{}, {'x-beta-admin-utf8':'ff'.repeat(16)})).status,403);
const reserve=()=>request('/__test-reserve',{method:'POST',body:JSON.stringify({id:invitation.id,owner:false,credits:6,d:30,m:900,c:10000})});
const concurrent=await Promise.all(Array.from({length:8},reserve));
assert.equal(concurrent.filter(r=>r.status===200).length,2);
assert.equal(concurrent.filter(r=>r.status===429).length,6);
const used=await (await beta('status',{},auth)).json();assert.equal(used.used,12);assert.equal(used.today,2);
const global=await request('/__test-reserve',{method:'POST',body:JSON.stringify({id:'owner',owner:true,credits:1,d:30,m:900,c:12})});assert.equal(global.status,429);
assert.equal((await beta('revoke',{id:invitation.id},admin)).status,200);
assert.equal((await beta('status',{},auth)).status,403);
assert.equal((await request('/api/scan',{method:'POST',headers:auth,body:JSON.stringify({model:'gemini-3.1-flash-lite',messages:[{role:'user',content:'synthetic'}]})})).status,403);
console.log('Beta invitation, authorization, isolation and revocation verified against real Durable Object.');
console.log('INT89 isolated real Worker: '+Object.keys(manifest).length+' exact public files, 6 private path probes, sync conflict and attachment immutability, vault registration/list/save/readback passed.');
