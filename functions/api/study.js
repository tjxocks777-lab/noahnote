import {j,store} from '../_lib/kv.js';
const valid=k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k);
const hex=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const counters=new Map();
export async function onRequest({request,env}){
 const u=new URL(request.url),op=u.searchParams.get('op');
 if(request.method!=='POST'||request.headers.get('origin')!==u.origin)return j({error:'잘못된 요청이에요.'},403);
 const id=request.headers.get('x-study');
 if(!valid(id))return j({error:'잘못된 링크예요.'},400);
 const ip=(request.headers.get('CF-Connecting-IP')||'unknown')+op,now=Date.now();
 if(counters.size>3000)counters.clear();
 let c=counters.get(ip);if(!c||now>c.exp){c={exp:now+60000,n:0};counters.set(ip,c);}
 if(++c.n>(op==='create'?5:40))return j({error:'1분 뒤 다시 시도하세요.'},429);
 const s=store(env,'study1'),key='desk:'+id,meta='closed:'+id,results='marks:'+id+':',admin=request.headers.get('x-manager');
 if(await s.get(meta))return j({error:'종료된 문제집이에요.'},410);
 const doc=await s.get(key,'json');
 if(op==='create'){
   if(!valid(admin)||doc)return j({error:'새 링크를 만들어 주세요.'},409);
   const box=await request.text();
   if(!/^[a-f0-9]{64,1400000}$/.test(box))return j({error:'문항 수를 줄여 주세요.'},413);
   const expiration=Math.floor(now/1000)+7*86400;
   await env.NOAH_KV.put('study1:'+key,JSON.stringify({box,admin:await hex(admin),expiration}),{expiration});
   return j({expiration});
 }
 if(!doc||doc.expiration*1000<=now)return j({error:'문제집을 찾지 못했어요. 새 링크는 잠시 후 다시 열어 주세요.'},404);
 if(op==='read')return j({box:doc.box,expiration:doc.expiration});
 if(op==='close'){
   if(!valid(admin)||doc.admin!==await hex(admin))return j({error:'개설자만 종료할 수 있어요.'},403);
   await env.NOAH_KV.put('study1:'+meta,'1',{expirationTtl:7*86400+120});
   await s.delete(key);
   return j({ok:true});
 }
 if(op==='scores'||op==='finish'){
   const list=await s.list(results);
   if(op==='scores')return j({scores:list.map(x=>x.metadata?.box).filter(Boolean).slice(0,50)});
   const box=await request.text(),peer=request.headers.get('x-peer');
   if(doc.expiration-now/1000<65||!valid(peer)||!/^[a-f0-9]{64,850}$/.test(box))return j({error:'결과를 기록할 수 없어요.'},400);
   if(list.length>=50&&!list.some(x=>x.key===results+peer))return j({error:'참여 정원은 50명이에요.'},409);
   await env.NOAH_KV.put('study1:'+results+peer,'1',{expiration:doc.expiration,metadata:{box}});
   return j({ok:true});
 }
 return j({error:'잘못된 요청이에요.'},400);
}
