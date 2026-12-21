// Read-only verification after a separate deployment. No KV, AI, cron, or device writes.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {RELEASE} from '../worker/release.js';
const sw=readFileSync(new URL('../sw.js',import.meta.url));
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const hashes=JSON.parse(sw.toString().match(/const RELEASE_HASHES = Object\.freeze\((\{[\s\S]*?\})\);/)[1]);
const expected=Object.freeze({...hashes,'sw.js':sha256(sw)});
const fileBytes=Object.fromEntries(Object.keys(expected).map(name=>[name,readFileSync(new URL('../'+(name==='./'?'index.html':name),import.meta.url)).byteLength]));
const noStore=r=>(r.headers.get('cache-control')||'').split(',').some(s=>s.trim().toLowerCase()==='no-store');
async function readBounded(res,max,signal){
 if(!res.body)throw Error('missing response body');
 const reader=res.body.getReader(), chunks=[];let bytes=0, done=false;
 const cancel=()=>{try{void reader.cancel().catch(()=>{});}catch(_){}};
 signal.addEventListener('abort',cancel,{once:true});
 try{
  signal.throwIfAborted();
  for(;;){const part=await reader.read();signal.throwIfAborted();if(part.done){done=true;break;}
   bytes+=part.value.byteLength;if(bytes>max)throw Error('response exceeds expected byte limit');chunks.push(part.value);
  }
  return Buffer.concat(chunks,bytes);
 }finally{signal.removeEventListener('abort',cancel);if(!done)cancel();try{reader.releaseLock();}catch(_){}}
}
export async function verifyRelease(origin,fetcher=fetch){
 const target=new URL(origin);
 if(target.protocol!=='https:'||target.username||target.password||target.pathname!=='/'||target.search||target.hash)throw Error('Pass an explicit HTTPS origin only');
 const get=async(path,max,requireNoStore=false)=>{
  const signal=AbortSignal.timeout(15000);
  const r=await fetcher(new URL(path,target),{method:'GET',redirect:'error',cache:'no-store',credentials:'omit',signal});
  if(r.status!==200){try{void r.body?.cancel().catch(()=>{});}catch(_){}throw Error(path+' HTTP '+r.status);}
  if(requireNoStore&&!noStore(r)){try{void r.body?.cancel().catch(()=>{});}catch(_){}throw Error(path==='/api/health'?'health cache policy mismatch':'root cache policy mismatch');}
  return readBounded(r,max,signal);
 };
 const checkHealth=async()=>{
  const raw=await get('/api/health',4096,true);
  const meta=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
  for(const [k,v] of Object.entries(RELEASE))if(meta?.[k]!==v)throw Error('health '+k+' mismatch');
 };
 await checkHealth();
 const files=Object.entries(expected);
 // Check every asset separately, then check the worker again for mixed-version rollout.
 for(let offset=0;offset<files.length;offset+=4){
  await Promise.all(files.slice(offset,offset+4).map(async([name,digest])=>{
   const path=name==='./'?'/':'/'+name;
   const raw=await get(path,fileBytes[name],path==='/'||path==='/index.html');
   if(raw.length!==fileBytes[name]||sha256(raw)!==digest)throw Error(path+' bytes mismatch');
  }));
 }
 // Invite routing must deliver the same exact bytes, even to an old PWA client.
 const inviteFiles=Object.keys(hashes).filter(name=>name!=='./'&&name!=='manifest.webmanifest');
 for(let offset=0;offset<inviteFiles.length;offset+=4){
   await Promise.all(inviteFiles.slice(offset,offset+4).map(async name=>{
     const path=name==='index.html'?'/start/':'/start/'+name;
     const raw=await get(path,fileBytes[name],true);
     if(raw.length!==fileBytes[name]||sha256(raw)!==expected[name])throw Error(path+' bytes mismatch');
   }));
 }
 // Verify the only two intended redirects without following arbitrary targets.
 for(const [path,status,location] of [['/start',308,'/start/'],['/start/manifest.webmanifest',307,'/manifest.webmanifest']]){
   const r=await fetcher(new URL(path,target),{method:'GET',redirect:'manual',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});
   try{if(r.status!==status||r.headers.get('location')!==location||!noStore(r))throw Error(path+' invite redirect mismatch');}
   finally{try{void r.body?.cancel().catch(()=>{});}catch(_){}}
 }
 await checkHealth();
 return {...RELEASE,files:files.length,inviteFiles:inviteFiles.length,status:'read-only release verification passed'};
}
// Known nonpublic files should never be served. Do not read or print their bodies.
const PRIVATE_PROBES=Object.freeze(['/index.html.orig','/wrangler.jsonc','/worker/index.js','/worker/release.js','/functions/api/sync.js','/test/verify-deployed-release.mjs','/.assetsignore','/.env','/start/sw.js','/start/.env','/start/wrangler.jsonc','/start/worker/index.js']);
export async function verifyPrivatePaths(origin,fetcher=fetch){
 const target=new URL(origin);
 if(target.protocol!=='https:'||target.username||target.password||target.pathname!=='/'||target.search||target.hash)throw Error('Pass an explicit HTTPS origin only');
 for(const path of PRIVATE_PROBES){
  const r=await fetcher(new URL(path,target),{method:'GET',redirect:'manual',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});
  try{if(![403,404].includes(r.status))throw Error('nonpublic path not blocked: '+path+' HTTP '+r.status);}
  finally{try{void r.body?.cancel().catch(()=>{});}catch(_){}}
 }
 return {privatePaths:PRIVATE_PROBES.length,status:'known nonpublic paths blocked'};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(process.argv.length!==3){console.error('Usage: node test/verify-deployed-release.mjs https://explicit-candidate-or-production-origin');process.exitCode=2;}
 else try{const release=await verifyRelease(process.argv[2]);const privacy=await verifyPrivatePaths(process.argv[2]);console.log(JSON.stringify({...release,privatePaths:privacy.privatePaths}));}catch(e){console.error(e.message);process.exitCode=1;}
}
