// Account data is encrypted in the browser. Each snapshot has its own immutable key.
import { j, store, mapLimit } from '../_lib/kv.js';
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
const denied=()=>j({error:'로그인 정보를 확인해 주세요.'},403);
const unavailable=()=>j({error:'백업 저장소를 확인할 수 없어요. 기존 자료는 유지됩니다.'},503);
const limited=new Map();
function throttle(key,max){
 const now=Date.now(),v=limited.get(key);
 if(!v||v.exp<now){if(limited.size>4096)limited.clear();limited.set(key,{n:1,exp:now+60000});return false;}
 return ++v.n>max;
}
// Preserve the existing packet format and size cap; stop reading before buffering excess bytes.
export async function readVaultPacket(request,limit=16*1024*1024,ms=30000){
 const declared=request.headers.get('content-length'),size=Number(declared);
 const cancel=target=>{try{if(target)Promise.resolve(target.cancel()).catch(()=>{});}catch(_){}};
 if(!declared||!/^\d+$/.test(declared)||!Number.isSafeInteger(size)||size<64||size>limit){cancel(request.body);return {status:413};}
 if(!request.body?.getReader)return {status:400};
 const reader=request.body.getReader();let timer,expired=false;
 try{
   const deadline=new Promise(resolve=>{timer=setTimeout(()=>{expired=true;resolve({status:408});cancel(reader);},ms);});
   const work=(async()=>{const packet=new Uint8Array(size);let offset=0;
     for(;;){const {done,value}=await reader.read();if(expired)return {status:408};if(done)break;
       if(!(value instanceof Uint8Array)||value.byteLength>size-offset){cancel(reader);return {status:400};}
       packet.set(value,offset);offset+=value.byteLength;
     }
     if(offset!==size||packet[0]!==1||![0,1].includes(packet[1]))return {status:400};
     return {status:200,payload:packet.buffer};
   })();
   return await Promise.race([work,deadline]);
 }catch(_){cancel(reader);return {status:expired?408:400};}
 finally{clearTimeout(timer);try{reader.releaseLock();}catch(_){}}
}
// Verify the immutable snapshot bytes before pruning older recovery points.
// A missing/stale replica is an uncertain outcome, not a reason to delete anything.
export async function verifyVaultPacket(stream,payload,ms=15000){
 if(!stream?.getReader)return false;
 const expected=new Uint8Array(payload),reader=stream.getReader();let expired=false,timer,offset=0;
 const stop=()=>{expired=true;try{Promise.resolve(reader.cancel()).catch(()=>{});}catch(_){}};
 try{
   const work=(async()=>{for(;;){const {done,value}=await reader.read();if(expired)return false;if(done)return offset===expected.length;
     if(!(value instanceof Uint8Array)||value.byteLength>expected.length-offset)return false;
     for(let i=0;i<value.length;i++)if(value[i]!==expected[offset+i])return false;offset+=value.length;
   }})();
   return await Promise.race([work,new Promise(resolve=>{timer=setTimeout(()=>{stop();resolve(false);},ms);})]);
 }catch(_){return false;}finally{clearTimeout(timer);stop();try{reader.releaseLock();}catch(_){}}
}
export async function onRequest({request,env}){
 const u=new URL(request.url);
 if(request.method!=='POST'||request.headers.get('Origin')!==u.origin)return denied();
 const id=request.headers.get('X-Notebook')||'', proof=request.headers.get('Authorization')||'';
 if(!/^[a-f0-9]{24}$/.test(id)||!/^Bearer [a-f0-9]{64}$/.test(proof))return denied();
 const s=store(env,'vault1'),owner='user:'+id, prefix='versions:'+id+':';
 const op=u.searchParams.get('op'),tag=await hash(id+':'+proof), ip=request.headers.get('CF-Connecting-IP')||'local';
 if(throttle(ip,90))return j({error:'잠시 후 다시 시도하세요.'},429);
 let user;
 try{user=await s.get(owner);}catch(_){return unavailable();}
 // Only a confirmed null can authorize creation; an invalid value is not absence.
 if(user!==null&&(typeof user!=='string'||!(/^[a-f0-9]{64}$/.test(user))))return unavailable();
 const index=async()=>{
   const versions=(await s.listStrict(prefix)).map(r=>r.key.slice(prefix.length));
   // Unknown keys are not an empty or complete version list. Never prune on it.
   if(versions.some(v=>!/^\d{13}-[\da-f-]{36}$/.test(v)))throw Error('invalid vault version index');
   return versions.sort().reverse();
 };
 if(op==='register'){
   if(user!==null||throttle(ip+'-new',3))return j({error:'계정을 만들 수 없어요. 잠시 후 다시 시도하세요.'},409);
   // Orphan snapshots must not be claimed by a newly registered owner.
   try{if((await s.listStrict(prefix)).length||await s.get(owner)!==null)return unavailable();}
   catch(_){return unavailable();}
   // A completed PUT is not proof that the requested owner is readable yet.
   // Do not remove or replace an owner on an ambiguous registration outcome.
   try{await s.set(owner,tag);if(await s.get(owner)!==tag)return unavailable();}
   catch(_){return unavailable();}
   return j({ok:true});
 }
 if(user!==tag)return denied();
 if(op==='login'||op==='list'){
   try{const versions=await index();if(await s.get(owner)!==tag)return unavailable();return j({versions});}catch(_){return unavailable();}
 }
 if(op==='read'){
   const v=u.searchParams.get('v')||'';if(!/^\d{13}-[\da-f-]{36}$/.test(v))return denied();
   let val;
   try{val=await s.get(prefix+v,'stream');}catch(_){return unavailable();}
   if(val===null)return j({error:'아직 표시할 수 없는 버전이에요. 잠시 후 다시 확인하세요.'},404);
   if(!(val instanceof ReadableStream))return unavailable();
   try{if(await s.get(owner)!==tag)throw Error('owner changed');}
   catch(_){try{Promise.resolve(val.cancel()).catch(()=>{});}catch(_){}return unavailable();}
   return new Response(val,{headers:{'Content-Type':'application/octet-stream','Cache-Control':'no-store'}});
 }
 if(op==='erase'){
   // 주인이 직접 지울 때만. 백업을 먼저, 계정을 맨 나중에 지워서 중간에 끊겨도 다시 눌러 이어서 지울 수 있다 (v20261231-D)
   try{
     const versions=await index();await mapLimit(versions.slice(0,200),20,v=>s.delete(prefix+v));
     if(versions.length>200)return j({more:true});
     if(await s.get(owner)!==tag)return unavailable();
     await s.delete(owner);return j({ok:true});
   }catch(_){return unavailable();}
 }
 if(op!=='save')return denied();
 if(throttle(id+'-save',6))return j({error:'저장 요청이 너무 많아요. 1분 뒤 다시 시도하세요.'},429);
 const received=await readVaultPacket(request);
 if(received.status!==200)return j({error:received.status===413?'백업 파일은 16MB까지 저장할 수 있어요.':received.status===408?'백업 전송 시간이 초과됐어요.':'저장 형식을 확인하세요.'},received.status);
 const payload=received.payload;
 const version=Date.now()+'-'+crypto.randomUUID();
 let older;
 try{older=await index();if(older.includes(version)||await s.get(owner)!==tag)return unavailable();}
 catch(_){return unavailable();}
 // A thrown PUT can still have committed. Preserve all prior snapshots and
 // surface an uncertain outcome instead of trying to undo or rotate them.
 try{await s.set(prefix+version,payload);}catch(_){return unavailable();}
 // Never rotate the last working snapshot on a failed or unverified write.
 try{if(!await verifyVaultPacket(await s.get(prefix+version,'stream'),payload))return j({error:'백업 저장 확인 대기 · 이전 버전을 유지했어요.'},503);}
 catch(_){return j({error:'백업 저장 확인 대기 · 이전 버전을 유지했어요.'},503);}
 // If the owner cannot be confirmed after the write, keep every recovery point.
 try{if(await s.get(owner)!==tag)return unavailable();}catch(_){return unavailable();}
 // Rotation is optional, not part of proving this write. A stale list or
 // a concurrent save must not authorize removal of old recovery points.
 const observed=[version,...older];
 let rotationDeferred=false,versions=observed;
 if(older.length>13){
   let after=null;
   try{after=await index();}catch(_){}
   // Only rotate a stable, fully enumerated set with the new version first.
   // KV remains eventually consistent: this is not a distributed lock/CAS.
   const stable=Array.isArray(after)&&after.length===observed.length&&after.every((v,i)=>v===observed[i]);
   try{if(await s.get(owner)!==tag)return unavailable();}catch(_){return unavailable();}
   if(stable){
     // Bound the cleanup to the oldest excess versions; avoid a large
     // deletion burst if earlier saves had to defer retention.
     const candidates=older.slice(Math.max(13,older.length-16));
     const outcomes=await Promise.allSettled(candidates.map(v=>s.delete(prefix+v)));
     const removed=new Set(candidates.filter((_,i)=>outcomes[i].status==='fulfilled'));
     versions=observed.filter(v=>!removed.has(v));rotationDeferred=versions.length>14;
   }else{rotationDeferred=true;}
 }
 return j({version,versions,...(rotationDeferred?{rotationDeferred:true}:{})});
}
