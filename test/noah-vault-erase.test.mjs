// 계정 번호와 백업 지우기 (v20261231-D)
import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequest} from '../functions/api/vault.js';
import {makeKV} from './fake-kv.mjs';
const O='https://example.test',mine='a'.repeat(24),other='b'.repeat(24),P='c'.repeat(64),Q='d'.repeat(64);
const call=async(kv,op,id,proof)=>onRequest({env:{NOAH_KV:kv},request:new Request(O+'/api/vault?op='+op,{method:'POST',headers:{origin:O,'x-notebook':id,authorization:'Bearer '+proof,'cf-connecting-ip':'erase-'+id}})});
const fill=async(kv,id,n)=>{for(let i=0;i<n;i++)await kv.put('vault1:versions:'+id+':'+(1760000000000+i)+'-12345678-1234-1234-1234-123456789abc','x');};
test('주인만 지울 수 있고, 다른 사람의 백업은 그대로다',async()=>{
  const kv=makeKV();for(const id of [mine,other]){assert.equal((await call(kv,'register',id,P)).status,200);await fill(kv,id,14);}
  assert.notEqual((await call(kv,'erase',mine,Q)).status,200);assert.equal(kv._map.size,30);
  assert.deepEqual(await (await call(kv,'erase',mine,P)).json(),{ok:true});
  assert.equal(kv._map.size,15);assert.ok([...kv._map.keys()].every(k=>k.includes(other)));
  assert.notEqual((await call(kv,'login',mine,P)).status,200);
});
test('중간에 끊기면 계정이 남아서 이어서 지울 수 있다',async()=>{
  const kv=makeKV();await call(kv,'register',mine,P);await fill(kv,mine,3);
  const real=kv.delete;let n=0;kv.delete=async k=>{if(++n===2)throw Error('lost');return real.call(kv,k);};
  assert.equal((await call(kv,'erase',mine,P)).status,503);assert.ok(kv._map.has('vault1:user:'+mine));
  kv.delete=real;assert.equal((await call(kv,'erase',mine,P)).status,200);assert.equal(kv._map.size,0);
});
