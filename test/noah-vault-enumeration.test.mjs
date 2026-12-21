import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequest} from '../functions/api/vault.js';
import {makeKV} from './fake-kv.mjs';
const origin='https://isolated.invalid', proof='a'.repeat(64);
const packet=new Uint8Array(80);packet[0]=1;packet[1]=1;
let n=0;
function fixture(){
 const id=(++n).toString(16).padStart(24,'0'),kv=makeKV(),owner='vault1:user:'+id,prefix='vault1:versions:'+id+':';
 const call=(op,body)=>onRequest({request:new Request(origin+'/api/vault?op='+op,{method:'POST',headers:{origin,'x-notebook':id,authorization:'Bearer '+proof,'cf-connecting-ip':'int83-'+id,...(body?{'content-length':String(body.length)}:{})},body}),env:{NOAH_KV:kv}});
 const version=i=>String(1760000000000+i)+'-12345678-1234-1234-1234-123456789abc';
 return {kv,call,owner,prefix,version};
}
test('INT83 unknown owner read cannot create an account',async()=>{
 for(const bad of [undefined,false,0,'',{},'broken']){const {kv,call}=fixture();kv.get=async()=>bad;assert.equal((await call('register')).status,503);assert.equal(kv._map.size,0);}
});
test('INT83 orphaned encrypted snapshots cannot be claimed by registration',async()=>{
 const {kv,call,prefix,version,owner}=fixture();await kv.put(prefix+version(0),packet.buffer);assert.equal((await call('register')).status,503);assert.equal(kv._map.has(owner),false);assert.equal(kv._map.size,1);
});
test('INT83 owner changing between registration reads blocks write',async()=>{
 const {kv,call}=fixture();let reads=0;kv.get=async()=>++reads===1?null:'b'.repeat(64);assert.equal((await call('register')).status,503);assert.equal(kv._map.size,0);
});
test('INT83 malformed or foreign list page blocks save and preserves every snapshot',async()=>{
 for(const bad of [undefined,{keys:[],list_complete:'true'},{keys:[{name:'vault1:versions:other:foreign'}],list_complete:true},{keys:[],list_complete:false}]){
  const {kv,call,prefix,version}=fixture();assert.equal((await call('register')).status,200);await kv.put(prefix+version(0),packet.buffer);kv.list=async()=>bad;
  assert.equal((await call('list')).status,503);assert.equal((await call('save',packet)).status,503);assert.equal(kv._map.size,2);
 }
});
test('INT83 duplicate keys and repeated cursor cannot authorize pruning',async()=>{
 for(const mode of ['duplicate','cursor','limit']){const {kv,call,prefix,version}=fixture();await call('register');await kv.put(prefix+version(0),packet.buffer);let i=0;
  kv.list=async()=>({keys:mode==='duplicate'?[{name:prefix+version(0)}]:[],list_complete:false,cursor:mode==='cursor'?'same':String(++i)});
  assert.equal((await call('save',packet)).status,503);assert.equal(kv._map.size,2);
 }
});
test('INT83 successful complete multipage enumeration remains compatible',async()=>{
 const {kv,call,prefix,version}=fixture();await call('register');kv.list=async({cursor})=>cursor?{keys:[{name:prefix+version(1)}],list_complete:true}:{keys:[{name:prefix+version(0)}],list_complete:false,cursor:'next'};
 assert.deepEqual((await (await call('list')).json()).versions,[version(1),version(0)]);
});
test('INT83 malformed read is unavailable, not an encrypted backup or a missing record',async()=>{
 const {kv,call,version}=fixture();await call('register');const get=kv.get;for(const bad of [undefined,{},'bad']){kv.get=async(k,t)=>t==='stream'?bad:get(k,t);assert.equal((await call('read&v='+version(0))).status,503);}
 kv.get=async(k,t)=>t==='stream'?null:get(k,t);assert.equal((await call('read&v='+version(0))).status,404);
});
test('INT83 owner changes after readback: all old snapshots retained',async()=>{
 const {kv,call,prefix,version,owner}=fixture();await call('register');for(let i=0;i<15;i++)await kv.put(prefix+version(i),packet.buffer);
 const get=kv.get;kv.get=async(k,t)=>{if(t==='stream'){await kv.put(owner,'b'.repeat(64));}return get(k,t);};
 assert.equal((await call('save',packet)).status,503);assert.equal([...kv._map.keys()].filter(k=>k.startsWith(prefix)).length,16);
});
test('INT86 unknown snapshot key never silently disappears from listing or authorizes rotation',async()=>{
 const {kv,call,prefix,version}=fixture();await call('register');for(let i=0;i<15;i++)await kv.put(prefix+version(i),packet.buffer);await kv.put(prefix+'unknown-old-format',packet.buffer);
 const before=kv._map.size;assert.equal((await call('list')).status,503);assert.equal((await call('save',packet)).status,503);assert.equal(kv._map.size,before);
});
test('INT86 owner changing after binary read prevents delivery and cancels stream',async()=>{
 const {kv,call,owner,version}=fixture();await call('register');const get=kv.get;let cancelled=false;kv.get=async(k,t)=>{if(t==='stream'){await kv.put(owner,'b'.repeat(64));return new ReadableStream({cancel(){cancelled=true;}});}return get(k,t);};
 assert.equal((await call('read&v='+version(0))).status,503);assert.equal(cancelled,true);
});

// INT89: owner must still be authorized after an asynchronous version listing.
test('INT89 changed owner during enumeration cannot disclose backup versions',async()=>{
 for(const op of ['login','list']){const {kv,call,owner,prefix,version}=fixture();await call('register');await kv.put(prefix+version(0),packet.buffer);const list=kv.list;kv.list=async opts=>{const result=await list(opts);await kv.put(owner,'b'.repeat(64));return result;};const r=await call(op);assert.equal(r.status,503);assert.equal((await r.json()).versions,undefined);assert.equal(kv._map.has(prefix+version(0)),true);}
});
test('INT89 owner re-read error or unknown owner blocks backup list without writes',async()=>{
 for(const bad of [null,undefined,'broken',new Error('unavailable')]){const {kv,call,owner,prefix,version}=fixture();await call('register');await kv.put(prefix+version(0),packet.buffer);const get=kv.get;let reads=0;kv.get=async(k,t)=>{if(k===owner&&++reads===2){if(bad instanceof Error)throw bad;return bad;}return get(k,t);};const r=await call('list');assert.equal(r.status,503);assert.equal((await r.json()).versions,undefined);assert.equal(kv._map.size,2);}
});
