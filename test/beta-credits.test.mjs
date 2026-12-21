import test from 'node:test';
import assert from 'node:assert/strict';
import { reserveAI,scanCreditCost,onRequest as betaRequest } from '../functions/api/beta.js';
import { onRequest } from '../functions/api/scan.js';
const text=[{role:'user',content:'example'}];
test('credits scale with image, text size, output and legacy fallback allowance',()=>{
 assert.equal(scanCreditCost(text,1000),3);
 assert.equal(scanCreditCost(text,8000),6);
 assert.equal(scanCreditCost(text,1000,true),9);
 assert.ok(scanCreditCost([{role:'user',content:[{type:'image',source:{data:'AAAA'}}]}],1000)>scanCreditCost(text,1000));
});
test('ledger unavailable and malformed tokens fail closed',async()=>{
 assert.equal((await reserveAI({},'a'.repeat(64),false,3)).status,503);
 assert.equal((await reserveAI({},'no',false,3)).status,401);
});
test('quota denial precedes all provider requests; owner and tester cannot bypass ledger',async()=>{
 let count=0;
 const env={SCAN_CODE:'owner',GEMINI_API_KEY:'fake',AI_LEDGER:{idFromName:x=>x,get:()=>({fetch:async(_url,opt)=>{count++;assert.ok(JSON.parse(opt.body).credits>0);return new Response(JSON.stringify({error:'global_limit'}),{status:429});}})}};
 const real=globalThis.fetch;globalThis.fetch=()=>{throw Error('must not call provider');};
 try{
 for(const headers of [{'x-beta-token':'a'.repeat(64)},{'x-scan-code':'owner'}]){
 const r=await onRequest({env,request:new Request('https://app.example/api/scan',{method:'POST',headers,body:JSON.stringify({model:'gemini-3.1-flash-lite',messages:text})})});
 assert.equal(r.status,429);}
 assert.equal(count,2);
 }finally{globalThis.fetch=real;}
});

test('admin UTF-8 keys round-trip through ASCII headers, legacy works and malformed keys fail closed',async()=>{
 const ascii='legacy-admin-only-123', unicode='테스트전용관리자인증키가나다라마바사🔑';
 const hex=s=>Buffer.from(s,'utf8').toString('hex');
 let calls=0;
 const env=key=>({BETA_ADMIN_KEY:key,AI_LEDGER:{idFromName:x=>x,get:()=>({fetch:async()=>{calls++;return Response.json({testers:[]});}})}});
 const req=(key,headers)=>betaRequest({env:env(key),request:new Request('https://app.example/api/beta?op=list',{method:'POST',headers})});
 assert.equal((await req(ascii,{'x-beta-admin':ascii})).status,200);
 assert.equal((await req(ascii,{'x-beta-admin-utf8':hex(ascii)})).status,200);
 assert.equal((await req(unicode,{'x-beta-admin-utf8':hex(unicode)})).status,200);
 for(const headers of [{'x-beta-admin-utf8':hex(unicode+'x')},{'x-beta-admin-utf8':'00zz'},{'x-beta-admin-utf8':'ff'.repeat(32)},{'x-beta-admin-utf8':'aa'.repeat(1025)},{'x-beta-admin':ascii,'x-beta-admin-utf8':hex(unicode)}])assert.equal((await req(unicode,headers)).status,403);
 assert.equal(calls,3);
});

test('real SQLite: fallback, refund exactly once, unknown and duplicate protection preserve existing testers',async()=>{
 const {DatabaseSync}=await import('node:sqlite');
 const {AIQuotaLedger}=await import('../functions/api/beta.js');
 const db=new DatabaseSync(':memory:');
 const storage={sql:{exec(query,...params){const stmt=db.prepare(query);if(stmt.columns().length)return {toArray:()=>stmt.all(...params)};stmt.run(...params);return {toArray:()=>[]};}},transactionSync(fn){db.exec('BEGIN');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}};
 // Seed the old schema before initializing upgraded code.
 db.exec("CREATE TABLE tester (id TEXT PRIMARY KEY,label TEXT NOT NULL,credits INTEGER NOT NULL,daily INTEGER NOT NULL,expires INTEGER NOT NULL,revoked INTEGER NOT NULL DEFAULT 0);CREATE TABLE quota(id TEXT NOT NULL,period TEXT NOT NULL,calls INTEGER NOT NULL,credits INTEGER NOT NULL,PRIMARY KEY(id,period));");
 const token='a'.repeat(64),id=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex');
 db.prepare('INSERT INTO tester VALUES(?,?,?,?,?,0)').run(id,'existing',90,20,Date.now()+86400000);
 const month=new Date(Date.now()+9*3600000).toISOString().slice(0,7);
 db.prepare('INSERT INTO quota VALUES(?,?,2,7)').run(id,month);
 const ledger=new AIQuotaLedger({storage}),real=globalThis.fetch;
 const env={GEMINI_API_KEY:'dummy',AI_LEDGER:{idFromName:x=>x,get:()=>({fetch:(url,opt)=>ledger.fetch(new Request(url,opt))})}};
 const scan=(content)=>onRequest({env,request:new Request('https://app.example/api/scan',{method:'POST',headers:{'x-beta-token':token},body:JSON.stringify({messages:[{role:'user',content}]})})});
 const status=async()=> (await (await betaRequest({env,request:new Request('https://app.example/api/beta?op=status',{method:'POST',headers:{'x-beta-token':token}})})).json());
 const reject=()=>Response.json({error:{code:503,status:'UNAVAILABLE'}},{status:503});
 const success=()=>Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'{}'}]}}]});
 let calls=[];
 try{
  globalThis.fetch=async(url)=>{calls.push(url);return calls.length===1?reject():success();};
  assert.equal((await scan('fallback')).status,200);
  assert.match(calls[0],/3\.5-flash-lite/);assert.match(calls[1],/3\.1-flash-lite/);assert.equal((await status()).used,10);
  assert.equal((await scan('fallback')).status,409);assert.equal(calls.length,2);
  globalThis.fetch=async()=>reject();
  assert.equal((await scan('both rejected')).status,503);assert.equal((await status()).used,10);
  globalThis.fetch=async()=>{throw Error('ambiguous');};
  assert.equal((await scan('unknown')).status,502);assert.equal((await status()).used,13);
  assert.equal((await scan('unknown')).status,409);assert.equal((await status()).used,13);
  // Concurrent same-prompt requests reserve at most once.
  calls=[];globalThis.fetch=async(url)=>{calls.push(url);return success();};
  const results=await Promise.all([scan('same concurrent'),scan('same concurrent')]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);assert.equal(calls.length,1);
  assert.equal((await status()).used,16);
  assert.equal(db.prepare('SELECT label FROM tester WHERE id=?').get(id).label,'existing');
 }finally{globalThis.fetch=real;db.close();}
});

test('feedback is opt-in, rate-limited, admin-only, and never consumes or exposes existing quota or tester ID',async()=>{
 const {DatabaseSync}=await import('node:sqlite');
 const {AIQuotaLedger}=await import('../functions/api/beta.js');
 const db=new DatabaseSync(':memory:');
 const storage={sql:{exec(query,...params){const stmt=db.prepare(query);if(stmt.columns().length)return {toArray:()=>stmt.all(...params)};stmt.run(...params);return {toArray:()=>[]};}},transactionSync(fn){db.exec('BEGIN');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const ledger=new AIQuotaLedger({storage}),admin='fixture-admin-only-123456',env={BETA_ADMIN_KEY:admin,AI_LEDGER:{idFromName:x=>x,get:()=>({fetch:(u,o)=>ledger.fetch(new Request(u,o))})}};
 const request=(op,headers={},body={})=>betaRequest({env,request:new Request('https://app.example/api/beta?op='+op,{method:'POST',headers,body:JSON.stringify(body)})});
 try{
  const a={'x-beta-admin':admin},created=await (await request('create',a,{label:'fixture learner',credits:30,daily:5,days:1})).json(),token=created.link.split('#beta=')[1],h={'x-beta-token':token};
  const before=await (await request('status',h)).json(),body={category:'mobile',message:'좁은 화면에서 입력이 어려워요.',build:'20261222-INT111-STUDYOPS',consent:true};
  assert.equal((await request('feedback',{},body)).status,401);
  assert.equal((await request('feedback',h,{...body,consent:false})).status,400);
  assert.equal((await request('feedback',h,{...body,message:'https://example.org/#beta='+token})).status,400);
  assert.equal((await request('feedback',h,{...body,message:'hello@example.org'})).status,400);
  for(let i=0;i<3;i++)assert.equal((await request('feedback',h,body)).status,200);
  assert.equal((await request('feedback',h,body)).status,429);
  assert.equal((await request('feedback-list',h)).status,403);
  const list=await (await request('feedback-list',a)).json();
  assert.equal(list.reports.length,3);assert.equal(list.reports[0].message,body.message);
  assert.ok(!JSON.stringify(list).includes(token));assert.ok(!Object.hasOwn(list.reports[0],'id'));
  assert.deepEqual(await (await request('status',h)).json(),before);
  assert.equal(db.prepare('SELECT label FROM tester').get().label,'fixture learner');
 }finally{db.close();}
});
