// Isolated beta authorization and atomic quota ledger. No note/sync/attachment data.
import { readSyncBody } from './sync.js';
import { MONTHLY_WON } from '../_lib/ai-cost.js';
import { accountTables, accountOp } from '../_lib/account-ledger.js';
import { openKeep, canKeep } from '../_lib/account-keep.js';
import { crashRow, crashTables, crashAdd, crashList } from '../_lib/crash.js';
const json=(status,obj)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const secretFormat=/^[a-f0-9]{64}$/;
const bytes=new TextEncoder();
export const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.encode(x))),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
/* 테스터 코드 (v20261229-C): 손으로 칠 수 있는 여덟 글자. 이용권은 코드에서 바로 계산되므로 따로 저장하지 않는다.
   앱(index.html 의 betaFromCode)과 계산이 같아야 한다. 헷갈리는 0·O·1·I·L 은 쓰지 않는다. */
const CODE='23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const codeToken=code=>hash('noah-code:'+code);
export function randomCode(n=8){let s='';while(s.length<n)for(const v of crypto.getRandomValues(new Uint8Array(16)))if(v<248&&s.length<n)s+=CODE[v%31];return s;}
/* 개발자 아이디 (v20270101-A): Cloudflare Secret DEV_IDS 에 적힌 아이디(쉼표로 여럿)로 로그인하면 이용권 없이 AI 를 쓴다.
   열쇠는 서버 비밀값으로만 계산되고 비밀번호가 맞을 때만 내준다. 만료와 개인 한도가 없지만 모두의 한도와 한 달 비용 울타리는 그대로 지난다.
   DEV_IDS 에서 아이디를 빼면 그 열쇠는 바로 안 듣는다. 아이디는 저장소에 적지 않는다. */
const devIds=env=>canKeep(env)?String(env.DEV_IDS??'').split(',').map(x=>x.normalize('NFKC').trim().toLowerCase()).filter(Boolean):[];
const devToken=(env,name)=>hash('noah-dev:'+name+':'+env.BETA_ADMIN_KEY);
export async function devFor(env,name){return devIds(env).includes(name)?devToken(env,name):'';}
export async function isDev(env,token){
  if(!secretFormat.test(token||''))return false;
  for(const name of devIds(env))if(await devToken(env,name)===token)return true;
  return false;
}
export const rescueHash=(name,code)=>hash('noah-rescue:'+name+':'+code);
const limit=(x,d,maximum=1000000)=>x===undefined||x===''?d:Number.isSafeInteger(Number(x))&&Number(x)>0&&Number(x)<=maximum?Number(x):0;
const feedbackCategories=new Set(['onboarding','ai','sync','mobile','other']);
const dayKey=(now=Date.now())=>new Date(now+9*3600000).toISOString().slice(0,10);
export function scanCreditCost(messages,out,owner=false){
  let textBytes=0,images=0;
  for(const m of messages){for(const p of typeof m.content==='string'?[{type:'text',text:m.content}]:m.content){if(p.type==='text')textBytes+=bytes.encode(p.text).length;else images+=Math.max(1,Math.ceil(p.source.data.length/4000000));}}
  // Conservative prepaid units, not a conversion to KRW. Legacy fallback/retry may make up to 3 provider attempts.
  return (1+Math.ceil(textBytes/4000)+images*4+Math.ceil(out/2000))*(owner?3:1);
}
export async function ledger(env,op,payload){
  if(!env.AI_LEDGER)throw Error('ledger unavailable');
  const stub=env.AI_LEDGER.get(env.AI_LEDGER.idFromName('noah-ai-credit-v1'));
  const res=await stub.fetch('https://ledger.internal/'+op,{method:'POST',body:JSON.stringify(payload)});
  return {status:res.status,body:await res.json()};
}
export async function reserveAI(env,token,owner,credits,fingerprint){
  if(!owner&&!secretFormat.test(token||''))return {status:401,body:{error:'beta_access',message:'테스터 초대 링크가 필요해요.'}};
  const d=limit(env.SCAN_DAILY_LIMIT,30), m=limit(env.SCAN_MONTHLY_LIMIT,900), c=limit(env.AI_GLOBAL_MONTHLY_CREDITS,10000);
  if(!d||!m||!c)return {status:503,body:{error:'usage_unavailable',message:'AI 사용 한도를 확인할 수 없어요.'}};
  try{return await ledger(env,'reserve',{id:owner?'owner':await hash(token),owner,credits,d,m,c,...(fingerprint?{fingerprint,attempt:random()}: {})});}catch{return {status:503,body:{error:'usage_unavailable',message:'AI 사용량을 확인할 수 없어 요청을 중단했어요.'}};}
}
// Internal-only operations; never exposed to the public beta API.
export async function settleAI(env,attempt,outcome){
  try{return await ledger(env,'settle',{attempt,outcome});}catch{return {status:503,body:{error:'usage_unavailable'}};}
}
export async function reserveAlternativeAI(env,attempt){
  const d=limit(env.SCAN_DAILY_LIMIT,30),m=limit(env.SCAN_MONTHLY_LIMIT,900),c=limit(env.AI_GLOBAL_MONTHLY_CREDITS,10000);
  if(!d||!m||!c)return {status:503,body:{error:'usage_unavailable'}};
  try{return await ledger(env,'alternative',{attempt,d,m,c});}catch{return {status:503,body:{error:'usage_unavailable'}};}
}
// 한 달 비용 울타리 (v20261226-A). 장부를 못 읽으면 부르지 않는 쪽으로 멈춘다.
export async function holdCost(env,amount){
  try{return await ledger(env,'cost-hold',{hold:random(),amount,cap:MONTHLY_WON*1000});}catch{return {status:503,body:{error:'usage_unavailable'}};}
}
export async function settleCost(env,hold,amount){
  try{return await ledger(env,'cost-settle',{hold,amount});}catch{return {status:503,body:{error:'usage_unavailable'}};}
}
export async function isAdmin(request,env){
  const key=env.BETA_ADMIN_KEY, utf8=request.headers.get('x-beta-admin-utf8'), legacy=request.headers.get('x-beta-admin');
  let given=legacy||'';
  // HTTP header strings cannot carry arbitrary Unicode. Decode bounded UTF-8
  // bytes without normalization; old ASCII clients remain compatible.
  if(utf8!==null){
    if(legacy!==null||utf8.length>2048||!/^(?:[a-f0-9]{2})+$/.test(utf8))return false;
    try{given=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(utf8.match(/../g),v=>parseInt(v,16)));}catch{return false;}
  }
  if(typeof key!=='string'||key.length<16||given.length<16||given.length>256)return false;
  const a=await hash(key),b=await hash(given);let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;
}
export async function onRequest({request,env}){
  if(request.method!=='POST')return json(405,{error:'method'});
  const url=new URL(request.url);
  if(request.headers.get('Origin')&&request.headers.get('Origin')!==url.origin)return json(403,{error:'origin'});
  const op=url.searchParams.get('op');
  if(!['status','list','create','revoke','feedback','feedback-clear','feedback-list','crash','id-list','id-code'].includes(op))return json(400,{error:'op'});
  if(op==='crash'){   // 로그인도 이용권도 없이 받는다. 칸마다 꼴이 정해져 있어 글을 실어 보낼 수 없다
    const b=await readSyncBody(request,1024,3000);if(b.status)return json(b.status,{error:'body'});
    let row=null;try{row=crashRow(JSON.parse(b.text));}catch{}
    if(!row)return json(400,{error:'crash_format'});
    try{const r=await ledger(env,'crash',row);return json(r.status,r.body);}catch{return json(503,{error:'usage_unavailable'});}
  }
  if(op==='status'||op==='feedback'||op==='feedback-clear'){
    const token=request.headers.get('x-beta-token')||'';
    if(!secretFormat.test(token))return json(401,{error:'beta_access'});
    if(op==='status'&&await isDev(env,token))return json(200,{dev:true});
    let data={};
    if(op==='feedback'){
      const b=await readSyncBody(request,4096,5000);if(b.status)return json(b.status,{error:'body'});
      try{data=JSON.parse(b.text);}catch{return json(400,{error:'body'});}
      if(!data||!feedbackCategories.has(data.category)||typeof data.message!=='string'||!data.message.trim()||data.message.length>500||typeof data.build!=='string'||!/^202[0-9]{5}-INT[0-9]{1,5}-[A-Z0-9-]{1,40}$/.test(data.build)||data.consent!==true)return json(400,{error:'feedback_format',message:'분류, 500자 이하 내용, 전송 동의를 확인해 주세요.'});
      // Do not accept obvious credentials or an invitation link.
      if(/(?:https?:\/\/|#beta=|[a-f0-9]{64}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:sk|AIza)[-_A-Za-z0-9]{12,})/i.test(data.message))return json(400,{error:'feedback_private',message:'링크, 이메일, 인증 정보는 제외하고 보내 주세요.'});
    }
    try{const r=await ledger(env,op,{id:await hash(token),...(op==='feedback'?{category:data.category,message:data.message.trim(),build:data.build}: {})});return json(r.status,r.body);}catch{return json(503,{error:'usage_unavailable'});}
  }
  if(!await isAdmin(request,env))return json(403,{error:'admin_required'});
  let body={};
  if(op!=='list'&&op!=='feedback-list'){const b=await readSyncBody(request,4096,5000);if(b.status)return json(b.status,{error:'body'});try{body=JSON.parse(b.text);}catch{return json(400,{error:'body'});}if(!body||typeof body!=='object')return json(400,{error:'body'});}
  try{
    if(op==='create'){
      const label=typeof body.label==='string'?body.label.trim().slice(0,60):'';
      if(!label)return json(400,{error:'label'});
      const credits=limit(body.credits,1000,100000),daily=limit(body.daily,20,200),days=limit(body.days,14,90);
      if(!credits||!daily||!days)return json(400,{error:'limits'});
      const code=randomCode(),token=await codeToken(code),r=await ledger(env,'create',{id:await hash(token),label,credits,daily,days});
      return json(r.status,r.status===200?{...r.body,link:url.origin+'/start/#beta='+token,code:code.slice(0,4)+'-'+code.slice(4)}:r.body);
    }
    // 비밀번호를 잊은 테스터에게 줄 확인 코드 (v20261230-D). 본인인지는 관리자가 확인하고, 코드는 한 번만 쓸 수 있다
    if(op==='id-list'){const r=await ledger(env,'account-list',{});return json(r.status,r.body);}
    if(op==='id-code'){
      if(typeof body.name!=='string'||!body.name||body.name.length>20)return json(400,{error:'name'});
      const has=await ledger(env,'account-peek',{name:body.name});
      if(has.status!==200||!await openKeep(env,body.name,has.body.keep))return json(409,{error:'no_keep',message:'이 아이디는 되찾을 정보가 아직 없어요. 로그인된 기기에서 앱을 한 번 열면 생겨요.'});
      const code=randomCode(),r=await ledger(env,'account-issue',{name:body.name,code:await rescueHash(body.name,code)});
      return json(r.status,r.status===200?{...r.body,code:code.slice(0,4)+'-'+code.slice(4)}:r.body);
    }
    if(op==='revoke'&&!secretFormat.test(body.id||''))return json(400,{error:'id'});
    const r=await ledger(env,op,{id:body.id});return json(r.status,r.body);
  }catch{return json(503,{error:'usage_unavailable'});}
}
export class AIQuotaLedger{
  constructor(state){this.storage=state.storage;this.sql=this.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS tester (id TEXT PRIMARY KEY,label TEXT NOT NULL,credits INTEGER NOT NULL,daily INTEGER NOT NULL,expires INTEGER NOT NULL,revoked INTEGER NOT NULL DEFAULT 0)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS quota (id TEXT NOT NULL,period TEXT NOT NULL,calls INTEGER NOT NULL,credits INTEGER NOT NULL,PRIMARY KEY(id,period))');
    // Additive-only schema; existing tester and quota rows are never rewritten.
    this.sql.exec('CREATE TABLE IF NOT EXISTS ai_attempt (attempt TEXT PRIMARY KEY,id TEXT NOT NULL,fp TEXT NOT NULL,day TEXT NOT NULL,month TEXT NOT NULL,credits INTEGER NOT NULL,state TEXT NOT NULL,expires INTEGER NOT NULL,alternatives INTEGER NOT NULL DEFAULT 0)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS ai_attempt_lookup ON ai_attempt(id,fp,expires)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS beta_feedback (receipt TEXT PRIMARY KEY,id TEXT NOT NULL,day TEXT NOT NULL,created INTEGER NOT NULL,category TEXT NOT NULL,message TEXT NOT NULL,build TEXT NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS beta_feedback_daily ON beta_feedback(id,day)');
    // 달마다 쓴 돈(1/1000원)과, 아직 결과를 모르는 호출이 잡아 둔 돈. spent 에는 잡아 둔 돈도 들어 있다.
    this.sql.exec('CREATE TABLE IF NOT EXISTS ai_cost (month TEXT PRIMARY KEY,spent INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS ai_cost_hold (hold TEXT PRIMARY KEY,month TEXT NOT NULL,amount INTEGER NOT NULL,created INTEGER NOT NULL)');
    // 노아와 말하기: 날마다, 달마다 답한 횟수와 목소리로 바꾼 글자 수 (v20261230-P)
    this.sql.exec('CREATE TABLE IF NOT EXISTS noah_use (id TEXT NOT NULL,period TEXT NOT NULL,turns INTEGER NOT NULL,chars INTEGER NOT NULL,PRIMARY KEY(id,period))');
    accountTables(this.sql);crashTables(this.sql);
  }
  one(query,...args){return this.sql.exec(query,...args).toArray()[0];}
  count(id,period){return this.one('SELECT calls,credits FROM quota WHERE id=? AND period=?',id,period)||{calls:0,credits:0};}
  bump(id,period,c){this.sql.exec('INSERT INTO quota VALUES(?,?,1,?) ON CONFLICT(id,period) DO UPDATE SET calls=calls+1,credits=credits+excluded.credits',id,period,c);}
  spent(month){return this.one('SELECT spent FROM ai_cost WHERE month=?',month)?.spent||0;}
  live(id,now){const u=this.one('SELECT * FROM tester WHERE id=?',id);return u&&!u.revoked&&u.expires>now?u:null;}
  async fetch(req){let p;try{p=await req.json();}catch{return json(400,{error:'body'});}
    const op=new URL(req.url).pathname.slice(1),now=Date.now(),day=dayKey(now),month=day.slice(0,7);
    return this.storage.transactionSync(()=>{
      if(op.startsWith('account-'))return json(...accountOp(this.sql,op.slice(8),p,now));
      if(op==='crash')return json(...crashAdd(this.sql,p,day,now));
      if(op==='noah'){
        const ok=n=>Number.isSafeInteger(n)&&n>=0;
        if(![p.turns,p.chars,p.turnsEach,p.turnsAll,p.charsEach,p.charsAll,p.charsMonth].every(ok)||p.turns+p.chars<1)return json(400,{error:'noah'});
        if(!p.owner&&!this.live(p.id,now))return json(403,{error:'beta_expired',message:'초대 기간이 끝났거나 이용 권한이 해제됐어요.'});
        const kind=p.kind==='echo'?'echo:':'',world=kind+'global',use=(id,period)=>this.one('SELECT turns,chars FROM noah_use WHERE id=? AND period=?',id,period)||{turns:0,chars:0},id=kind+(p.owner?'owner':p.id),mine=use(id,day),all=use(world,day),whole=use(world,month);
        if(!p.owner&&(p.turns&&mine.turns+p.turns>p.turnsEach||p.chars&&mine.chars+p.chars>p.charsEach))return json(429,{error:'noah_each'});
        if(p.turns&&all.turns+p.turns>p.turnsAll||p.chars&&(all.chars+p.chars>p.charsAll||whole.chars+p.chars>p.charsMonth))return json(429,{error:'noah_all'});
        for(const [who,period] of [[id,day],[world,day],[world,month]])this.sql.exec('INSERT INTO noah_use(id,period,turns,chars) VALUES(?,?,?,?) ON CONFLICT(id,period) DO UPDATE SET turns=turns+excluded.turns,chars=chars+excluded.chars',who,period,p.turns,p.chars);
        return json(200,{turns:mine.turns+p.turns,chars:mine.chars+p.chars});
      }
      if(op==='cost-hold'){
        if(!secretFormat.test(p.hold)||!Number.isSafeInteger(p.amount)||p.amount<1||!Number.isSafeInteger(p.cap)||p.cap<1)return json(400,{error:'cost'});
        const spent=this.spent(month);
        if(spent+p.amount>p.cap)return json(429,{error:'monthly_budget',spent});
        // 답을 끝내 못 받은 호출은 하루 뒤 표만 지운다. 쓴 돈에는 그대로 남는다.
        this.sql.exec('DELETE FROM ai_cost_hold WHERE created<?',now-86400000);
        this.sql.exec('INSERT INTO ai_cost_hold(hold,month,amount,created) VALUES(?,?,?,?)',p.hold,month,p.amount,now);
        this.sql.exec('INSERT INTO ai_cost(month,spent) VALUES(?,?) ON CONFLICT(month) DO UPDATE SET spent=spent+excluded.spent',month,p.amount);
        return json(200,{hold:p.hold,spent:spent+p.amount});
      }
      if(op==='cost-settle'){
        const h=this.one('SELECT * FROM ai_cost_hold WHERE hold=?',p.hold);
        if(!h)return json(409,{error:'hold_closed'});
        if(!Number.isSafeInteger(p.amount)||p.amount<0)return json(400,{error:'cost'});
        this.sql.exec('UPDATE ai_cost SET spent=MAX(0,spent+?) WHERE month=?',p.amount-h.amount,h.month);
        this.sql.exec('DELETE FROM ai_cost_hold WHERE hold=?',p.hold);
        return json(200,{spent:this.spent(h.month)});
      }
      if(op==='settle'||op==='alternative'){
        const a=this.one('SELECT * FROM ai_attempt WHERE attempt=?',p.attempt);
        if(!a||a.state!=='pending')return json(409,{error:'attempt_closed'});
        if(op==='alternative'){
          if(a.alternatives||!this.live(a.id,now)||a.expires<=now)return json(409,{error:'attempt_closed'});
          const gd=this.count('global',day),gm=this.count('global',month);
          if(gd.calls>=p.d||gm.calls>=p.m||gm.credits+a.credits>p.c)return json(429,{error:'global_limit'});
          this.bump('global',day,a.credits);this.bump('global',month,a.credits);
          this.sql.exec('UPDATE ai_attempt SET alternatives=1 WHERE attempt=?',a.attempt);
          return json(200,{globalToday:gd.calls+1,globalMonth:gm.calls+1});
        }
        if(!['success','rejected','unknown'].includes(p.outcome))return json(400,{error:'outcome'});
        // Only confirmed provider rejection refunds personal credits; attempts still count.
        // The global budget is never refunded: it caps outbound calls, including failures.
        if(p.outcome==='rejected')for(const period of [a.day,a.month])this.sql.exec('UPDATE quota SET credits=MAX(0,credits-?) WHERE id=? AND period=?',a.credits,a.id,period);
        this.sql.exec('UPDATE ai_attempt SET state=?,expires=? WHERE attempt=?',p.outcome,now+(p.outcome==='unknown'?600000:p.outcome==='success'?15000:3000),a.attempt);
        return json(200,{used:this.count(a.id,month).credits,today:this.count(a.id,day).calls});
      }
      if(op==='create'){
        if((this.one('SELECT COUNT(*) AS n FROM tester WHERE revoked=0 AND expires>?',now)?.n||0)>=100)return json(409,{error:'tester_limit'});
        this.sql.exec('INSERT INTO tester(id,label,credits,daily,expires) VALUES(?,?,?,?,?)',p.id,p.label,p.credits,p.daily,now+p.days*86400000);
        return json(200,{id:p.id,expires:now+p.days*86400000});
      }
      if(op==='list'){
        const testers=this.sql.exec('SELECT * FROM tester ORDER BY expires DESC LIMIT 500').toArray().map(u=>({...u,used:this.count(u.id,month).credits,today:this.count(u.id,day).calls}));
        return json(200,{testers,day,month,total:this.count('global',month),today:this.count('global',day),won:Math.ceil(this.spent(month)/1000),wonLimit:MONTHLY_WON});
      }
      if(op==='feedback-list'){
        const reports=this.sql.exec('SELECT receipt,created,category,message,build FROM beta_feedback ORDER BY created DESC LIMIT 200').toArray();
        return json(200,{reports,crashes:crashList(this.sql)});
      }
      // 아이디를 지울 때 그 이용권으로 보낸 의견도 지운다. 기간이 끝난 이용권으로도 지울 수 있다 (v20261231-D)
      if(op==='feedback-clear'){this.sql.exec('DELETE FROM beta_feedback WHERE id=?',p.id);return json(200,{ok:true});}
      if(op==='feedback'){
        if(!this.live(p.id,now))return json(403,{error:'beta_expired'});
        if((this.one('SELECT COUNT(*) AS n FROM beta_feedback WHERE id=? AND day=?',p.id,day)?.n||0)>=3||(this.one('SELECT COUNT(*) AS n FROM beta_feedback')?.n||0)>=10000)return json(429,{error:'feedback_limit',message:'피드백 전송 한도에 도달했어요.'});
        const receipt=random().slice(0,24);
        this.sql.exec('INSERT INTO beta_feedback(receipt,id,day,created,category,message,build) VALUES(?,?,?,?,?,?,?)',receipt,p.id,day,now,p.category,p.message,p.build);
        return json(200,{receipt});
      }
      if(op==='revoke'){this.sql.exec('UPDATE tester SET revoked=1 WHERE id=?',p.id);return json(200,{ok:true});}
      const u=p.owner?null:this.live(p.id,now);
      if(!p.owner&&!u)return json(403,{error:'beta_expired',message:'초대 기간이 끝났거나 이용 권한이 해제됐어요.'});
      const d=this.count('global',day),m=this.count('global',month), ud=this.count(p.id,day),um=this.count(p.id,month);
      const status=()=>({day,month,used:um.credits,limit:u?.credits||null,today:ud.calls,daily:u?.daily||null,expires:u?.expires||null});
      if(op==='status')return json(200,status());
      if(op!=='reserve'||!Number.isSafeInteger(p.credits)||p.credits<1)return json(400,{error:'op'});
      if(p.fingerprint){
        if(p.owner||!secretFormat.test(p.fingerprint)||!secretFormat.test(p.attempt))return json(400,{error:'attempt'});
        // Hashes only; no prompt, answer, invite token, or PII is stored here.
        this.sql.exec('DELETE FROM ai_attempt WHERE expires<=?',now);
        if(this.one('SELECT attempt FROM ai_attempt WHERE id=? AND fp=? AND expires>?',p.id,p.fingerprint,now))return json(409,{error:'duplicate_ai_request',message:'같은 AI 요청이 이미 처리 중이거나 최근에 실행됐어요. 추가 차감하지 않았어요.',...status()});
      }
      if(d.calls>=p.d||m.calls>=p.m||m.credits+p.credits>p.c)return json(429,{error:'global_limit',message:'전체 AI 이용 한도에 도달했어요.'});
      if(u&&(ud.calls>=u.daily||um.credits+p.credits>u.credits))return json(429,{error:'beta_limit',message:'개인 AI 이용 한도에 도달했어요.',...status()});
      for(const [id,t] of [['global',day],['global',month],[p.id,day],[p.id,month]])this.bump(id,t,p.credits);
      if(p.fingerprint)this.sql.exec('INSERT INTO ai_attempt(attempt,id,fp,day,month,credits,state,expires) VALUES(?,?,?,?,?,?,?,?)',p.attempt,p.id,p.fingerprint,day,month,p.credits,'pending',now+600000);
      return json(200,{...status(),...(p.fingerprint?{attempt:p.attempt}:{}),used:um.credits+p.credits,today:ud.calls+1,globalToday:d.calls+1,globalMonth:m.calls+1,globalDailyLimit:p.d,globalMonthlyLimit:p.m});
    });
  }
}
