// 1차 테스터 신청서: 한 번만 저장되고, 목록은 관리자만 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker,{TesterApply} from '../worker/index.js';
const O='https://noah.test',ADMIN='test-admin-12345';
const answers={이름:'김하늘',인스타아이디:'haneul.study',공부분야:'수능',시험이름:'',시험시기:'한 달 안',하루공부시간:'3~5시간',써본앱:'Anki',다른앱:'',아쉬웠던점:'',써보고싶은기능:'단어 암기와 게임',쓰는기기:'아이폰',사용빈도:'거의 매일',하고싶은말:''};
function rig(){
 const db=new DatabaseSync(':memory:'),sql={exec:(q,...a)=>{const s=db.prepare(q),rows=/^SELECT/.test(q)?s.all(...a):(s.run(...a),[]);return {toArray:()=>rows};}};
 const o=new TesterApply({storage:{sql}}),env={BETA_ADMIN_KEY:ADMIN,TESTER_APPLY:{idFromName:x=>x,get:()=>({fetch:(u,i)=>o.fetch(new Request(u,i))})}};
 return (qs,body,headers={})=>worker.fetch(new Request(O+'/api/apply'+qs,{method:'POST',headers,body:body&&JSON.stringify(body)}),env,{});
}
const one=(x={},a={})=>({id:crypto.randomUUID(),agree:true,answers:{...answers,...a},...x}),admin={'x-beta-admin':ADMIN};
test('an application is stored once, listed only with the admin key, and can be deleted',async()=>{
 const call=rig(),b=one();
 for(let i=0;i<2;i++)assert.equal((await call('',b)).status,200);
 for(const h of [{},{'x-beta-admin':'wrong-admin-12345'}])for(const op of ['list','delete'])assert.equal((await call('?op='+op,b,h)).status,403);
 const {items}=await (await call('?op=list',null,admin)).json();
 assert.equal(items.length,1);assert.deepEqual(items[0].answers,answers);
 assert.equal((await call('?op=delete',{id:b.id},admin)).status,200);
 assert.equal((await (await call('?op=list',null,admin)).json()).items.length,0);
});
test('incomplete, oversized, unconsented and cross-site applications are refused',async()=>{
 const call=rig();
 for(const b of [one({agree:false}),one({id:'x'}),one({answers:null}),one({},{이름:' '}),one({},{인스타아이디:'한글'}),one({},{하고싶은말:'가'.repeat(1001)}),one({},{써본앱:''}),one({},{쓰는기기:['아이폰']})])assert.equal((await call('',b)).status,400);
 assert.equal((await call('',one(),{Origin:'https://evil.test'})).status,403);
 assert.equal((await call('',one({},{하고싶은말:'가'.repeat(20000)}))).status,413);
 assert.equal((await (await call('?op=list',null,admin)).json()).items.length,0);
});
test('one address cannot flood the list, and another is unaffected',async()=>{
 const call=rig(),ip=x=>({'CF-Connecting-IP':x});
 for(let i=0;i<20;i++)assert.equal((await call('',one(),ip('1.1.1.1'))).status,200);
 assert.equal((await call('',one(),ip('1.1.1.1'))).status,429);assert.equal((await call('',one(),ip('2.2.2.2'))).status,200);
});
test('the form sends exactly the fields the server keeps',()=>{
 const html=readFileSync(new URL('../apply.html',import.meta.url),'utf8');
 const sent=[...html.matchAll(/^\{k:'(.*?)'.*?(?:ek:'(.*?)'.*)?$/gm)].flatMap(m=>[m[1],m[2]].filter(Boolean));
 assert.deepEqual(sent,Object.keys(answers));
});
