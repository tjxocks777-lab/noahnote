// 아이디·비밀번호 로그인 (v20261229-C). 거절할 요청은 장부를 부르기 전에 막는다. KV 는 아이디를 지울 때만 만진다.
import { readSyncBody } from './sync.js';
import { ledger, hash } from './beta.js';
import { j, store, mapLimit } from '../_lib/kv.js';
const NAME=/^[\p{L}\p{N}_.-]{2,20}$/u, HEX=/^[a-f0-9]{64}$/, BOX=/^[A-Za-z0-9+/]{40,2000}={0,2}$/;
export async function onRequest({request,env}){
  if(request.method!=='POST')return j({error:'method'},405);
  const url=new URL(request.url),op=url.searchParams.get('op');
  if(request.headers.get('Origin')!==url.origin)return j({error:'origin'},403);
  if(!['signup','login','save','password','delete'].includes(op))return j({error:'op'},400);
  const read=await readSyncBody(request,4096,5000);
  if(read.status)return j({error:'body'},read.status);
  let b;try{b=JSON.parse(read.text);}catch{return j({error:'body'},400);}
  const writes=['signup','save','password'].includes(op),changes=op==='save'||op==='password';
  if(!b||typeof b!=='object'||typeof b.name!=='string'||!NAME.test(b.name)||b.name!==b.name.normalize('NFKC').toLowerCase()||typeof b.proof!=='string'||!HEX.test(b.proof)
    ||op==='delete'&&(typeof b.sync!=='string'||!HEX.test(b.sync))||writes&&(typeof b.box!=='string'||!BOX.test(b.box))||changes&&!(Number.isSafeInteger(b.rev)&&b.rev>0)||op==='password'&&(typeof b.next!=='string'||!HEX.test(b.next)))return j({error:'body'},400);
  try{
    const seal=proof=>hash('noah-id:'+b.name+':'+proof);
    const who={name:b.name,proof:await seal(b.proof),ip:(await hash('noah-ip:'+(request.headers.get('CF-Connecting-IP')||'local'))).slice(0,24)};
    if(op==='delete'){
      // 비밀번호가 맞을 때만, 서버에 둔 사진과 공책을 먼저 지우고 아이디는 맨 나중에 지운다. 중간에 끊겨도 다시 눌러 이어서 지울 수 있다
      const me=await ledger(env,'account-login',who);if(me.status!==200)return j(me.body,me.status);
      const s=store(env,'sync'),photos=await s.listStrict(b.sync+':a:');
      await mapLimit(photos.slice(0,200),20,x=>s.delete(x.key));
      if(photos.length>200)return j({more:true});
      await s.delete(b.sync);
    }
    const r=await ledger(env,'account-'+op,{...who,
      ...(writes?{box:b.box}:{}),...(changes?{rev:b.rev}:{}),...(op==='password'?{next:await seal(b.next)}:{})});
    return j(r.body,r.status);
  }catch{return j({error:'unavailable',message:'로그인 서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요.'},503);}
}
