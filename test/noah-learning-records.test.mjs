import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../noah-learning-records.js';
import {readFileSync} from 'node:fs';
const q={id:'1',question:'What?',choices:{B:'b',A:'a'},answer:'A'};
const m={id:'m1',book:'TOEIC',qid:'1',at:'2026-12-18T00:00:00.000Z',student:'왜?',explanation:'이유',question:'확인?',fingerprint:R.fingerprint(q)};
const u={id:'u1',at:m.at,kind:'AI 개인 교사',model:'example',ok:true,input:120,output:80,chars:200};
const state={memory:[m],usage:[u]}, h={book:'TOEIC',day:'2026-12-17',part:'RC5',done:10,correct:7};
test('memory fingerprint changes when question or correct answer changes, not option insertion order',()=>{
 assert.equal(R.fingerprint(q),R.fingerprint({...q,choices:{A:'a',B:'b'}}));assert.notEqual(R.fingerprint(q),R.fingerprint({...q,answer:'B'}));
 const old={...m,id:'legacy',fingerprint:null};assert.deepEqual(R.prior({memory:[m,old]},'TOEIC',q),[{student:'왜?',explanation:'이유',question:'확인?'}]);assert.deepEqual(R.prior(state,'TOEIC',{...q,question:'changed'}),[]);
 assert.deepEqual(R.prior(state,'다른 공책',q),[]);
});
test('legacy migration retains old contents but excludes unverified memories from AI',()=>{
 const {id,fingerprint,...old}=m;const {id:usageId,...oldUsage}=u;const a=R.legacy([old],[oldUsage]);const b=R.legacy([old],[oldUsage]);
 assert.deepEqual(a,b);assert.equal(a.memory[0].fingerprint,null);assert.equal(a.memory[0].explanation,m.explanation);assert.equal(a.usage[0].input,120);
 assert.deepEqual(R.prior(a,'TOEIC',q),[]);assert.throws(()=>R.legacy({},[]));
});
test('archive merge adds only new IDs, retains conflicting original and is idempotent',()=>{
 const incoming={memory:[{...m,explanation:'changed'},{...m,id:'m2'}],usage:[u]};
 const r=R.merge(state,incoming);assert.equal(r.inserted,1);assert.equal(r.skipped,1);assert.equal(r.conflicts,1);assert.equal(r.state.memory[0].explanation,m.explanation);
 assert.equal(R.merge(r.state,incoming).inserted,0);assert.equal(state.memory.length,1);
});
test('archive SHA256 round-trip and changed payload rejection',async()=>{
 const file=await R.pack(state,[h]);assert.deepEqual(await R.unpack(file),{records:state,history:[h]});
 const damaged=JSON.parse(file);damaged.payload=damaged.payload.replace('이유','오류');await assert.rejects(R.unpack(JSON.stringify(damaged)),/손상/);
 await assert.rejects(R.unpack('not JSON'),/형식/);
});
test('reject malformed scores, duplicate history keys, prototype keys and invalid dates',async()=>{
 for(const row of [{...h,done:1,correct:2},{...h,day:'2026-02-30'},{...h,part:'__proto__'},{...h,done:1.1}])await assert.rejects(R.pack(state,[row]));
 await assert.rejects(R.pack(state,[h,h]),/중복/);
 await assert.rejects(R.pack({memory:[m,m],usage:[u]},[]),/중복/);
});
test('study plan restores missing count cells only, no per-question change or duplicate inflation',()=>{
 const qstate={id:'1',box:3,correctCount:9,nextReviewDate:'2026-12-20'};const books={TOEIC:{questions:[qstate],history:{'2026-12-17':{RC5:{done:15,correct:9}}}}};
 const rows=[h,{...h,part:'RC6'},{...h,book:'missing'}];const r=R.addHistory(books,rows);
 assert.equal(r.added,1);assert.equal(r.conflicts,1);assert.equal(r.missingBooks,1);assert.equal(books.TOEIC.history[h.day].RC5.done,15);assert.equal(books.TOEIC.history[h.day].RC6.done,10);assert.equal(books.TOEIC.questions[0],qstate);
 assert.equal(R.addHistory(books,rows).added,0);r.undo();assert.equal(books.TOEIC.history[h.day].RC6,undefined);assert.equal(books.TOEIC.history[h.day].RC5.done,15);
});
test('history rollback does not delete concurrent changed cells; malformed records reject before any mutation',()=>{
 const books={TOEIC:{},Other:{history:{'2026-12-17':[]}}};assert.throws(()=>R.addHistory(books,[h,{...h,book:'Other'}]));assert.equal(books.TOEIC.history,undefined);
 const r=R.addHistory(books,[h,{...h,part:'RC6'}]);books.TOEIC.history[h.day].RC6.done++;r.undo();assert.equal(books.TOEIC.history[h.day].RC5,undefined);assert.equal(books.TOEIC.history[h.day].RC6.done,11);
});
function mockIdb({fail=false,beforeWriteSuccess=()=>{}}={}){
 let persisted;const queue=[];let active=false,opened=0;const db={transaction(){
  let started=false,aborted=false,candidate,write,fn,tx={abort(){if(aborted)return;aborted=true;queueMicrotask(()=>{tx.onabort?.();finish();});},objectStore(){return {get(){const req={};fn=()=>{if(aborted)return;req.result=persisted;req.onsuccess?.();queueMicrotask(()=>{if(aborted)return;if(fail&&candidate!==undefined){tx.abort();return;}if(write){beforeWriteSuccess();write.onsuccess?.();if(aborted)return;}if(candidate!==undefined)persisted=candidate;tx.oncomplete?.();finish();});};if(started)queueMicrotask(fn);return req;},put(v){candidate=v;return write={};}}}};
  function finish(){active=false;next();}
  queue.push(()=>{started=true;if(fn)queueMicrotask(fn);});next();return tx;
 }};function next(){if(!active&&queue.length){active=true;queue.shift()();}}
 return {get persisted(){return persisted;},get opened(){return opened;},open(){opened++;const r={result:db};queueMicrotask(()=>r.onsuccess?.());return r;}};
}
test('IDB migration only once, append concurrent writes and delete by ID',async()=>{
 const db=mockIdb();let migrated=0;const store=R.makeStore(db,'test',()=>{migrated++;return state;});
 const [x,y]=await Promise.all([store.append('memory',{...m,id:'m2'}),store.append('usage',{...u,id:'u2'})]);assert.equal(x,true);assert.equal(y,true);
 const s=await store.read();assert.equal(s.memory.length,2);assert.equal(s.usage.length,2);assert.equal(migrated,1);assert.equal(db.opened,1);
 await store.deleteMemory('m1');assert.equal((await store.read()).memory[0].id,'m2');
});
test('IDB abort propagates failure with no committed record',async()=>{
 const db=mockIdb({fail:true});const store=R.makeStore(db,'test',()=>state);await assert.rejects(store.append('memory',{...m,id:'m2'}),/기존 기록/);assert.equal(db.persisted,undefined);
});
test('teacher request captures consent and explicitly awaits prior memory; backup route wired',()=>{
 const f=s=>readFileSync(new URL('../'+s,import.meta.url),'utf8');const app=f('index.html'),js=f('noah-studio.js');
 assert.match(app,/requestedMemory=memoryBox\.checked/);assert.match(app,/priorMemory:consent\(\)\?priorMemory:undefined/);assert.match(app,/await window\.NoahStudio\?\.memoryRead\(teacherBook,q\)/);assert.match(app,/aiJson\(prompt,1500,'AI 개인 교사'\)/);
 assert.match(js,/studio-record-restore-study/);assert.match(js,/if\(syncEnabled\(\)\|\|syncBusy\)/);assert.match(f('sw.js'),/noah-learning-records\.js/);
});
test('revoked memory consent before open or queued write never modifies stored records',async()=>{
 const db=mockIdb();const store=R.makeStore(db,'test',()=>state);
 await assert.rejects(store.append('memory',{...m,id:'m2'},()=>false),/동의/);assert.equal(db.opened,0);
 await store.read();
 let allowed=true;
 const write=store.append('memory',{...m,id:'m2'},()=>allowed);allowed=false;
 await assert.rejects(write,/동의/);assert.deepEqual(db.persisted,state);
});
test('revoked consent while IDB put is pending aborts transaction and preserves original',async()=>{
 let allowed=true, revoke=false;
 const db=mockIdb({beforeWriteSuccess(){if(revoke)allowed=false;}});
 const store=R.makeStore(db,'test',()=>state);await store.read();revoke=true;
 await assert.rejects(store.append('memory',{...m,id:'m2'},()=>allowed),/동의/);
 assert.deepEqual(db.persisted,state);
 assert.equal(await store.append('usage',{...u,id:'u2'}),true);
 assert.equal(db.persisted.usage.length,2);
});
