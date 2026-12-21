import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const code=cut(' const vaultReceiptSearch=new WeakMap();',' function accountStatus(t){');
const backup=cut(' async function backup(auto=false){',' function drawVersions(){');
const id='a'.repeat(24),v='1766200000000-12345678-1234-1234-1234-123456789abc';
const packet=new Uint8Array(80).fill(8), blob=new Blob([packet]);
function fixture(map=new Map()){
 const a={id,auto:false},calls=[];let fail=false,valid=true;
 const storage={getItem:k=>{if(fail)throw Error('storage');return map.get(k)??null;},setItem:(k,x)=>{if(fail)throw Error('storage');map.set(k,x);},removeItem:k=>{if(fail)throw Error('storage');map.delete(k);}};
 const ctx=vm.createContext({localStorage:storage,VAULT_LIMIT:16*1024*1024,crypto,hex:b=>Buffer.from(b).toString('hex'),Blob,account:a,busy:false,dirty:2,autoTimer:0,lastAuto:0,loadFailed:false,allSubjects:{A:{}},Rescue:{pause:()=>false,has:x=>!!x?.A},lsGet:()=>null,SYNC_PASS_KEY:'sync',buildBackupJson:async()=>JSON.stringify({subjects:{A:{}}}),pack:async()=>blob,unpack:async()=>({subjects:{A:{}}}),vault:async(a,op)=>{calls.push(op);if(op==='save')return {version:v,versions:[v]};if(op==='list')return {versions:[v]};return packet;},accountStatus:s=>a.status=s,el:()=>null,clearTimeout,autoQueue(){},drawVersions(){}});
 vm.runInContext(code+backup+'\nthis.api={vaultReceipt,reserveVaultReceipt,clearVaultReceipt,checkVaultReceipt,rememberVaultVersion,backup};',ctx);
 return {a,ctx,map,calls,api:ctx.api,fail:()=>fail=true,valid:()=>valid,stop:()=>valid=false};
}
test('INT85 pending digest survives reload, contains no password or proof, isolated by account',async()=>{const f=fixture();const r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);assert.equal(r.digest,Buffer.from(await crypto.subtle.digest('SHA-256',packet)).toString('hex'));const g=fixture(f.map);assert.equal(g.api.vaultReceipt(g.a).raw,r.raw);assert.equal(g.api.vaultReceipt({id:'b'.repeat(24)}),null);assert.deepEqual(Object.keys(JSON.parse(r.raw)).sort(),['created','digest','id','size']);});
test('INT85 missing or failed persistent receipt blocks transmission',async()=>{const f=fixture();f.fail();await f.api.backup();assert.deepEqual(f.calls,[]);assert.equal(f.map.size,0);});
test('INT85 save success requires matching readback and clears exact marker',async()=>{const f=fixture();await f.api.backup();assert.deepEqual(f.calls,['save','read']);assert.equal(f.map.size,0);assert.equal(f.ctx.dirty,0);});
test('INT85 lost save response survives reload and next manual save only checks prior bytes',async()=>{const f=fixture();f.ctx.vault=async(a,op)=>{f.calls.push(op);throw Error('lost');};await f.api.backup();assert.equal(f.map.size,1);const g=fixture(f.map);await g.api.backup();assert.deepEqual(g.calls,['list','read']);assert.equal(g.map.size,0);assert.equal(g.ctx.dirty,2);});
test('INT85 mismatch and missing versions retain marker and cannot upload',async()=>{const f=fixture();await f.api.reserveVaultReceipt(f.a,blob,f.valid);f.ctx.vault=async(a,op)=>{f.calls.push(op);return op==='list'?{versions:[v]}:new Uint8Array(80);};await f.api.backup();assert.deepEqual(f.calls,['list','read']);assert.equal(f.map.size,1);f.ctx.vault=async(a,op)=>{f.calls.push(op);return {versions:[]};};await f.api.backup();assert.deepEqual(f.calls,['list','read','list']);assert.equal(f.map.size,1);});
test('INT85 concurrent marker replacement is not removed by old receipt',async()=>{const f=fixture();const r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);f.map.set([...f.map.keys()][0],JSON.stringify({...JSON.parse(r.raw),created:1}));assert.equal(f.api.clearVaultReceipt(f.a,r),false);assert.equal(f.map.size,1);});
test('INT85 definitive save denial clears marker but readback denial after save does not',async()=>{for(const deny of ['save','read']){const f=fixture();f.ctx.vault=async(a,op)=>{f.calls.push(op);if(op===deny)throw Object.assign(Error('denied'),{definite:true});return {version:v,versions:[v]};};await f.api.backup();assert.equal(f.map.size,deny==='save'?0:1);}});
test('INT85 wrong digest after successful PUT preserves dirty state and pending record',async()=>{const f=fixture();f.ctx.vault=async(a,op)=>op==='save'?{version:v,versions:[v]}:new Uint8Array(80);await f.api.backup();assert.equal(f.map.size,1);assert.equal(f.ctx.dirty,2);assert.equal(f.a.uncertainSave,true);});
test('INT85 pending readback is never accepted if account or recovery context changes',async()=>{const f=fixture();const r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);f.ctx.vault=async(a,op)=>{if(op==='list')return {versions:[v]};f.stop();return packet;};assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),false);assert.equal(f.map.size,1);});
test('INT85 available Web Lock is held across save and readback; unavailable lock sends nothing',async()=>{const f=fixture();let held=false;f.ctx.navigator={locks:{request:async(name,opts,cb)=>{assert.equal(name,'nn-vault-save:'+id);assert.equal(opts.ifAvailable,true);held=true;try{return await cb({});}finally{held=false;}}}};f.ctx.vault=async(a,op)=>{assert.equal(held,true);f.calls.push(op);return op==='save'?{version:v,versions:[v]}:packet;};await f.api.backup();assert.deepEqual(f.calls,['save','read']);f.ctx.navigator.locks.request=async(name,opts,cb)=>cb(null);await f.api.backup();assert.deepEqual(f.calls,['save','read']);});
test('INT85 malformed saved receipt and changed context before reservation both fail closed',async()=>{const f=fixture();f.map.set('nn-vault-save-pending:'+id,'{');await f.api.backup();assert.deepEqual(f.calls,[]);assert.equal(f.map.size,1);const g=fixture();g.stop();await assert.rejects(g.api.reserveVaultReceipt(g.a,blob,g.valid));assert.equal(g.map.size,0);});
test('INT86 accepted save then failed read persists exact version across restart, bypassing stale list',async()=>{
 const f=fixture();f.ctx.vault=async(a,op)=>{f.calls.push(op);if(op==='save')return {version:v,versions:[v]};throw Error('read lost');};
 await f.api.backup();assert.equal(f.api.vaultReceipt(f.a).version,v);assert.equal(f.ctx.dirty,2);
 const g=fixture(f.map);g.ctx.vault=async(a,op,body,version)=>{g.calls.push(op);assert.equal(op,'read');assert.equal(version,v);return packet;};
 await g.api.backup();assert.deepEqual(g.calls,['read']);assert.equal(g.map.size,0);assert.equal(g.a.versions[0],v);assert.equal(g.ctx.dirty,2);
});
test('INT86 incorrect hinted ciphertext never clears pending and falls back to list without resending',async()=>{
 const f=fixture();let r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);r=f.api.rememberVaultVersion(f.a,r,v,f.valid);
 const g=fixture(f.map);g.ctx.vault=async(a,op)=>{g.calls.push(op);return op==='read'?new Uint8Array(80):{versions:[v]};};await g.api.backup();assert.deepEqual(g.calls,['read','list']);assert.equal(g.map.size,1);
});
test('INT86 different confirmed version in list can recover exact bytes after hinted read fails',async()=>{
 const f=fixture();let r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);r=f.api.rememberVaultVersion(f.a,r,v,f.valid);const other='1766200000001-12345678-1234-1234-1234-123456789abc';
 f.ctx.vault=async(a,op,body,version)=>op==='list'?{versions:[v,other]}:version===v?new Uint8Array(80):packet;
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),true);assert.equal(f.map.size,0);
});
test('INT86 version update rejects stale receipt, bad version and switched context',async()=>{
 const f=fixture();const r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);assert.throws(()=>f.api.rememberVaultVersion(f.a,r,'invalid',f.valid));const updated=f.api.rememberVaultVersion(f.a,r,v,f.valid);assert.throws(()=>f.api.rememberVaultVersion(f.a,r,v,f.valid));f.stop();assert.throws(()=>f.api.rememberVaultVersion(f.a,updated,v,f.valid));assert.equal(f.api.vaultReceipt(f.a).raw,updated.raw);
});
test('INT86 malformed optional version fails closed without network',async()=>{
 const f=fixture();const r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);f.map.set([...f.map.keys()][0],JSON.stringify({...JSON.parse(r.raw),version:'broken'}));await f.api.backup();assert.deepEqual(f.calls,[]);assert.equal(f.map.size,1);
});
test('INT86 failed persistence of accepted version does not clear original receipt or send again',async()=>{
 const f=fixture();f.ctx.vault=async(a,op)=>{f.calls.push(op);if(op==='save'){f.fail();return {version:v,versions:[v]};}throw Error('unexpected');};
 await f.api.backup();assert.deepEqual(f.calls,['save']);assert.equal(f.map.size,1);assert.equal(f.ctx.dirty,2);assert.equal(f.a.uncertainSave,true);
 const g=fixture(f.map);assert.equal(g.api.vaultReceipt(g.a).version,undefined);await g.api.backup();assert.deepEqual(g.calls,['list','read']);assert.equal(g.map.size,0);
});

const history88=(n=40)=>Array.from({length:n},(_,i)=>String(1766200001000-i)+'-12345678-1234-1234-1234-123456789abc');
test('INT88 older matching backup beyond newest 14 is reachable without retransmission',async()=>{
 const f=fixture(),versions=history88(),r=await f.api.reserveVaultReceipt(f.a,blob,f.valid),reads=[];
 f.ctx.vault=async(a,op,body,version)=>{f.calls.push(op);if(op==='list')return {versions};assert.equal(op,'read');reads.push(version);return version===versions[30]?packet:new Uint8Array(80);};
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),false);assert.equal(reads.length,14);
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),false);assert.equal(reads.length,28);
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),true);assert.equal(reads.length,31);assert.equal(f.map.size,0);assert.equal(f.calls.includes('save'),false);
});
test('INT88 new versions and stale list changes cannot permanently hide an older receipt',async()=>{
 const f=fixture(),versions=history88(20),r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);let list=versions,matching=false;
 f.ctx.vault=async(a,op,body,version)=>op==='list'?{versions:list}:matching&&version===versions[0]?packet:new Uint8Array(80);
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),false);list=versions.slice(14);assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),false);
 list=versions;matching=true;assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),true);assert.equal(f.map.size,0);
});
test('INT88 exhausted sweep retries prior missing replicas, never clears on absence',async()=>{
 const f=fixture(),versions=history88(2),r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);let readable=false;
 f.ctx.vault=async(a,op,body,version)=>{if(op==='list')return {versions};if(!readable)throw Error('replica unavailable');return version===versions[0]?packet:new Uint8Array(80);};
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),false);assert.equal(f.map.size,1);readable=true;
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),true);assert.equal(f.map.size,0);
});
test('INT88 changed marker resets search progress instead of using another receipt history',async()=>{
 const f=fixture(),versions=history88(20),r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);let reads=[];
 f.ctx.vault=async(a,op,body,version)=>{if(op==='list')return {versions};reads.push(version);return new Uint8Array(80);};
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),false);
 const newRaw=JSON.stringify({...JSON.parse(r.raw),created:1});f.map.set('nn-vault-save-pending:'+id,newRaw);
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),false);reads=[];
 assert.equal(await f.api.checkVaultReceipt(f.a,f.api.vaultReceipt(f.a),f.valid),false);assert.equal(reads[0],versions[0]);assert.equal(f.map.size,1);
});
test('INT88 changed account during lookup never clears pending backup',async()=>{
 const f=fixture(),versions=history88(),r=await f.api.reserveVaultReceipt(f.a,blob,f.valid);
 f.ctx.vault=async(a,op)=>{if(op==='list')return {versions};f.stop();return packet;};
 assert.equal(await f.api.checkVaultReceipt(f.a,r,f.valid),false);assert.equal(f.map.size,1);
});
test('INT88 unused reservation is cleared if context changes before sending',async()=>{
 const f=fixture();let calls=0;f.ctx.lsGet=()=>++calls>=4?'changed':null;
 await f.api.backup();assert.equal(f.calls.includes('save'),false);assert.equal(f.map.size,0);assert.equal(f.ctx.dirty,2);
});
