// 아이디·비밀번호 로그인 장부와 테스터 코드 (v20261229-C)
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker,{AIQuotaLedger} from '../worker/index.js';
import {makeKV} from './fake-kv.mjs';
const O='https://app.example';
function app(){
  const db=new DatabaseSync(':memory:');let hits=0;
  const storage={sql:{exec(q,...a){const s=db.prepare(q);if(s.columns().length)return {toArray:()=>s.all(...a)};s.run(...a);return {toArray:()=>[]};}},transactionSync(fn){db.exec('BEGIN');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}};
  const kv=makeKV(),ledger=new AIQuotaLedger({storage}),env={NOAH_KV:kv,BETA_ADMIN_KEY:'fixture-admin-only-123456',AI_LEDGER:{idFromName:x=>x,get:()=>({fetch:(u,o)=>{hits++;return ledger.fetch(new Request(u,o));}})}};
  const call=async(path,body,headers={})=>{const r=await worker.fetch(new Request(O+path,{method:'POST',headers:{origin:O,'content-length':String(Buffer.byteLength(JSON.stringify(body))),...headers},body:JSON.stringify(body)}),env,{});return {status:r.status,...await r.json()};};
  return {db,kv,env,hits:()=>hits,id:(op,body,ip='1.1.1.1')=>call('/api/account?op='+op,body,{'cf-connecting-ip':ip}),beta:(op,body,h)=>call('/api/beta?op='+op,body,h)};
}
const P='a'.repeat(64),Q='b'.repeat(64),BOX='A'.repeat(60),BOX2='B'.repeat(60);
test('같은 아이디는 하나만 생기고, 같은 비밀번호로 다시 누르면 이미 만든 것을 돌려준다',async()=>{
  const a=app();
  assert.deepEqual(await a.id('signup',{name:'노아',proof:P,box:BOX}),{status:200,box:BOX,rev:1});
  const again=await a.id('signup',{name:'노아',proof:P,box:BOX2});assert.equal(again.status,200);assert.equal(again.box,BOX,'첫 상자를 덮어쓰지 않는다');
  assert.equal((await a.id('signup',{name:'노아',proof:Q,box:BOX2})).status,409);
  assert.equal((await a.id('login',{name:'노아',proof:P})).box,BOX);
  assert.equal((await a.id('login',{name:'노아',proof:Q})).status,403);
  assert.equal((await a.id('login',{name:'없음',proof:P})).message,(await a.id('login',{name:'노아',proof:Q})).message,'없는 아이디와 틀린 비밀번호를 구별해 알려 주지 않는다');
  assert.ok(!JSON.stringify(a.db.prepare('SELECT * FROM account').all()).includes(P),'확인값을 그대로 저장하지 않는다');
});
test('형식이 틀린 요청과 다른 사이트의 요청은 장부를 부르지 않고 막는다',async()=>{
  const a=app();
  for(const b of [{name:'a',proof:P,box:BOX},{name:'NOAH',proof:P,box:BOX},{name:'no ah',proof:P,box:BOX},{name:'noah',proof:'x',box:BOX},{name:'noah',proof:P,box:'<b>'},{name:'noah',proof:P},null])assert.equal((await a.id('signup',b)).status,400);
  assert.equal((await a.id('drop',{})).status,400);
  const r=await worker.fetch(new Request(O+'/api/account?op=login',{method:'POST',headers:{origin:'https://evil.example'},body:'{}'}),{},{});assert.equal(r.status,403);
  assert.equal(a.hits(),0);
});
test('여러 번 틀리면 맞는 비밀번호도 잠시 막고, 다른 곳에서 온 주인은 막지 않는다',async()=>{
  const a=app();await a.id('signup',{name:'noah',proof:P,box:BOX});
  for(let i=0;i<10;i++)assert.equal((await a.id('login',{name:'noah',proof:Q},'9.9.9.9')).status,403);
  assert.equal((await a.id('login',{name:'noah',proof:P},'9.9.9.9')).status,429);
  assert.equal((await a.id('login',{name:'noah',proof:P})).status,200);
  a.db.exec('UPDATE account_try SET until=1');
  assert.equal((await a.id('login',{name:'noah',proof:P},'9.9.9.9')).status,200);
});
test('다른 기기가 먼저 고친 상자는 덮어쓰지 않고, 비밀번호를 바꾸면 옛것은 듣지 않는다',async()=>{
  const a=app();await a.id('signup',{name:'noah',proof:P,box:BOX});
  assert.deepEqual(await a.id('save',{name:'noah',proof:P,rev:1,box:BOX2}),{status:200,rev:2});
  const late=await a.id('save',{name:'noah',proof:P,rev:1,box:BOX});assert.equal(late.status,409);assert.equal(late.box,BOX2);assert.equal(late.rev,2);
  assert.equal((await a.id('save',{name:'noah',proof:Q,rev:2,box:BOX})).status,403);
  assert.equal((await a.id('password',{name:'noah',proof:P,next:Q,rev:2,box:BOX})).status,200);
  assert.equal((await a.id('login',{name:'noah',proof:P})).status,403);assert.equal((await a.id('login',{name:'noah',proof:Q})).box,BOX);
});
test('아이디를 지우면 그 아이디의 공책과 사진만 지워지고, 틀린 비밀번호로는 아무것도 안 지워진다',async()=>{
  const a=app(),mine='c'.repeat(64),other='d'.repeat(64);await a.id('signup',{name:'noah',proof:P,box:BOX});
  for(const k of [mine,other]){await a.kv.put('sync:'+k,'{}');for(let i=0;i<250;i++)await a.kv.put('sync:'+k+':a:p'+i,'x');}
  assert.equal((await a.id('delete',{name:'noah',proof:Q,sync:mine})).status,403);assert.equal(a.kv._map.size,502);
  assert.equal((await a.id('delete',{name:'noah',proof:P})).status,400);
  assert.equal((await a.id('delete',{name:'noah',proof:P,sync:mine})).more,true);
  assert.equal((await a.id('login',{name:'noah',proof:P})).status,200,'다 지울 때까지 아이디가 남아 이어서 지울 수 있다');
  assert.equal((await a.id('delete',{name:'noah',proof:P,sync:mine})).ok,true);
  assert.equal(a.kv._map.size,251);assert.ok([...a.kv._map.keys()].every(k=>k.startsWith('sync:'+other)));
  assert.equal((await a.id('login',{name:'noah',proof:P})).status,403);
});
test('테스터 코드는 앱에서 계산한 이용권이 링크와 같고, 헷갈리는 글자를 쓰지 않는다',async()=>{
  const a=app(),admin={'x-beta-admin':'fixture-admin-only-123456'},src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const fromCode=new Function('return '+src.match(/async function betaFromCode\(code\)\{.*\}\n/)[0])();
  for(let i=0;i<20;i++){
    const d=await a.beta('create',{label:'t'+i,credits:30,daily:2,days:1},admin);assert.match(d.code,/^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
    const token=await fromCode(d.code.replace('-','').toLowerCase());assert.equal(d.link,O+'/start/#beta='+token);
    assert.equal((await a.beta('status',{},{'x-beta-token':token})).status,200);
  }
  assert.equal((await a.beta('status',{},{'x-beta-token':await fromCode('22222222')})).status,403);
});
const KEEP={sync:'s'.repeat(64),beta:''},ADMIN={'x-beta-admin':'fixture-admin-only-123456'};
test('확인 코드로 열쇠를 돌려받아 새 비밀번호를 정하고, 쓴 코드와 옛 비밀번호는 다시 듣지 않는다 (v20261230-D)',async()=>{
  const a=app(),invite=await a.beta('create',{label:'민지'},ADMIN),beta=invite.link.split('#beta=')[1],keep={...KEEP,beta};
  await a.id('signup',{name:'noah',proof:P,box:BOX,keep});
  const row=(await a.beta('id-list',{},ADMIN)).ids[0];assert.equal(row.label,'민지');assert.equal(row.ready,1);
  assert.ok(!JSON.stringify(row).includes(KEEP.sync));
  const {code}=await a.beta('id-code',{name:'noah'},ADMIN);assert.match(code,/^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  assert.equal((await a.id('login',{name:'noah',proof:P})).status,200,'코드를 만들어도 원래 비밀번호는 그대로 듣는다');
  const got=await a.id('find',{name:'noah',code});assert.deepEqual(got.keep,keep);
  assert.equal((await a.id('reset',{name:'noah',code,rev:9,next:Q,box:BOX2,keep})).status,409);
  assert.equal((await a.id('reset',{name:'noah',code,rev:got.rev,next:Q,box:BOX2,keep})).status,200);
  assert.equal((await a.id('login',{name:'noah',proof:Q})).box,BOX2);
  assert.equal((await a.id('login',{name:'noah',proof:P})).status,403);
  assert.equal((await a.id('find',{name:'noah',code})).status,403);
  assert.equal((await a.id('reset',{name:'noah',code,rev:2,next:P,box:BOX})).status,403);
});
test('남이 아이디만 알아서는 되찾을 수 없다: 관리자 키, 코드, 기간, 횟수, 아이디가 모두 맞아야 한다',async()=>{
  const a=app();for(const name of ['noah','mina'])await a.id('signup',{name,proof:P,box:BOX,keep:KEEP});
  for(const op of ['id-list','id-code'])assert.equal((await a.beta(op,{name:'noah'},{'x-beta-admin':'wrong-admin-key-000000'})).status,403);
  for(const op of ['list','peek','issue'])assert.equal((await a.id(op,{name:'noah',proof:P,code:'22222222'})).status,400,'관리자 일은 바깥 주소로 부를 수 없다');
  const {code}=await a.beta('id-code',{name:'noah'},ADMIN);
  assert.equal((await a.id('find',{name:'mina',code})).status,403,'다른 아이디에는 못 쓴다');
  const none=await a.id('find',{name:'nobody',code}),bad=await a.id('find',{name:'noah',code:'2222-2222'});assert.equal(none.status,403);assert.equal(none.message,bad.message);
  const raw=JSON.stringify([a.db.prepare('SELECT * FROM account').all(),a.db.prepare('SELECT * FROM account_rescue').all()]);
  assert.ok(!raw.includes(KEEP.sync)&&!raw.includes(code)&&!raw.includes(code.replace('-','')),'열쇠와 코드를 그대로 저장하지 않는다');
  for(let i=0;i<10;i++)await a.id('find',{name:'noah',code:'2222-2222'},'9.9.9.9');
  assert.equal((await a.id('find',{name:'noah',code},'9.9.9.9')).status,429);
  a.db.exec('UPDATE account_rescue SET until=1');assert.equal((await a.id('find',{name:'noah',code})).status,403,'기간이 끝난 코드');
});
test('이미 만든 아이디는 로그인된 기기가 열쇠를 맡긴 뒤부터 되찾을 수 있고, 지우면 함께 지워진다',async()=>{
  const a=app();await a.id('signup',{name:'noah',proof:P,box:BOX});
  assert.equal((await a.beta('id-list',{},ADMIN)).ids[0].ready,0);
  assert.equal((await a.beta('id-code',{name:'noah'},ADMIN)).status,409);
  assert.equal((await a.id('own',{name:'noah',proof:P})).status,409);
  assert.equal((await a.id('keep',{name:'noah',proof:Q,rev:1,keep:KEEP})).status,403,'비밀번호가 맞아야 맡길 수 있다');
  assert.equal((await a.id('keep',{name:'noah',proof:P,rev:1,keep:KEEP})).status,200);
  const first=await a.id('own',{name:'noah',proof:P}),{code}=await a.id('own',{name:'noah',proof:P});assert.match(code,/^(?:[2-9A-HJKMNP-Z]{4}-?){3}$/);
  assert.equal((await a.id('find',{name:'noah',code:first.code})).status,403,'새로 만들면 전 복구 코드는 못 쓴다');
  assert.deepEqual((await a.id('find',{name:'noah',code:code.toLowerCase()})).keep,KEEP);
  a.env.BETA_ADMIN_KEY='another-admin-key-123456';assert.equal((await a.id('find',{name:'noah',code})).error,'no_keep','비밀값이 다르면 열리지 않는다');
  await a.id('delete',{name:'noah',proof:P,sync:'c'.repeat(64)});assert.equal(a.db.prepare('SELECT COUNT(*) n FROM account_rescue').get().n,0);
});
test('아이디를 지울 때 내 이용권으로 보낸 의견만 지워지고, 기간이 끝난 이용권으로도 지울 수 있다 (v20261231-D)',async()=>{
  const a=app(),admin={'x-beta-admin':'fixture-admin-only-123456'},tokens=[];
  for(const label of ['가','나']){const r=await a.beta('create',{label,credits:100,daily:5,days:7},admin);assert.equal(r.status,200);tokens.push(r.token||String(r.url||r.link).match(/[a-f0-9]{64}/)[0]);}
  const say={category:'ai',message:'좋아요',build:'20261230-INT269-CLEAN',consent:true},count=()=>a.db.prepare('SELECT COUNT(*) n FROM beta_feedback').get().n;
  for(const t of tokens)assert.equal((await a.beta('feedback',say,{'x-beta-token':t})).status,200);
  assert.equal((await a.beta('feedback-clear',{},{'x-beta-token':'x'})).status,401);assert.equal(count(),2);
  a.db.exec('UPDATE tester SET expires=1');
  assert.equal((await a.beta('feedback-clear',{},{'x-beta-token':tokens[0]})).status,200);assert.equal(count(),1);
});
test('개발자 아이디는 비밀번호가 맞을 때만 열쇠를 받고, 그 열쇠는 이용권 없이 듣는다 (v20270101-A)',async()=>{
  const a=app();a.env.SCAN_CODE='fixture-code';a.env.GEMINI_API_KEY='k';
  for(const name of ['dev','other'])await a.id('signup',{name,proof:P,box:BOX});
  assert.equal((await a.id('login',{name:'dev',proof:P})).dev,undefined,'DEV_IDS 가 없으면 아무도 개발자가 아니다');
  a.env.DEV_IDS=' Dev , someone';
  assert.equal((await a.id('login',{name:'other',proof:P})).dev,undefined);
  assert.equal((await a.id('login',{name:'dev',proof:Q})).dev,undefined);
  const {dev}=await a.id('login',{name:'dev',proof:P});assert.match(dev,/^[a-f0-9]{64}$/);
  assert.deepEqual(await a.beta('status',{},{'x-beta-token':dev}),{status:200,dev:true});
  assert.equal((await a.beta('list',{},{'x-beta-token':dev})).status,403,'관리자 기능은 열리지 않는다');
  const old=globalThis.fetch;let calls=0;globalThis.fetch=async u=>{calls++;assert.match(String(u),/gemini-3\.5-flash-lite/,'테스터와 같은 모델');return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'{}'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:10,candidatesTokenCount:2}}),{headers:{'content-type':'application/json'}});};
  const scan=async token=>{const body=JSON.stringify({model:'gemini-3.1-flash-lite',messages:[{role:'user',content:'x'}]});return worker.fetch(new Request(O+'/api/scan',{method:'POST',headers:{origin:O,'content-length':String(body.length),'x-beta-token':token},body}),a.env,{});};
  try{
    for(let i=0;i<25;i++)assert.equal((await scan(dev)).status,200,'개인 하루 횟수에 걸리지 않는다');
    assert.ok(a.db.prepare('SELECT spent FROM ai_cost').get().spent>0,'한 달 비용에는 적힌다');
    assert.equal((await scan('e'.repeat(64))).status,403);
    a.db.exec('UPDATE ai_cost SET spent=30000000');assert.equal((await scan(dev)).status,429,'한 달 비용 울타리는 그대로 막는다');
    a.db.exec('UPDATE ai_cost SET spent=0');a.env.DEV_IDS='';const n=calls;
    assert.equal((await scan(dev)).status,403,'목록에서 빼면 바로 안 듣는다');assert.equal(calls,n);
  }finally{globalThis.fetch=old;}
});
