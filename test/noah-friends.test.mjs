// 친구와 같이 공부하기: 남의 열쇠와 날마다의 기록은 나가지 않고, 달라진 것이 없으면 쓰지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {StudyRoom,cleanNick} from '../functions/api/friends.js';
const O='https://noah.test',K=c=>c.repeat(64),D=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10),T=D(0);
function rig(){
 const rooms=new Map(),stat={puts:0};
 const get=id=>{if(!rooms.has(id)){const m=new Map(),storage={m,at:null,get:async k=>structuredClone(m.get(k)),put:async(k,v)=>{stat.puts++;m.set(k,structuredClone(v));},deleteAll:async()=>m.clear(),setAlarm:async t=>{storage.at=t;},deleteAlarm:async()=>{storage.at=null;}};const o=new StudyRoom({storage});rooms.set(id,{o,storage,fetch:(u,i)=>o.fetch(new Request(u,i))});}return rooms.get(id);};
 const env={STUDY_ROOM:{idFromName:x=>x,get}};
 const call=async(op,body,headers={})=>{const r=await worker.fetch(new Request(O+'/api/friends?op='+op,{method:'POST',headers,body:JSON.stringify({day:T,...body})}),env,{});return {s:r.status,b:await r.json()};};
 return {call,rooms,stat};
}
async function two(){const r=rig(),a=(await r.call('create',{key:K('a'),nick:'태찬'})).b,b=(await r.call('join',{code:a.code,key:K('b'),nick:'민지'})).b;return {...r,code:a.code,a:a.me,b:b.me};}
test('two people see each other: nickname, today, this week and studying now, nothing else',async()=>{
 const r=await two(),now=Date.now();
 assert.equal((await r.call('beat',{code:r.code,key:K('a'),days:{[T]:80,[D(-1)]:30},on:now-6e5,until:now+18e5})).s,200);
 const {b}=await r.call('beat',{code:r.code,key:K('b'),days:{}}),m=b.members[0];
 assert.deepEqual(Object.keys(m).sort(),['id','nick','on','today','until','week']);assert.equal(m.today,80);assert.equal(m.week,new Date(T).getUTCDay()===1?80:110);assert.equal(m.nick,'태찬');
 assert.equal(b.me,r.b);assert.equal(b.host,false);assert.ok(!JSON.stringify(b).includes([...r.rooms.values()][0].storage.m.get('room').members[0].key));
 const p=(await r.call('peek',{code:r.code})).b;assert.deepEqual(p,{names:['태찬','민지'],closed:false,full:false});
});
test('nothing is written when nothing changed, and a silent phone stops showing as studying',async()=>{
 const r=await two(),now=Date.now(),x={code:r.code,key:K('a'),days:{[T]:5},on:now-1000,until:now+9e7};await r.call('beat',x);const n=r.stat.puts;
 for(let i=0;i<5;i++)await r.call('beat',x);assert.equal(r.stat.puts,n);
 const s=r.rooms.get(r.code).storage.m.get('room');assert.ok(s.members[0].until<=now+4*36e5+5000);
 s.members[0].until=now-6*36e5-1;assert.equal((await r.call('beat',{code:r.code,key:K('b'),days:{}})).b.members[0].on,undefined);
});
test('one person on two devices keeps one seat: the device without the timer cannot end or shrink it',async()=>{
 const r=await two(),now=Date.now(),x={code:r.code,key:K('a')},phone={...x,dev:'a'.repeat(8)},pc={...x,dev:'b'.repeat(8)};
 await r.call('beat',{...phone,days:{[T]:50},on:now-6e4,until:now+6e5});
 let m=(await r.call('beat',{...pc,days:{[T]:20,[D(-1)]:9}})).b.members[0];assert.equal(m.today,50);assert.ok(m.on);
 m=(await r.call('beat',{...phone,days:{[T]:55}})).b.members[0];assert.equal(m.today,55);assert.equal(m.on,undefined);
 m=(await r.call('beat',{...pc,days:{[T]:55},on:now-6e4,until:now+6e5})).b.members[0];assert.ok(m.on);
 assert.equal((await r.call('beat',{...x,dev:'zz',days:{}})).s,400);
});
test('one cheer a day per friend, changeable, only to members',async()=>{
 const r=await two(),c=(kind,to=r.b)=>r.call('cheer',{code:r.code,key:K('a'),to,kind});
 await c(0);assert.deepEqual((await c(2)).b.sent,{[r.b]:2});
 const got=(await r.call('beat',{code:r.code,key:K('b'),days:{}})).b.got;assert.equal(got.length,1);assert.equal(got[0].kind,2);assert.equal(got[0].from,r.a);
 for(const [k,t] of [[4,r.b],[1.5,r.b],['0',r.b],[0,r.a],[0,'f'.repeat(12)],[0,'x']])assert.equal((await c(k,t)).s,400);
});
test('only the host removes people, removal closes the invite, and the last one out deletes the room',async()=>{
 const r=await two(),x={code:r.code};
 assert.equal((await r.call('kick',{...x,key:K('b'),to:r.a})).s,403);
 assert.equal((await r.call('kick',{...x,key:K('a'),to:r.b})).b.members.length,1);
 assert.equal((await r.call('beat',{...x,key:K('b'),days:{}})).s,404);
 assert.equal((await r.call('join',{...x,key:K('b'),nick:'민지'})).s,403);
 await r.call('open',{...x,key:K('a')});assert.equal((await r.call('join',{...x,key:K('b'),nick:'민지'})).s,200);
 await r.call('leave',{...x,key:K('a')});assert.equal((await r.call('beat',{...x,key:K('b'),days:{}})).b.host,true);
 await r.call('leave',{...x,key:K('b')});const s=r.rooms.get(r.code).storage;assert.equal(s.m.size,0);assert.equal(s.at,null);
});
test('a room holds twelve, joining twice is one seat, and an idle room is removed',async()=>{
 const r=await two(),x={code:r.code,nick:'친구'};for(const c of '0123456789')assert.equal((await r.call('join',{...x,key:K(c)})).s,200);
 assert.equal((await r.call('join',{...x,key:K('c')})).s,409);assert.equal((await r.call('join',{...x,key:K('b')})).b.members.length,12);
 const q=r.rooms.get(r.code);await q.o.alarm();assert.equal(q.storage.m.size,1);q.storage.m.get('room').seen=1;await q.o.alarm();assert.equal(q.storage.m.size,0);
});
test('bad input never reaches a room',async()=>{
 const r=rig(),k={key:K('a'),nick:'태찬'},c='ABCDEFGH';
 for(const [op,b] of [['nope',k],['create',{...k,nick:''}],['create',{...k,nick:'아홉글자가넘는이름'}],['create',{...k,key:'x'}],['create',{...k,day:D(-9)}],['join',{...k,code:'abc'}],['beat',{...k,code:c,days:{[T]:2000}}],['beat',{...k,code:c,days:{[D(-20)]:3}}]])assert.equal((await r.call(op,b)).s,400,op+JSON.stringify(b));
 assert.equal((await r.call('create',k,{Origin:'https://evil.test'})).s,403);assert.equal((await r.call('create',{...k,x:'가'.repeat(5000)})).s,413);assert.equal(r.rooms.size,0);
 assert.equal((await r.call('peek',{code:c})).s,404);assert.equal(r.stat.puts,0);
 assert.equal(cleanNick(' 민\u200b지\n '),'민 지');
});
test('stamp styles never reach the diary pages: no shared class names (v20261231-C)',async()=>{
 const {readFileSync:f}=await import('node:fs'),css=f('noah-friends.css','utf8'),page=f('noah-paper.js','utf8');
 /* '#pg#pg .이름'으로 시작하는 것은 일지의 모든 속지에 닿는다. 속지가 쓰는 이름이면 남의 칸 모양이 바뀐다 */
 const names=new Set([...css.matchAll(/#pg#pg \.([a-z][\w-]*)/g)].map(m=>m[1]).filter(n=>n!=='ix'));assert.ok(names.has('mstp'));
 for(const n of names)if(n!=='mate-got')assert.doesNotMatch(page,new RegExp("['\" ]"+n+"['\" ]"),n);
});
