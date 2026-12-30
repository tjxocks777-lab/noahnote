// 한 달 AI 비용 울타리 — 실제 장부(SQLite)와 실제 스캔 경로로, 어떤 길로도 3만 원을 넘지 않는지 본다 (v20261226-A)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {AIQuotaLedger,onRequest as beta,holdCost,settleCost} from '../functions/api/beta.js';
import {onRequest as scan} from '../functions/api/scan.js';
import {MONTHLY_WON,PRICE,worstCost,actualCost,milliWon} from '../functions/_lib/ai-cost.js';

const CAP=MONTHLY_WON*1000,ADMIN='fixture-admin-only-123456',HAIKU='claude-haiku-4-5-20251001';
const month=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,7);
const wrangler=readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8');
const VARS=JSON.parse(/"vars": (\{[^}]*\})/.exec(wrangler)[1]);
function setup(over={}){
  const db=new DatabaseSync(':memory:');
  const storage={sql:{exec(query,...params){const stmt=db.prepare(query);if(stmt.columns().length)return {toArray:()=>stmt.all(...params)};stmt.run(...params);return {toArray:()=>[]};}},transactionSync(fn){db.exec('BEGIN');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}};
  const ledger=new AIQuotaLedger({storage});
  const env={...VARS,SCAN_CODE:'owner',BETA_ADMIN_KEY:ADMIN,GEMINI_API_KEY:'g',ANTHROPIC_API_KEY:'a',AI_LEDGER:{idFromName:x=>x,get:()=>({fetch:(u,o)=>ledger.fetch(new Request(u,o))})},...over};
  const spent=()=>db.prepare('SELECT spent FROM ai_cost WHERE month=?').get(month())?.spent||0;
  const fill=v=>db.prepare('INSERT INTO ai_cost VALUES(?,?) ON CONFLICT(month) DO UPDATE SET spent=excluded.spent').run(month(),v);
  let n=0;
  const call=(model,headers={'x-scan-code':'owner'},max=8000)=>scan({env,request:new Request('https://app.example/api/scan',{method:'POST',headers,body:JSON.stringify({model,max_tokens:max,messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:'image/jpeg',data:'AAAA'}},{type:'text',text:'문제 '+(++n)}]}]})})});
  const admin=(op,body={})=>beta({env,request:new Request('https://app.example/api/beta?op='+op,{method:'POST',headers:{'x-beta-admin':ADMIN},body:JSON.stringify(body)})}).then(r=>r.json());
  const tester=async()=>({'x-beta-token':(await admin('create',{label:'t'})).link.split('#beta=')[1]});
  return {db,env,spent,fill,call,admin,tester};
}
const gem=(input=2000,out=3000,think=100)=>Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'{}'}]}}],usageMetadata:{promptTokenCount:input,candidatesTokenCount:out,thoughtsTokenCount:think}});
const claude=(input=2000,out=3000)=>Response.json({type:'message',content:[{type:'text',text:'{}'}],stop_reason:'end_turn',usage:{input_tokens:input,output_tokens:out}});
const refuse=(code,status)=>Response.json({error:{code,status}},{status:code});
async function provider(fn,work){const real=globalThis.fetch,calls=[];globalThis.fetch=async(url,o)=>{calls.push(String(url));return fn(String(url),calls.length,o);};try{return await work(calls);}finally{globalThis.fetch=real;}}

test('앱이 부를 수 있는 모델은 모두 단가가 있고, 단가를 모르면 부르지 않는다',()=>{
  const src=readFileSync(new URL('../functions/api/scan.js',import.meta.url),'utf8');
  const models=[...src.matchAll(/^const (?:CLAUDE|GEMINI|FALLBACK) = (.*);$/gm)].flatMap(m=>m[1].match(/'[^']+'/g).map(x=>x.slice(1,-1)));
  models.push(/MIND = '([^']+)'/.exec(readFileSync(new URL('../functions/api/noah.js',import.meta.url),'utf8'))[1]);   // 노아와 말하기
  assert.deepEqual([...new Set(models)].sort(),Object.keys(PRICE).sort());
  assert.throws(()=>milliWon('new-model',1,1),/cost_unknown/);
  assert.equal(src.match(/boundedProviderFetch\(/g).length,3,'돈이 나가는 호출은 paidFetch 한 곳만 지난다 (정의 1 + paidFetch 안 2)');
  assert.match(wrangler,/"name": "AI_LEDGER", "class_name": "AIQuotaLedger"/,'장부가 없으면 울타리도 없다');
});

test('미리 잡는 값은 실제 값보다 크다: 한글, 사진, 소리, 생각 토큰',()=>{
  const m=c=>[{role:'user',content:c}];
  for(const model of Object.keys(PRICE)){
    const image=model.startsWith('gemini')?1120:1568,think=model.startsWith('gemini')?8000:0;
    assert.ok(worstCost(model,m([{type:'text',text:'가'.repeat(1000)},{type:'image',source:{data:'AAAA'}}]),8000)>=milliWon(model,3000+image,8000+think),model);
  }
  // 앱이 보내는 90초 녹음: 16kHz 16비트
  const wav=Buffer.alloc(44+32000*90);wav.write('RIFF');wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt32LE(32000,28);
  const say=worstCost('gemini-3.5-flash-lite',m([{type:'audio',source:{data:wav.toString('base64')}}]),2000);
  assert.ok(say>=milliWon('gemini-3.5-flash-lite',90*32,4000)&&say<20000,String(say));
  // 머리를 속인 소리는 가장 느린 녹음으로 본다
  assert.ok(worstCost('gemini-3.5-flash-lite',m([{type:'audio',source:{data:'UklG'+'A'.repeat(400000)}}]),1)>=milliWon('gemini-3.5-flash-lite',300*32,2));
});

test('답이 오면 제공자가 알려 준 실제 사용량만 남고, 관리자 화면과 답 머리에 원으로 보인다',async()=>{
  const s=setup();
  await provider(url=>url.includes('anthropic')?claude():gem(),async()=>{
    const r=await s.call('gemini-3.5-flash-lite');assert.equal(r.status,200);
    const one=milliWon('gemini-3.5-flash-lite',2000,3100);
    assert.equal(s.spent(),one);assert.equal(r.headers.get('X-AI-Won'),Math.ceil(one/1000)+'/30000');
    await s.call(HAIKU);assert.equal(s.spent(),one+milliWon(HAIKU,2000,3000));
    const t=await s.call('claude-sonnet-4-6',await s.tester());
    assert.equal(t.status,200);assert.equal(t.headers.get('X-AI-Won'),null,'테스터에게는 비용을 보이지 않는다');
  });
  const list=await s.admin('list');assert.equal(list.won,Math.ceil(s.spent()/1000));assert.equal(list.wonLimit,30000);
});

test('거절된 호출은 0원, 다시 부른 호출과 대신 부른 모델은 따로 센다, 모르는 결과는 잡은 돈 그대로',async()=>{
  const s=setup();
  await provider((url,n)=>url.includes('anthropic')?claude():n===1?refuse(400,'INVALID_ARGUMENT'):refuse(429,'RESOURCE_EXHAUSTED'),async calls=>{
    assert.equal((await s.call('gemini-3.8-flash')).status,200);assert.equal(calls.length,3);
    assert.equal(s.spent(),milliWon(HAIKU,2000,3000));
  });
  for(const bad of [()=>{throw Error('끊김');},()=>new Response('{',{status:200}),()=>Response.json({error:{}},{status:500}),()=>Response.json({candidates:[{content:{parts:[{text:'{}'}]}}]})]){
    const before=s.spent();
    await provider(bad,()=>s.call('gemini-3.8-flash'));
    assert.ok(s.spent()-before>=milliWon('gemini-3.8-flash',1120,16000),'결과를 모르면 가장 비싼 값으로 남는다');
  }
});

test('한도에 닿으면 제공자를 한 번도 부르지 않고, 테스터 개인 크레딧은 돌려준다',async()=>{
  const s=setup(),h=await s.tester();s.fill(CAP-1000);
  await provider(()=>gem(),async calls=>{
    for(const model of Object.keys(PRICE)){const r=await s.call(model);assert.equal(r.status,429);assert.match((await r.json()).message,/한도에 도달/);}
    assert.equal((await s.call('',h)).status,429);
    assert.deepEqual(calls,[]);
  });
  assert.equal(s.spent(),CAP-1000);
  assert.equal((await s.admin('list')).testers[0].used,0);
});

test('대신 부를 모델의 자리가 없으면 거기서 멈춘다',async()=>{
  const s=setup(),msg=[{role:'user',content:[{type:'image',source:{data:'AAAA'}},{type:'text',text:'문제 1'}]}],lite=worstCost('gemini-3.1-flash-lite',msg,8000);
  assert.ok(lite<worstCost(HAIKU,msg,8000));s.fill(CAP-lite);
  await provider(()=>refuse(429,'RESOURCE_EXHAUSTED'),async calls=>{
    assert.equal((await s.call('gemini-3.1-flash-lite')).status,429);
    assert.equal(calls.length,1);assert.match(calls[0],/gemini/);
  });
  assert.equal(s.spent(),CAP-lite);
});

test('한꺼번에 몰리고 답이 모두 가장 비싸게 와도 3만 원을 넘지 않는다',async()=>{
  const s=setup({SCAN_DAILY_LIMIT:'100000',SCAN_MONTHLY_LIMIT:'100000',AI_GLOBAL_MONTHLY_CREDITS:'1000000'});let real=0,peak=0;
  await provider(async(url,_n,o)=>{
    await new Promise(r=>setTimeout(r,1));
    const model=url.includes('anthropic')?JSON.parse(o.body).model:/models\/([^:]+)/.exec(url)[1],g=model.startsWith('gemini');
    real+=milliWon(model,g?1200:1650,g?16000:8000);peak=Math.max(peak,s.spent());
    return g?gem(1200,8000,8000):claude(1650,8000);
  },async calls=>{
    const models=Object.keys(PRICE);let stopped=0;
    for(let round=0;round<60;round++){const rs=await Promise.all(Array.from({length:20},(_,i)=>s.call(models[(round+i)%models.length])));stopped+=rs.filter(r=>r.status===429).length;}
    assert.ok(stopped>0,'한도에 닿아야 한다');assert.ok(calls.length>100);
  });
  assert.ok(real<=CAP&&real>CAP*0.98,String(real));assert.ok(peak<=CAP);assert.equal(s.spent(),real);
});

test('장부를 못 읽으면 부르지 않고, 다음 달에는 새로 세며, 늦은 답은 지난달에 적힌다',async t=>{
  const s=setup(),ok=s.env.AI_LEDGER.get();
  s.env.AI_LEDGER.get=()=>({fetch:(u,o)=>u.endsWith('cost-hold')?Promise.reject(Error('down')):ok.fetch(u,o)});
  await provider(()=>gem(),async calls=>{assert.equal((await s.call(HAIKU)).status,503);assert.equal((await s.call('',await s.tester())).status,503);assert.deepEqual(calls,[]);});
  const x=setup();
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-31T14:59:00Z')});   // 한국 12월 31일 23:59
  const held=await holdCost(x.env,CAP);assert.equal(held.status,200);assert.equal((await holdCost(x.env,1)).status,429);
  t.mock.timers.setTime(Date.parse('2026-12-31T15:00:30Z'));                        // 한국 1월 1일
  assert.equal((await holdCost(x.env,5000)).status,200);
  assert.equal((await settleCost(x.env,held.body.hold,7000)).status,200);
  assert.equal((await settleCost(x.env,held.body.hold,0)).status,409,'같은 답을 두 번 고쳐 적지 않는다');
  assert.deepEqual(x.db.prepare('SELECT * FROM ai_cost ORDER BY month').all().map(r=>({...r})),[{month:'2026-12',spent:7000},{month:'2027-01',spent:5000}]);
});

test('테스터 5명이 받은 몫을 사진으로 끝까지 써도 하루 횟수와 한 달 비용 안이다',()=>{
  const calls=5*1000/10,each=milliWon('gemini-3.5-flash-lite',2500,8000);   // 사진 한 장 10크레딧, 기본 1000크레딧
  assert.ok(calls*each<CAP*0.65,String(calls*each));
  assert.ok(Number(VARS.SCAN_DAILY_LIMIT)>=5*20+50);
  assert.ok(Number(VARS.SCAN_MONTHLY_LIMIT)>=Number(VARS.SCAN_DAILY_LIMIT)*30);
});
