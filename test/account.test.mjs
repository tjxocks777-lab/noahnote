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
  return {db,kv,hits:()=>hits,id:(op,body,ip='1.1.1.1')=>call('/api/account?op='+op,body,{'cf-connecting-ip':ip}),beta:(op,body,h)=>call('/api/beta?op='+op,body,h)};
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
