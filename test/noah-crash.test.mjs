// 앱 오류 알림: 정해진 꼴만 받고, 공부 내용은 싣지 않는다 (v20261229-H)
import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';
import worker,{AIQuotaLedger} from '../worker/index.js';import {CRASH_MAX,CRASH_DAILY} from '../functions/_lib/crash.js';
const O='https://app.example',KEY='fixture-admin-only-123456';
function app(){
 const db=new DatabaseSync(':memory:'),storage={sql:{exec(q,...a){const s=db.prepare(q);if(s.columns().length)return {toArray:()=>s.all(...a)};s.run(...a);return {toArray:()=>[]};}},transactionSync:f=>f()};
 let hits=0;const l=new AIQuotaLedger({storage}),env={BETA_ADMIN_KEY:KEY,AI_LEDGER:{idFromName:x=>x,get:()=>({fetch:(u,o)=>{hits++;return l.fetch(new Request(u,o));}})}};
 const call=async(op,b,h={})=>{const r=await worker.fetch(new Request(O+'/api/beta?op='+op,{method:'POST',headers:{origin:O,'content-length':String(Buffer.byteLength(JSON.stringify(b))),...h},body:JSON.stringify(b)}),env,{});return {status:r.status,...await r.json()};};
 return {db,call,hits:()=>hits,list:async()=>(await call('feedback-list',{},{'x-beta-admin':KEY})).crashes};
}
const row={kind:'error',name:'TypeError',msg:"Cannot read properties of null (reading 'id')",at:'index.html:12:3',screen:'review',build:'20261229-INT260-KEEP'};
test('같은 오류는 한 줄에 횟수로 모이고 관리자만 본다',async()=>{
 const a=app();for(let i=0;i<3;i++)assert.equal((await a.call('crash',row)).status,200);
 const l=await a.list();assert.equal(l.length,1);assert.equal(l[0].n,3);assert.equal(l[0].at,row.at);
 assert.equal((await a.call('feedback-list',{})).status,403);
});
test('꼴이 다른 칸, 긴 글, 한글, 다른 사이트는 장부를 부르지 않고 막는다',async()=>{
 const a=app();for(const x of [{msg:'나폴레옹'},{msg:'a'.repeat(121)},{kind:'note'},{screen:'<b>'},{at:'https://x/y'},{name:'My Name'},{build:'1'},{msg:undefined}])assert.equal((await a.call('crash',{...row,...x})).status,400);
 assert.equal((await a.call('crash',row,{origin:'https://evil.example'})).status,403);assert.equal(a.hits(),0);
});
test('마구 보내도 줄 수와 하루 수가 막힌다',async()=>{
 const a=app();for(let i=1;i<=CRASH_MAX;i++)assert.equal((await a.call('crash',{...row,at:'index.html:'+i+':1'})).status,200);
 assert.equal((await a.call('crash',{...row,at:'index.html:9999:1'})).status,429);
 for(let i=CRASH_MAX+1;i<CRASH_DAILY;i++)await a.call('crash',row);
 assert.equal((await a.call('crash',row)).status,429);assert.equal(a.db.prepare('SELECT COUNT(*) AS n FROM crash').get().n,CRASH_MAX);
});
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8'),i=src.indexOf("(function(){\nvar K='noah-note-crash'"),code=src.slice(i,src.indexOf('</script>',i));
function client(){
 const sent=[],store={},window={},on={};
 new Function('window','location','document','localStorage','fetch','addEventListener','setTimeout',code)(window,{origin:O,protocol:'https:'},{readyState:'complete',hidden:false,querySelector:()=>null,getElementById:id=>id==='app-ver'?{textContent:row.build}:null},{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v;}},(u,o)=>{sent.push(JSON.parse(o.body));return Promise.resolve();},(k,f)=>{on[k]=f;},()=>{});
 const fail=(err,line=1)=>on.error({target:window,filename:O+'/',lineno:line,colno:2,error:err});
 return {sent,fail,on,report:window.NoahReport};
}
test('보낸 오류가 서버의 꼴에 맞고 같은 오류는 하루 한 번, 다섯 가지까지만 보낸다',async()=>{
 const c=client(),a=app();c.fail(new TypeError("Cannot read properties of null (reading 'id')"));c.fail(new TypeError("Cannot read properties of null (reading 'id')"));
 assert.equal(c.sent.length,1);assert.equal(c.sent[0].at,'index.html:1:2');assert.equal((await a.call('crash',c.sent[0])).status,200);
 for(let n=2;n<12;n++)c.fail(new TypeError('x'),n);assert.equal(c.sent.length,5);
 const d=client();d.report('save',{name:'Failed'});assert.equal((await a.call('crash',d.sent[0])).status,200);
});
test('공부 내용이 섞일 수 있는 글은 보내지 않는다',()=>{
 const c=client();c.fail(new SyntaxError('Unexpected token \'a\', "apple 사과" is not valid JSON'));c.fail(new Error('my secret note'),2);c.fail(new TypeError('"사과는 apple, 맞나요?" is not a function'),3);
 assert.deepEqual(c.sent.map(x=>x.msg),['','',' is not a function']);assert.ok(!/apple|사과|secret/.test(JSON.stringify(c.sent)));
});
test('다른 사이트의 코드나 위치를 모르는 오류는 보내지 않는다',()=>{
 const c=client();c.on.error({target:{},filename:''});c.on.error({target:{},filename:'chrome-extension://x/a.js',lineno:1,colno:1});c.on.unhandledrejection({reason:'문장'});assert.equal(c.sent.length,0);
});
