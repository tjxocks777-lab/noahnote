import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {onRequest} from '../functions/api/vault.js';
import {makeKV} from './fake-kv.mjs';
const origin='https://isolated.invalid',proof='f'.repeat(64),packet=Uint8Array.from({length:80},(_,i)=>i===0?1:0);
let seq=0;
async function server(count=15,stamp=1760000000000){
 const id=(++seq).toString(16).padStart(24,'0'),kv=makeKV(),owner='vault1:user:'+id,prefix='vault1:versions:'+id+':';
 const call=(op,body)=>onRequest({request:new Request(origin+'/api/vault?op='+op,{method:'POST',headers:{origin,'x-notebook':id,authorization:'Bearer '+proof,'cf-connecting-ip':'int87-'+id,...(body?{'content-length':String(body.length)}:{})},body}),env:{NOAH_KV:kv}});
 assert.equal((await call('register')).status,200);
 const old=[];for(let i=0;i<count;i++){let key=prefix+String(stamp+i)+'-12345678-1234-1234-1234-123456789abc';old.push(key);await kv.put(key,packet.buffer);}
 const keys=()=>[...kv._map.keys()].filter(k=>k.startsWith(prefix));
 return {kv,owner,prefix,call,old,keys};
}
for(const mode of ['stale','concurrent','malformed','failure'])test('INT87 post-write '+mode+' listing never deletes recovery points',async()=>{
 const f=await server(),list=f.kv.list;let reads=0;
 f.kv.list=async opts=>{if(++reads===1)return list(opts);if(mode==='failure')throw Error('network');if(mode==='malformed')return {keys:[],list_complete:'yes'};if(mode==='stale')return {keys:f.old.map(name=>({name})),list_complete:true};await f.kv.put(f.prefix+'1760000000017-12345678-1234-1234-1234-123456789abc',packet.buffer);return list(opts);};
 const r=await f.call('save',packet);assert.equal(r.status,200);assert.equal((await r.json()).rotationDeferred,true);assert.ok(f.old.every(k=>f.kv._map.has(k)));assert.equal(f.keys().length,mode==='concurrent'?17:16);
});
test('INT87 stable enumeration rotates only excess after verified new bytes',async()=>{const f=await server();const r=await f.call('save',packet);assert.equal(r.status,200);const j=await r.json();assert.equal(j.versions.length,14);assert.equal(j.rotationDeferred,undefined);assert.equal(f.keys().length,14);assert.ok(f.old.slice(2).every(k=>f.kv._map.has(k)));});
test('INT87 future existing version prevents destructive rotation on clock regression',async()=>{const f=await server(15,Date.now()+86400000);const j=await (await f.call('save',packet)).json();assert.equal(j.rotationDeferred,true);assert.ok(f.old.every(k=>f.kv._map.has(k)));});
test('INT87 owner changed during second enumeration cannot rotate',async()=>{const f=await server(),list=f.kv.list;let n=0;f.kv.list=async opts=>{if(++n===2)await f.kv.put(f.owner,'b'.repeat(64));return list(opts);};assert.equal((await f.call('save',packet)).status,503);assert.equal(f.keys().length,16);});
test('INT87 large deferred history has bounded oldest-first cleanup',async()=>{const f=await server(40);const r=await f.call('save',packet),j=await r.json();assert.equal(j.rotationDeferred,true);assert.equal(f.keys().length,25);assert.equal(j.versions.length,25);assert.ok(f.old.slice(16).every(k=>f.kv._map.has(k)));});
test('INT87 failed deletion is not hidden from receipt',async()=>{const f=await server(),del=f.kv.delete;f.kv.delete=async k=>{if(k===f.old[0])throw Error('unavailable');return del(k);};const j=await (await f.call('save',packet)).json();assert.equal(j.rotationDeferred,true);assert.equal(j.versions.length,15);assert.ok(j.versions.includes(f.old[0].slice(f.prefix.length)));});
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const code=cut(' async function fromVault(obj,options={}){','\n return {fromVault,');
const draw=cut(' function drawVersions(){',' // The account number');
function ui(){
 const nodes={'app-shell':{style:{display:'block'}},'subject-picker':{style:{display:'none'}}},queued=new Map(),panel={open:false,scrollIntoView(){}};let rendered=0,valid=true,found=0;
 const ctx=vm.createContext({working:false,syncBusy:false,restoreBusy:false,ArkHarborCore:{inspectFile:async obj=>({ok:true,object:obj})},currentSubject:null,Voyage:{flushDraft(){}},el:id=>nodes[id],panel,queued,renderSubjectList(){},find:async()=>{found++;},add:(label,obj,k,at,checked)=>{queued.set('one',{checked,obj});return true;},render:()=>rendered++,msg(){},showToast(){}});
 vm.runInContext(code+'\nthis.run=fromVault;',ctx);
 return {ctx,nodes,queued,panel,guard:()=>valid,stop:()=>valid=false,rendered:()=>rendered,found:()=>found};
}
test('INT87 vault restore requires a live authorization context before inspecting',async()=>{const f=ui();assert.equal(await f.ctx.run({subjects:{A:{}}}),false);assert.equal(f.found(),0);assert.equal(f.queued.size,0);});
test('INT87 account switch while inspecting prevents opening restore screen',async()=>{const f=ui();f.ctx.ArkHarborCore.inspectFile=async obj=>{f.stop();return {ok:true,object:obj};};assert.equal(await f.ctx.run({}, {guard:f.guard}),false);assert.equal(f.nodes['app-shell'].style.display,'block');assert.equal(f.queued.size,0);});
test('INT87 account switch or panel close while loading local sources prevents queueing',async()=>{for(const mode of ['account','panel','busy']){const f=ui();f.ctx.find=async()=>{if(mode==='account')f.stop();else if(mode==='panel')f.panel.open=false;else f.ctx.restoreBusy=true;};assert.equal(await f.ctx.run({}, {guard:f.guard}),false);assert.equal(f.queued.size,0);}});
test('INT87 successful restore review keeps source guard through later confirmation',async()=>{const f=ui();assert.equal(await f.ctx.run({subjects:{A:{}}},{guard:f.guard}),true);const g=f.queued.get('one').reviewGuard;assert.equal(g(),true);f.stop();assert.equal(g(),false);assert.equal(f.rendered(),1);});
function history(){
 const buttons=[{dataset:{version:'v1'},isConnected:true},{dataset:{version:'v2'},isConnected:true}];let identity='a',opened=[],closed=0;const a={versions:['v1','v2']};const target={children:buttons};
 const ctx=vm.createContext({account:a,vaultReviewEpoch:0,SYNC_PASS_KEY:'sync',lsGet:()=>identity,el:()=>target,attr:x=>x,vault:async(a,op,b,v)=>v,unpack:async(a,v)=>({subjects:{[v]:{}}}),Rescue:{has:()=>true,fromVault:async(obj,opts)=>{opened.push({obj,guard:opts.guard});}},close:()=>{closed++;buttons.forEach(b=>b.isConnected=false);},accountStatus(){}});
 vm.runInContext(draw+'\nthis.run=drawVersions;',ctx);ctx.run();return {ctx,buttons,opened,closed:()=>closed,change:()=>identity='b'};
}
test('INT87 later history click invalidates earlier asynchronous download',async()=>{const f=history();let resolve;f.ctx.vault=async(a,op,b,v)=>v==='v1'?new Promise(r=>resolve=r):v;const old=f.buttons[0].onclick();await f.buttons[1].onclick();resolve('v1');await old;assert.equal(f.opened.length,1);assert.ok(f.opened[0].obj.subjects.v2);assert.equal(f.closed(),1);assert.equal(f.opened[0].guard(),true);f.change();assert.equal(f.opened[0].guard(),false);});
test('INT87 sync account changes while decrypting prevent stale restore',async()=>{const f=history();f.ctx.unpack=async()=>{f.change();return {subjects:{A:{}}};};await f.buttons[0].onclick();assert.equal(f.closed(),0);assert.equal(f.opened.length,0);});
