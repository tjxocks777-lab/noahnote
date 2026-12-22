// Only isolated tests: real Worker and SQLite quota ledger, deterministic fake upstream.
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import worker,{AIQuotaLedger} from '../worker/index.js';
import {makeKV} from './fake-kv.mjs';
const db=new DatabaseSync(':memory:');
const storage={sql:{exec(query,...params){
  const stmt=db.prepare(query);if(stmt.columns().length)return {toArray:()=>stmt.all(...params)};
  stmt.run(...params);return {toArray:()=>[]};
}},transactionSync(fn){db.exec('BEGIN');try{let v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}};
const ledger=new AIQuotaLedger({storage});let calls=0;
assert.ok(process.env.NOAH_FIXTURE_ADMIN_KEY?.length>=16,'isolated ephemeral key required');
const env={NOAH_KV:makeKV(),BETA_ADMIN_KEY:process.env.NOAH_FIXTURE_ADMIN_KEY,SCAN_CODE:'isolated-owner-only',GEMINI_API_KEY:'fixture-only',AI_LEDGER:{idFromName:x=>x,get:()=>({fetch:(url,options)=>ledger.fetch(new Request(url,options))})},ASSETS:{fetch:async req=>{
  const pathname=new URL(req.url).pathname,file=pathname==='/'?'index.html':pathname.slice(1);
  if(!/^[a-zA-Z0-9_.-]+$/.test(file))return new Response(null,{status:404});
  try{return new Response(readFileSync(resolve(file)),{headers:{'Content-Type':({'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.icc':'application/octet-stream','.css':'text/css','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'})[extname(file)]||'text/plain'}});}catch{return new Response(null,{status:404});}
}}};
globalThis.fetch=async(url,opts)=>{
  assert.match(String(url),/^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.equal(opts.headers['x-goog-api-key'],'fixture-only');
  calls++;
  const prompt=JSON.parse(opts.body).contents[0].parts.map(p=>p.text||'').join(' ');
  const parts=JSON.parse(opts.body).contents[0].parts;
  const img=parts.find(p=>p.inline_data)?.inline_data;
  if(img){
    assert.equal(img.mime_type,'image/jpeg');
    const image=Buffer.from(img.data,'base64');
    assert.ok(image.length>100&&image[0]===255&&image[1]===216&&image.at(-2)===255&&image.at(-1)===217,'actual JPEG reaches AI provider adapter');
    assert.match(prompt,/학습 자료/);
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify([{kind:'note',title:'PDF QA fixture',content:'NOAH PDF QA isolated response',uncertain:''}])}]}}],usageMetadata:{promptTokenCount:100,candidatesTokenCount:20}});
  }
  assert.match(prompt,/2 \+ 2/);
  return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({reason:'기초 확인',explanation:'격리 검증 AI: 2 + 2 = 4',question:'3 + 2는?',keyPoint:'덧셈',action:'다시 풀기'})}]}}],usageMetadata:{promptTokenCount:100,candidatesTokenCount:20}});
};
const server=createServer(async(req,res)=>{
 try{
  const base='http://127.0.0.1:'+server.address().port;
  if(req.url==='/__legacy-entry'){res.setHeader('Content-Type','text/html');res.end('<html><script>navigator.serviceWorker.register("/__legacy-sw.js",{scope:"/"})</script></html>');return;}
  if(req.url==='/__legacy-sw.js'){res.setHeader('Content-Type','application/javascript');res.setHeader('Service-Worker-Allowed','/');res.end(`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin===self.location.origin&&(u.pathname==='/'||/^\\/[^/]+\\.(js|css)$/.test(u.pathname)))e.respondWith(new Response('legacy cache',{headers:{'Content-Type':'text/plain'}}));});`);return;}
  if(req.url==='/__fixture_counters'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({calls}));return;}
  const chunks=[];for await(const c of req)chunks.push(c);
  const r=await worker.fetch(new Request(base+req.url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(chunks)})}),env,{});
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
 }catch(e){console.error(e);res.statusCode=500;res.end('isolated fixture error');}
});
server.listen(Number(process.env.PORT||8788),'127.0.0.1',()=>console.log('isolated fixture ready'));
