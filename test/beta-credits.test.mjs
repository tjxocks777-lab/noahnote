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
