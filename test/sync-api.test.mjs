// 서버 동기화 API 회귀 테스트 — functions/api/sync.js 를 가짜 KV 위에서 그대로 돌린다.
//
// 지키려는 것: 두 기기가 거의 동시에 올려도 나중 것이 앞 것을 조용히 덮어쓰지 않는 것 (expect= 조건부 저장).
//
// 돌리기: node --test test/

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/sync.js';
import { makeKV, envWith, body, url, KEY } from './fake-kv.mjs';

const call = (kv, method, qs, payload) =>
  onRequest({ request: new Request(url(qs), payload === undefined ? { method } : { method, body: payload }), env: envWith(kv) });

/* ───────────── 입력 검사 ───────────── */

test('키 모양이 틀리면 400', async () => {
  const kv = makeKV();
  for (const bad of ['', 'short', 'Z'.repeat(64), 'a'.repeat(63)]) {
    const r = await call(kv, 'GET', 'k=' + bad);
    assert.equal(r.status, 400, `키 "${bad.slice(0, 10)}" 는 거부돼야 한다`);
  }
});

test('없는 키를 받으면 404', async () => {
  assert.equal((await call(makeKV(), 'GET', 'k=' + KEY)).status, 404);
});

test('noah-note 데이터가 아니면 400 (남의 데이터로 덮어쓰기 방지)', async () => {
  const kv = makeKV();
  for (const bad of ['{"hello":1}', '', 'not json', JSON.stringify({ app: 'other', subjects: {} })]) {
    assert.equal((await call(kv, 'PUT', 'k=' + KEY, bad)).status, 400);
  }
});

test('subjects 가 없으면 400', async () => {
  assert.equal((await call(makeKV(), 'PUT', 'k=' + KEY, JSON.stringify({ app: 'noah-note', savedAt: '1' })).then(r => r.status)), 400);
});

test('너무 크면 413', async () => {
  const big = '{"app":"noah-note","savedAt":"1","subjects":{}}' + ' '.repeat(5600001);
  assert.equal((await call(makeKV(), 'PUT', 'k=' + KEY, big)).status, 413);
});

test('알 수 없는 메서드는 405', async () => {
  assert.equal((await call(makeKV(), 'DELETE', 'k=' + KEY)).status, 405);
});

/* ───────────── 저장과 읽기 ───────────── */

test('올린 내용을 그대로 돌려준다', async () => {
  const kv = makeKV();
  const payload = body('100', { TOEIC: { questions: [{ id: 'q1' }] } });
  assert.equal((await call(kv, 'PUT', 'k=' + KEY, payload)).status, 200);
  const got = await (await call(kv, 'GET', 'k=' + KEY)).text();
  assert.equal(got, payload);
});

test('meta 는 본문 없이 savedAt 만 준다', async () => {
  const kv = makeKV();
  await call(kv, 'PUT', 'k=' + KEY, body('12345'));
  const m = await (await call(kv, 'GET', `k=${KEY}&meta=1`)).json();
  assert.equal(m.savedAt, '12345');
});

/* ───────────── 조건부 저장 (되돌아감 방지의 핵심) ───────────── */

test('서버가 기대한 버전일 때만 저장한다', async () => {
  const kv = makeKV();
  await call(kv, 'PUT', 'k=' + KEY, body('100'));
  assert.equal((await call(kv, 'PUT', `k=${KEY}&expect=100`, body('200'))).status, 200);
  assert.equal((await call(kv, 'GET', `k=${KEY}&meta=1`)).status, 200);
});

test('그 사이 다른 기기가 올렸으면 409 로 막는다', async () => {
  const kv = makeKV();
  await call(kv, 'PUT', 'k=' + KEY, body('100'));

  // 폰과 PC 가 둘 다 savedAt=100 을 기준으로 들고 있다
  const phone = call(kv, 'PUT', `k=${KEY}&expect=100`, body('200', { T: { questions: [{ id: 'phone' }] } }));
  assert.equal((await phone).status, 200);

  const pc = await call(kv, 'PUT', `k=${KEY}&expect=100`, body('300', { T: { questions: [{ id: 'pc' }] } }));
  assert.equal(pc.status, 409, 'PC 가 폰의 내용을 덮어쓰면 안 된다');
  assert.equal((await pc.json()).savedAt, '200', '409 는 지금 서버 버전을 알려줘야 한다');

  // 폰이 올린 내용이 서버에 그대로 남아 있어야 한다
  assert.ok((await (await call(kv, 'GET', 'k=' + KEY)).text()).includes('phone'));
});

test("expect='' 는 서버가 비어 있을 때만 저장한다", async () => {
  const kv = makeKV();
  assert.equal((await call(kv, 'PUT', `k=${KEY}&expect=`, body('100'))).status, 200);
  assert.equal((await call(kv, 'PUT', `k=${KEY}&expect=`, body('200'))).status, 409, '이미 있으면 막아야 한다');
});

test('expect 없이 올리면 조건 없이 저장된다 (옛 동작 유지)', async () => {
  const kv = makeKV();
  await call(kv, 'PUT', 'k=' + KEY, body('100'));
  assert.equal((await call(kv, 'PUT', 'k=' + KEY, body('200'))).status, 200);
});

/* ───────────── 첨부 사진 ───────────── */

test('첨부는 따로 저장되고 본문 검사를 받지 않는다', async () => {
  const kv = makeKV();
  const data = 'data:image/png;base64,AAAA';
  assert.equal((await call(kv, 'PUT', `k=${KEY}&att=img1`, data)).status, 200);
  assert.equal(await (await call(kv, 'GET', `k=${KEY}&att=img1`)).text(), data);
});

test('첨부 id 모양이 틀리면 400', async () => {
  const kv = makeKV();
  for (const bad of ['a/b', 'x'.repeat(81), '사진']) {
    assert.equal((await call(kv, 'PUT', `k=${KEY}&att=${encodeURIComponent(bad)}`, 'x')).status, 400, `att=${bad}`);
  }
});

test('첨부는 본문과 다른 자리에 저장된다 (서로 덮어쓰지 않음)', async () => {
  const kv = makeKV();
  await call(kv, 'PUT', 'k=' + KEY, body('100'));
  await call(kv, 'PUT', `k=${KEY}&att=img1`, 'data:image/png;base64,AAAA');
  assert.ok((await (await call(kv, 'GET', 'k=' + KEY)).text()).includes('noah-note'), '본문이 첨부에 덮이면 안 된다');
});

/* ───────────── 저장소 분리 ───────────── */

test('다른 암호(키)는 서로의 데이터를 볼 수 없다', async () => {
  const kv = makeKV();
  const other = 'b'.repeat(64);
  await call(kv, 'PUT', 'k=' + KEY, body('100'));
  assert.equal((await call(kv, 'GET', 'k=' + other)).status, 404);
});

test('KV 키에 저장소 이름이 붙어 다른 기능과 섞이지 않는다', async () => {
  const kv = makeKV();
  await call(kv, 'PUT', 'k=' + KEY, body('100'));
  assert.ok([...kv._map.keys()].every(k => k.startsWith('sync:')), 'sync: 접두어가 있어야 한다');
});

test('빈 공책이나 빈 목록으로 기존 서버 자료를 덮어쓰지 않는다',async()=>{
  const kv=makeKV(), qs='k='+KEY;
  const before=body('10',{A:{notes:[{title:'강의'}]}});
  assert.equal((await call(kv,'PUT',qs,before)).status,200);
  for (const empty of [{}, {A:{notes:[],questions:[]}}]){
    for(const suffix of ['','&expect=10']){
      assert.equal((await call(kv,'PUT',qs+suffix,body('11',empty))).status,422);
      assert.equal(await (await call(kv,'GET',qs)).text(),before);
    }
  }
});

/* AF: reject corrupt envelopes before any KV mutation. */
test('AF malformed book and collection shapes never overwrite valid data', async()=>{
  const kv=makeKV(), qs='k='+KEY, original=body('100',{T:{questions:[{id:'q1'}]}});
  await call(kv,'PUT',qs,original);
  for(const subjects of [{T:null},{T:[]},{T:{questions:'fake'}},{T:{notes:[null]}},{T:{drafts:[1]}},{T:{journal:'fake'}},{T:{history:[]}}]){
    assert.equal((await call(kv,'PUT',qs+'&expect=100',body('200',subjects))).status,400);
    assert.equal(await (await call(kv,'GET',qs)).text(),original);
  }
});
test('AF reads top-level metadata, not nested savedAt or a fixed prefix',async()=>{
  const kv=makeKV(), qs='k='+KEY;
  const raw=JSON.stringify({padding:'x'.repeat(500),app:'noah-note',subjects:{T:{questions:[{id:'q',savedAt:'nested'}]}},savedAt:'actual'});
  assert.equal((await call(kv,'PUT',qs,raw)).status,200);
  assert.equal((await (await call(kv,'GET',qs+'&meta=1')).json()).savedAt,'actual');
  assert.equal((await call(kv,'PUT',qs+'&expect=nested',body('new'))).status,409);
});
test('AF rejects wrong app and invalid version metadata before writing',async()=>{
  const kv=makeKV(), qs='k='+KEY;
  for(const raw of [JSON.stringify({app:'other',subjects:{},savedAt:'1'}),JSON.stringify({app:'noah-note',subjects:{},savedAt:{}}),JSON.stringify({app:'noah-note',subjects:{},savedAt:'x'.repeat(65)})]){
    assert.equal((await call(kv,'PUT',qs,raw)).status,400);
    assert.equal((await call(kv,'GET',qs)).status,404);
  }
});
test('INT3 protects notebooks containing only focus or concept history',async()=>{
 for(const field of ['arkFocus','arkConcepts']){
  const kv=makeKV(),qs='k='+KEY,before=body('10',{T:{[field]:{x:{id:'x'}}}});
  assert.equal((await call(kv,'PUT',qs,before)).status,200);
  assert.equal((await call(kv,'PUT',qs+'&expect=10',body('11',{T:{settings:{dailyLimit:15}}}))).status,422);
  assert.equal(await (await call(kv,'GET',qs)).text(),before);
 }
});
test('INT3 rejects oversized UTF-8 payload even when JS length appears under limit',async()=>{
 const kv=makeKV(),qs='k='+KEY,raw=body('10',{T:{notes:[{text:'한'.repeat(1900000)}]}});
 assert.ok(raw.length<5600000);assert.equal((await call(kv,'PUT',qs,raw)).status,413);
 assert.equal((await call(kv,'GET',qs)).status,404);
});
test('INT3 rejects empty version and malformed auxiliary records or prototype book names',async()=>{
 const kv=makeKV(),qs='k='+KEY;
 for(const raw of [body('',{}),body('1',{T:{arkFocus:[]}}),body('1',JSON.parse('{"__proto__":{}}'))])assert.equal((await call(kv,'PUT',qs,raw)).status,400);
});

test('INT29: invalid attachment envelope is rejected before any write',async()=>{
 const kv=makeKV(), qs=`k=${KEY}&att=img1`;
 for(const invalid of ['', 'IMG', 'data:text/html;base64,AAAA', 'data:image/png;base64,A', 'data:image/png;base64,AA=A']){
  assert.equal((await call(kv,'PUT',qs,invalid)).status,400);assert.equal(kv._map.size,0);
 }
});
test('INT29: attachment size is capped at client envelope limit',async()=>{
 const kv=makeKV(), qs=`k=${KEY}&att=img1`;
 assert.equal((await call(kv,'PUT',qs,'data:image/png;base64,'+'A'.repeat(5400000))).status,413);assert.equal(kv._map.size,0);
});
test('INT29: identical retries avoid extra KV writes and different visible bytes return 409',async()=>{
 const kv=makeKV(), qs=`k=${KEY}&att=img1`, img='data:image/png;base64,AAAA';let writes=0;
 const put=kv.put;kv.put=async(...args)=>{writes++;return put(...args);};
 assert.equal((await call(kv,'PUT',qs,img)).status,200);assert.equal((await call(kv,'PUT',qs,img)).status,200);
 assert.equal((await call(kv,'PUT',qs,'data:image/png;base64,BAUG')).status,409);
 assert.equal(writes,1);assert.equal(await (await call(kv,'GET',qs)).text(),img);
});
test('INT29: old malformed server attachment is preserved, not silently replaced',async()=>{
 const kv=makeKV(),qs=`k=${KEY}&att=img1`;await kv.put(`sync:${KEY}:a:img1`,'legacy-corrupt');
 assert.equal((await call(kv,'PUT',qs,'data:image/png;base64,AAAA')).status,409);
 assert.equal(await (await call(kv,'GET',qs)).text(),'legacy-corrupt');
});
test('INT29: attachment ID collision isolation between different account keys',async()=>{
 const kv=makeKV();const a=`k=${KEY}&att=same`,b=`k=${'b'.repeat(64)}&att=same`;
 assert.equal((await call(kv,'PUT',a,'data:image/png;base64,AAAA')).status,200);
 assert.equal((await call(kv,'PUT',b,'data:image/png;base64,BAUG')).status,200);
 assert.equal(await (await call(kv,'GET',a)).text(),'data:image/png;base64,AAAA');
 assert.equal(await (await call(kv,'GET',b)).text(),'data:image/png;base64,BAUG');
});
test('INT29: server rejects unsupported version or malformed lineage before overwriting',async()=>{
 const kv=makeKV(),qs='k='+KEY,old=body('old',{A:{questions:[{id:'q'}]}});
 await call(kv,'PUT',qs,old);
 for(const extra of [{version:2},{lineage:'old'},{lineage:[null]},{lineage:['']},{lineage:['x'.repeat(65)]},{lineage:Array(41).fill('v')}]){
  assert.equal((await call(kv,'PUT',qs+'&expect=old',body('new',{A:{questions:[{id:'q2'}]}},extra))).status,400);
  assert.equal(await (await call(kv,'GET',qs)).text(),old);
 }
 assert.equal((await call(kv,'PUT',qs+'&expect=old',body('new',{A:{questions:[{id:'q2'}]}},{version:1,lineage:['old','new']}))).status,200);
});

// INT44: actual Request streams and UTF-8 decoding with isolated KV.
import { readSyncBody } from '../functions/api/sync.js';
const encoder44 = new TextEncoder();
const request44 = (chunks, headers={}, qs='k='+KEY) => new Request(url(qs), { method:'PUT', headers, duplex:'half', body:new ReadableStream({start(c){for(const chunk of chunks)c.enqueue(chunk);c.close();}}) });
test('INT44 split multibyte Korean and emoji round-trip without rewriting', async()=>{
  const kv=makeKV(),payload=body('44',{T:{notes:[{id:'n',text:'한글😀'}]}}),bytes=encoder44.encode(payload);
  const r=await onRequest({request:request44(Array.from(bytes,x=>Uint8Array.of(x))),env:envWith(kv)});
  assert.equal(r.status,200);assert.equal(await (await call(kv,'GET','k='+KEY)).text(),payload);
});
test('INT44 invalid UTF-8 is rejected, not replaced and saved', async()=>{
  const kv=makeKV();await call(kv,'PUT','k='+KEY,body('old'));
  const r=await onRequest({request:request44([encoder44.encode('{"app":"noah-note","savedAt":"bad","subjects":{"T":{"notes":[{"text":"'),Uint8Array.of(0xc0,0xaf),encoder44.encode('"}]}}}')]),env:envWith(kv)});
  assert.equal(r.status,400);assert.equal(await (await call(kv,'GET','k='+KEY)).text(),body('old'));
});
test('INT44 header oversize rejected before reading and stream cancelled', async()=>{
  let cancelled=false;const req=new Request(url('k='+KEY),{method:'PUT',duplex:'half',headers:{'content-length':'5600001'},body:new ReadableStream({cancel(){cancelled=true}})});
  const kv=makeKV(),r=await onRequest({request:req,env:envWith(kv)});assert.equal(r.status,413);assert.equal(cancelled,true);assert.equal(kv._map.size,0);
});
test('INT44 actual streamed size wins over misleading small header',async()=>{
  let cancelled=false;const req=new Request(url('k='+KEY),{method:'PUT',duplex:'half',headers:{'content-length':'1'},body:new ReadableStream({start(c){c.enqueue(new Uint8Array(5600001));},cancel(){cancelled=true}})});
  const kv=makeKV(),r=await onRequest({request:req,env:envWith(kv)});assert.equal(r.status,413);assert.equal(cancelled,true);assert.equal(kv._map.size,0);
});
test('INT44 attachment limit checked independently before storage',async()=>{
  const kv=makeKV(),r=await onRequest({request:request44([new Uint8Array(5400001)],{},'k='+KEY+'&att=pic'),env:envWith(kv)});assert.equal(r.status,413);assert.equal(kv._map.size,0);
});
test('INT44 incomplete declared body rejected even if JSON valid',async()=>{
  const kv=makeKV(),bytes=encoder44.encode(body('new')),r=await onRequest({request:request44([bytes],{'content-length':String(bytes.length+1)}),env:envWith(kv)});assert.equal(r.status,400);assert.equal(kv._map.size,0);
});
test('INT44 stalled body returns timeout and cancels actual stream',async()=>{
  let cancelled=false;const req=new Request(url('k='+KEY),{method:'PUT',duplex:'half',body:new ReadableStream({cancel(){cancelled=true}})});
  const result=await readSyncBody(req,5600000,15);assert.equal(result.status,408);assert.equal(cancelled,true);
});
test('INT44 incomplete UTF-8 sequence at EOF is rejected',async()=>{
  const result=await readSyncBody(request44([Uint8Array.of(0xe3,0x81)]),5600000);assert.equal(result.status,400);
});

test('same snapshot stamp cannot be reused with different content; exact retry is idempotent',async()=>{
 const kv=makeKV(),qs='k='+KEY,a=body('v1',{A:{notes:[{title:'first'}]}}),b=body('v1',{A:{notes:[{title:'other'}]}});
 assert.equal((await call(kv,'PUT',qs,a)).status,200);
 assert.equal((await call(kv,'PUT',qs+'&expect=v1',a)).status,200);
 for(const suffix of ['', '&expect=v1'])assert.equal((await call(kv,'PUT',qs+suffix,b)).status,409);
 assert.equal(await (await call(kv,'GET',qs)).text(),a);
});
test('stale/missing metadata cannot authorize overwrite of an existing newer body',async()=>{
 const kv=makeKV(),qs='k='+KEY,a=body('new',{A:{notes:[{title:'preserve'}]}});await call(kv,'PUT',qs,a);
 const row=kv._map.get('sync:'+KEY);row.metadata={savedAt:'old'};
 assert.equal((await call(kv,'PUT',qs+'&expect=old',body('next'))).status,409);
 assert.equal((await call(kv,'PUT',qs+'&expect=new',body('next'))).status,409);
 row.metadata=null;assert.equal((await call(kv,'PUT',qs+'&expect=',body('next'))).status,409);
 assert.equal(await (await call(kv,'GET',qs)).text(),a);
});
test('corrupt old snapshot is preserved even if a nonempty valid overwrite is attempted',async()=>{
 const kv=makeKV(),qs='k='+KEY;await kv.put('sync:'+KEY,'damaged bytes',{metadata:{savedAt:'old'}});
 for(const suffix of ['', '&expect=old'])assert.equal((await call(kv,'PUT',qs+suffix,body('new',{A:{notes:[{title:'new'}]}}))).status,422);
 assert.equal(await kv.get('sync:'+KEY),'damaged bytes');
});

test('INT90: conditional save uses paired reads before and after writing',async()=>{
 const kv=makeKV(),qs='k='+KEY;await call(kv,'PUT',qs,body('100'));
 let reads=0;const pair=kv.getWithMetadata;kv.getWithMetadata=async(...args)=>{reads++;return pair(...args);};
 kv.get=async()=>{throw Error('separate body read not allowed');};
 assert.equal((await call(kv,'PUT',qs+'&expect=100',body('200'))).status,200);assert.equal(reads,2);
 assert.equal(kv._map.get('sync:'+KEY).value,body('200'));
});
test('INT81: malformed paired KV response never authorizes a create or overwrite',async()=>{
 for(const invalid of [null,{}, {value:undefined,metadata:null},{value:null},{value:12,metadata:null}]){
  const kv=makeKV(),qs='k='+KEY;await call(kv,'PUT',qs,body('100'));
  kv.getWithMetadata=async()=>invalid;
  assert.equal((await call(kv,'PUT',qs+'&expect=',body('200'))).status,503);
  assert.equal(kv._map.get('sync:'+KEY).value,body('100'));
 }
});
test('INT81: inconsistent paired metadata fails closed, including metadata without a body',async()=>{
 for(const pair of [{value:body('100'),metadata:{savedAt:['100']}},{value:body('100'),metadata:null},{value:null,metadata:{savedAt:'100'}}]){
  const kv=makeKV(),qs='k='+KEY;await call(kv,'PUT',qs,body('100'));
  kv.getWithMetadata=async()=>pair;
  assert.equal((await call(kv,'PUT',qs+'&expect='+ (pair.value?'100':''),body('200'))).status,409);
  assert.equal(kv._map.get('sync:'+KEY).value,body('100'));
 }
});

test('INT82: unknown legacy KV read cannot authorize a write',async()=>{
 for(const invalid of [undefined, false, 0, {}, new Uint8Array()]){
  const kv=makeKV(),qs='k='+KEY;await call(kv,'PUT',qs,body('100'));
  kv.get=async()=>invalid;
  assert.equal((await call(kv,'PUT',qs,body('200'))).status,503);
  assert.equal(kv._map.get('sync:'+KEY).value,body('100'));
 }
});
test('INT82: unknown attachment read cannot authorize writes or masquerade as missing',async()=>{
 const kv=makeKV(),qs='k='+KEY+'&att=photo',original='data:image/png;base64,AAAA';
 await call(kv,'PUT',qs,original);kv.get=async()=>undefined;
 assert.equal((await call(kv,'GET',qs)).status,503);
 assert.equal((await call(kv,'PUT',qs,'data:image/png;base64,BAUG')).status,503);
 assert.equal(kv._map.get('sync:'+KEY+':a:photo').value,original);
});
test('INT82: metadata distinguishes confirmed absence from malformed storage results',async()=>{
 const kv=makeKV(),qs='k='+KEY+'&meta=1';
 assert.equal((await call(kv,'GET',qs)).status,404);
 for(const invalid of [undefined,null,{}, {value:null,metadata:{}},{value:undefined,metadata:null},{value:'text',metadata:{savedAt:'100'}}]){
  kv.getWithMetadata=async()=>invalid;assert.equal((await call(kv,'GET',qs)).status,503);
 }
});
test('INT82: missing metadata on existing stream is unavailable and stream is cancelled',async()=>{
 const kv=makeKV(),qs='k='+KEY+'&meta=1';let cancelled=false;
 kv.getWithMetadata=async()=>({value:new ReadableStream({cancel(){cancelled=true;}}),metadata:null});
 assert.equal((await call(kv,'GET',qs)).status,503);assert.equal(cancelled,true);
});
test('INT82: metadata read returns without waiting for a slow stream cancellation',async()=>{
 const kv=makeKV(),qs='k='+KEY+'&meta=1';let cancelled=false;
 kv.getWithMetadata=async()=>({value:new ReadableStream({cancel(){cancelled=true;return new Promise(()=>{});}}),metadata:{savedAt:0}});
 const result=await call(kv,'GET',qs);assert.equal(result.status,200);assert.equal((await result.json()).savedAt,'0');assert.equal(cancelled,true);
});
test('INT82: malformed full-body storage response is not a successful or missing snapshot',async()=>{
 const kv=makeKV(),qs='k='+KEY;
 for(const invalid of [undefined, false, '', {}, 'unexpected text']){
  kv.get=async()=>invalid;assert.equal((await call(kv,'GET',qs)).status,503);
 }
});


// INT90: ACK only after exact paired readback; a write may have committed even
// when the replica is stale or the storage call throws. No rollback/retry writes.
test('INT90 snapshot readback mismatch or unavailable returns 503, never deletes or rewrites',async()=>{
 for(const bad of [null, {value:null,metadata:null}, {value:body('200'),metadata:{savedAt:'100'}}, {value:body('200',{T:{notes:[{text:'other'}]}}),metadata:{savedAt:'200'}}, 'throw']){
  const kv=makeKV(),qs='k='+KEY,previous=body('100'),next=body('200');
  await call(kv,'PUT',qs,previous);
  const pair=kv.getWithMetadata,put=kv.put;let reads=0,writes=0;kv.put=async(...args)=>{writes++;return put(...args);};
  kv.getWithMetadata=async(...args)=>{if(++reads===1)return pair(...args);if(bad==='throw')throw Error('replica');return bad;};
  kv.delete=async()=>assert.fail('must not delete');
  const r=await call(kv,'PUT',qs+'&expect=100',next);assert.equal(r.status,503);assert.equal((await r.json()).error,'write verification pending');
  assert.equal(writes,1);assert.equal(kv._map.get('sync:'+KEY).value,next);
 }
});
test('INT90 snapshot PUT that commits then throws is uncertain and never rolled back',async()=>{
 const kv=makeKV(),qs='k='+KEY,next=body('200');await call(kv,'PUT',qs,body('100'));const put=kv.put;let writes=0;
 kv.put=async(...args)=>{writes++;await put(...args);throw Error('lost acknowledgement');};kv.delete=async()=>assert.fail('no delete');
 const r=await call(kv,'PUT',qs+'&expect=100',next);assert.equal(r.status,503);assert.equal(writes,1);assert.equal(kv._map.get('sync:'+KEY).value,next);
});
test('INT90 attachment readback mismatch or transient absence never reports success',async()=>{
 for(const bad of [null,'data:image/png;base64,BAUG','throw']){
  const kv=makeKV(),qs='k='+KEY+'&att=photo',img='data:image/png;base64,AAAA',get=kv.get,put=kv.put;let reads=0,writes=0;
  kv.get=async(...args)=>{if(++reads===1)return get(...args);if(bad==='throw')throw Error('replica');return bad;};
  kv.put=async(...args)=>{writes++;return put(...args);};kv.delete=async()=>assert.fail('no delete');
  assert.equal((await call(kv,'PUT',qs,img)).status,503);assert.equal(writes,1);assert.equal(kv._map.get('sync:'+KEY+':a:photo').value,img);
  kv.get=get;assert.equal((await call(kv,'PUT',qs,img)).status,200);assert.equal(writes,1);
 }
});
test('INT90 initial storage errors fail closed for reads and writes',async()=>{
 const kv=makeKV(),qs='k='+KEY;
 kv.get=kv.getWithMetadata=async()=>{throw Error('offline');};kv.put=async()=>assert.fail('no write');
 for(const suffix of ['','&meta=1','&att=pic'])assert.equal((await call(kv,'GET',qs+suffix)).status,503);
 for(const suffix of ['','&expect='])assert.equal((await call(kv,'PUT',qs+suffix,body('200'))).status,503);
 assert.equal((await call(kv,'PUT',qs+'&att=pic','data:image/png;base64,AAAA')).status,503);
});
