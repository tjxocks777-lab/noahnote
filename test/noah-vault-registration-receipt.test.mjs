import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {onRequest} from '../functions/api/vault.js';
import {makeKV} from './fake-kv.mjs';
const origin='https://isolated.invalid',proof='a'.repeat(64);let n=0;
const packet=new Uint8Array(80);packet[0]=1;packet[1]=1;
function fixture(){
 const id=(++n).toString(16).padStart(24,'0'),kv=makeKV(),owner='vault1:user:'+id,prefix='vault1:versions:'+id+':';
 const call=(op,body)=>onRequest({request:new Request(origin+'/api/vault?op='+op,{method:'POST',headers:{origin,'x-notebook':id,authorization:'Bearer '+proof,'cf-connecting-ip':'int84-'+id,...(body?{'content-length':String(body.length)}:{})},body}),env:{NOAH_KV:kv}});
 return {kv,call,owner,prefix};
}
test('INT84 owner registration is not reported successful without exact owner readback',async()=>{
 for(const mode of ['missing','different','throw']){
  const {kv,call,owner}=fixture(),get=kv.get;kv.get=async(k,t)=>{if(k===owner&&kv._map.has(owner)){if(mode==='throw')throw Error('read failed');return mode==='missing'?null:'b'.repeat(64);}return get(k,t);};
  assert.equal((await call('register')).status,503);assert.equal(kv._map.has(owner),true);
  kv.get=get;assert.equal((await call('login')).status,200);
 }
});
test('INT84 registration PUT committed then response lost: same account can log in',async()=>{
 const {kv,call,owner}=fixture(),put=kv.put;kv.put=async(...args)=>{await put(...args);throw Error('lost');};
 assert.equal((await call('register')).status,503);assert.ok(kv._map.has(owner));kv.put=put;assert.equal((await call('login')).status,200);
});
test('INT84 uncertain snapshot PUT preserves every old backup',async()=>{
 const {kv,call,prefix}=fixture();assert.equal((await call('register')).status,200);
 for(let i=0;i<15;i++)await kv.put(prefix+String(1760000000000+i)+'-12345678-1234-1234-1234-123456789abc',packet.buffer);
 const put=kv.put;kv.put=async(...a)=>{await put(...a);throw Error('lost');};
 assert.equal((await call('save',packet)).status,503);assert.equal([...kv._map.keys()].filter(k=>k.startsWith(prefix)).length,16);
});
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const helpers=src.slice(src.indexOf(" const VAULT_PENDING_ID="),src.indexOf(' function accountView(create=false,pendingLogin=false)'));
function local(initial={}){
 const map=new Map(Object.entries(initial));let fail=false;
 const ctx=vm.createContext({lsGet:k=>map.get(k)??null,lsSet:(k,v)=>{if(!fail){if(v===null)map.delete(k);else map.set(k,v);}}});
 vm.runInContext(helpers+'\nthis.api={pendingVaultId,reserveVaultId,confirmVaultId};',ctx);
 return {...ctx.api,map,fail:()=>fail=true};
}
const pending='nn-vault-pending-id',last='nn-vault-id',a='a'.repeat(24),b='b'.repeat(24);
test('INT84 pending ID survives reload and does not replace prior login',()=>{
 const x=local({[last]:b});assert.equal(x.reserveVaultId(a),true);assert.equal(x.map.get(last),b);
 const y=local(Object.fromEntries(x.map));assert.equal(y.pendingVaultId(),a);assert.equal(y.reserveVaultId(a),true);assert.equal(y.reserveVaultId(b),false);
});
test('INT84 failed reservation cannot send a new registration; failed confirmation preserves pending',()=>{
 const x=local({[last]:b});x.fail();assert.equal(x.reserveVaultId(a),false);assert.equal(x.map.has(pending),false);
 const y=local({[pending]:a,[last]:b});y.fail();assert.equal(y.confirmVaultId(a),false);assert.equal(y.pendingVaultId(),a);assert.equal(y.map.get(last),b);
});
test('INT84 successful matching confirmation clears only its pending ID',()=>{
 const x=local({[pending]:a,[last]:b});assert.equal(x.confirmVaultId(b),true);assert.equal(x.pendingVaultId(),a);assert.equal(x.confirmVaultId(a),true);assert.equal(x.map.get(last),a);assert.equal(x.pendingVaultId(),'');
});
test('INT84 registration UI reserves before key derivation or network; login switch carries pending number',()=>{
 const view=src.slice(src.indexOf(' function accountView(create=false,pendingLogin=false)'),src.indexOf(' async function copyTextF'));
 assert.ok(view.indexOf('create&&!reserveVaultId(id)')<view.indexOf('await keys(id,pw)'));assert.ok(view.indexOf('await keys(id,pw)')<view.indexOf('await vault(a,create?'));
 assert.match(view,/accountView\(!create,create\)/);assert.match(view,/pendingLogin&&pendingVaultId\(\)/);
});
