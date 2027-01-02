import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
globalThis.NoahPlannerCore=createRequire(import.meta.url)('../noah-planner-core.js');
const src=readFileSync(new URL('../noah-atelier.js',import.meta.url),'utf8');
const head=src.slice(src.indexOf('const modes='),src.indexOf('function draftFor'));
const rt=src.slice(src.indexOf('const routineKinds='),src.indexOf('function routineStyle('));
const utils=src.slice(src.indexOf('const focusNames='),src.indexOf('function wizardQuestions('));
const plan=src.slice(src.indexOf('function makePlan('),src.indexOf('function planChange('));
const api=new Function('data','todayStr',head+rt+utils+plan+';book="TEST";return {effectiveEvents,makePlan,instance,routineOccurs};');
const r={id:'work',title:'출근',time:'09:00',duration:480,repeat:'weekdays',since:'2026-12-23',locked:true};
const day='2026-12-23';
const fixture=(events=[],routines=[r])=>({studyDiary:{'pref:routines':{events:routines},['day:'+day]:{events}}});
test('repeat only on selected days after creation, not historical dates',()=>{const a=api(fixture(),()=>day);assert.equal(a.effectiveEvents(day)[0].title,'출근');assert.equal(a.effectiveEvents('2026-12-26').length,0);assert.equal(a.effectiveEvents('2026-12-22').length,0);assert.equal(a.effectiveEvents('2026-12-25')[0].locked,true);});
test('single-day overrides and removal preserve other dates and manual records',()=>{const manual={id:'other',title:'직접 기록',time:'18:00'};const marker={id:'routine:work:'+day,routineId:'work',routineSkip:true};const a=api(fixture([manual,marker]),()=>day);assert.deepEqual(a.effectiveEvents(day),[manual]);assert.equal(a.effectiveEvents('2026-12-24').length,1);const b=api(fixture([{...marker,routineSkip:false,time:'10:00',duration:30}]),()=>day);assert.equal(b.effectiveEvents(day).length,1);assert.equal(b.effectiveEvents(day)[0].time,'10:00');});
test('guided planning reserves fixed routine plus pre-existing manual events without mutating either',()=>{const data=fixture([{id:'other',title:'약속',time:'17:00',duration:60}]);const before=JSON.stringify(data);const a=api(data,()=>day);const plan=a.makePlan({scope:'day',day,answers:{topic:'단어',focus:'vocab',mins:'60',start:'09:00',pace:'balanced'}});assert.equal(plan.days[0].tasks[0].time,'18:00');assert.equal(plan.days[0].tasks[1].time,'18:45');assert.equal(JSON.stringify(data),before);});
test('custom weekday selection and direct placement are distinct',()=>{const a=api(fixture([],[{...r,repeat:'none'},{...r,id:'custom',repeat:'custom',days:[3]}]),()=>day);assert.equal(a.effectiveEvents(day).length,1);assert.equal(a.effectiveEvents('2026-12-24').length,0);});

/* 하루 계획: 루틴을 뺀 빈 시간, 칠한 시간 적기, 다음 날 (v20261225-O) */
const block=src.split('/* Study diary —')[1],code=block.slice(block.indexOf('const modes='),block.indexOf('function decorateHtml'));
const planner=(data,today=day,now='00:00')=>{class Now extends Date{constructor(...a){a.length?super(...a):super(today+'T'+now+':00');}}return new Function('data','todayStr','Date','updateStatus',code+';selected="'+today+'";owner=data;return {planSlots,planGaps,planRoom,planStretch,planFit,planApply,planAgain,effectiveEvents,instance,record,planJobList,penOf,flush(){for(const [k,x] of drafts)data.studyDiary[k]=clone(x.value);drafts.clear();}};')(data,()=>today,Now,()=>{});};
const sleep={id:'z',title:'잠',time:'23:00',duration:450,repeat:'none',sleep:true,since:day};
test('sleep only trims the day, and routines and past minutes are not free',()=>{
 const a=planner(fixture([],[r,sleep]),day,'07:25'),s=a.planSlots(day);
 assert.deepEqual([s.from,s.to],[0,24]);assert.ok(!a.effectiveEvents(day).some(e=>e.title==='잠'));
 assert.deepEqual(s.cut(360,1080),[{a:450,b:540},{a:1020,b:1080}]);assert.match(s.why(600),/출근/);assert.match(s.why(360),/잠/);assert.match(s.why(440),/지난/);
 // 하루는 0시부터 24시까지 다 있고, 시간판에서는 지난 시간에도 놓을 수 있다 (v20261228-T)
 assert.deepEqual(planner(fixture([],[])).planSlots(day).cut(0,1440),[{a:0,b:1440}]);assert.deepEqual(a.planSlots(day,[],true).cut(0,1440),[{a:390,b:540},{a:1020,b:1380}]);
 assert.deepEqual(planner(fixture([],[{...sleep,time:'01:00',duration:420}])).planSlots(day).cut(0,1440),[{a:0,b:60},{a:480,b:1440}]);
 assert.deepEqual(planner(fixture([],[{...sleep,time:'01:00',duration:420}])).planSlots(day).cut(420,1440),[{a:480,b:1440}]);
});
test('painted bands become uniquely named tasks and can be edited without touching finished or manual ones',()=>{
 const data=fixture([{id:'m',title:'약속',time:'08:00',duration:30}],[r]);data.studyDiary['day:'+day].tasks=[{id:'t0',title:'직접 적은 일'}];const a=planner(data);
 a.planApply(day,[{a:1080,b:1140,title:'단어 외우기'},{a:1200,b:1260,title:'단어 외우기'}]);a.flush();let v=data.studyDiary['day:'+day];
 assert.deepEqual(v.tasks.map(t=>t.title),['직접 적은 일','단어 외우기','단어 외우기 2']);assert.equal(v.minutes,120);
 assert.deepEqual(data.studyDiary['pref:bands'].bands.map(b=>b.time),['18:00','20:00']);
 const [x,y]=v.events.filter(e=>e.band),ids=v.tasks.map(t=>t.id);v.tasks[1].done=true;
 a.planApply(day,[{a:1210,b:1300,title:'문제 풀기',eid:y.id}],[y.id]);a.flush();v=data.studyDiary['day:'+day];
 assert.deepEqual(v.tasks.map(t=>[t.id,t.title]),[[ids[0],'직접 적은 일'],[ids[1],'단어 외우기'],[ids[2],'문제 풀기']]);
 assert.deepEqual(v.events.map(e=>[e.title,e.time]),[['약속','08:00'],['단어 외우기','18:00'],['문제 풀기','20:10']]);assert.equal(v.minutes,150);
 a.planApply(day,[],[y.id]);a.flush();v=data.studyDiary['day:'+day];assert.deepEqual(v.tasks.map(t=>t.title),['직접 적은 일','단어 외우기']);assert.ok(v.events.some(e=>e.id===x.id));
});
test('the next day offers the last bands around that day only, and a shortened day never shrinks the habit',()=>{
 const data=fixture([],[r,{...r,id:'gym',title:'운동',time:'18:00',duration:30,repeat:'custom',days:[4]}]);let a=planner(data);
 a.planApply(day,[{a:1080,b:1140,title:'단어 외우기'}]);a.flush();
 const next='2026-12-24',x=a.planAgain(next);assert.equal(x.last,'어제처럼');assert.deepEqual(x.bands,[{a:1110,b:1140,title:'단어 외우기'}]);
 a.planApply(next,x.bands,[],null);a.flush();assert.equal(data.studyDiary['pref:bands'].bands[0].duration,60);assert.equal(data.studyDiary['pref:bands'].day,next);
 assert.equal(a.planAgain('2026-12-22'),null);assert.equal(planner(data,next,'20:00').planAgain(next),null);
 data.studyDiary['pref:bands'].on=false;assert.equal(a.planAgain('2026-12-25'),null);
});
/* 블록 놓기: 자리 만들기, 늘리기, 다시 맞추기 (v20261225-Q) */
test('dropping a block makes room inside one gap and never enters a routine',()=>{
 const a=planner(fixture([],[r,sleep]),day,'07:25'),gaps=a.planGaps(a.planSlots(day));assert.deepEqual(gaps,[{a:450,b:540},{a:1020,b:1380}]);
 const x={k:1,a:1020,b:1080},y={k:2,a:1080,b:1140},at=l=>l.map(b=>[b.k,b.a,b.b]);
 assert.deepEqual(at(a.planRoom([x,y],{k:3,a:1060,b:1100},gaps[1]).list),[[1,1020,1080],[3,1080,1120],[2,1120,1180]]);
 assert.deepEqual(at(a.planRoom([],{k:3,a:500,b:560},gaps[0]).list),[[3,480,540]]);
 assert.deepEqual(at(a.planRoom([{k:4,a:450,b:510}],{k:3,a:500,b:560},gaps[0]).list),[[4,450,510],[3,510,540]]);
 assert.equal(a.planRoom([{k:4,a:450,b:530}],{k:3,a:500,b:560},gaps[0]),null);assert.deepEqual([x.a,y.a],[1020,1080]);
});
test('stretching pushes the blocks below until the gap is full, and a moved routine refits blocks',()=>{
 const a=planner(fixture([],[])),g={a:1020,b:1200},x={k:1,a:1020,b:1080},y={k:2,a:1090,b:1130},at=l=>l.map(b=>[b.k,b.a,b.b]);
 assert.deepEqual(at(a.planStretch([x,y],x,1110,g).list),[[1,1020,1110],[2,1110,1150]]);
 assert.deepEqual(at(a.planStretch([x,y],x,1400,g).list),[[1,1020,1160],[2,1160,1200]]);
 assert.deepEqual(at(a.planStretch([x,y],x,1000,g).list),[[1,1020,1040],[2,1090,1130]]);
 assert.deepEqual(at(a.planFit([x,y],[{a:480,b:540},{a:1060,b:1200}])),[[1,1060,1120],[2,1120,1160]]);
 assert.deepEqual(at(a.planFit([x,y],[{a:480,b:540}])),[[1,480,540]]);
});
/* 직접 만든 할 일 블록 (v20261226-D) */
test('no ready-made blocks, blocks timed before stay, and a chosen colour is used everywhere',()=>{
 const data=fixture([],[]);assert.deepEqual(planner(data).planJobList(),[]);
 data.studyDiary['pref:jobs']={mins:{'문제 풀기':25}};let a=planner(data);
 assert.deepEqual(a.planJobList().map(j=>[j.title,j.duration]),[['문제 풀기',25]]);assert.equal(a.penOf('문제 풀기'),'#b2ccf1');
 data.studyDiary['pref:jobs']={mins:{'문제 풀기':25},events:[{id:'j',title:'수학 숙제',duration:40,color:'#a9dce0'},{id:'bad'},null]};a=planner(data);
 assert.deepEqual(a.planJobList().map(j=>j.title),['수학 숙제']);assert.equal(a.penOf('수학 숙제'),'#a9dce0');assert.equal(a.penOf('수학 숙제 2'),'#a9dce0');
 data.studyDiary['pref:jobs'].events=[];assert.deepEqual(planner(data).planJobList(),[]);
});

/* 공휴일 (v20270102-B) */
test('routines rest on public holidays, the free time opens up, and one day can still be added by hand',()=>{
 const daily={...r,id:'meal',title:'저녁',time:'18:00',duration:60,repeat:'daily'},data=fixture([],[r,daily,sleep]);
 const titles=(a,d)=>a.effectiveEvents(d).map(e=>e.title);let a=planner(data,'2027-02-05');
 assert.deepEqual(titles(a,'2027-02-05'),['출근','저녁']);for(const d of ['2027-02-06','2027-02-08','2027-02-09','2027-05-13','2027-07-19'])assert.deepEqual(titles(a,d),[],d);assert.deepEqual(titles(a,'2027-02-10'),['출근','저녁']);
 const s=a.planSlots('2027-02-09');assert.equal(s.why(600),'');assert.match(s.why(1400),/잠/);
 data.studyDiary['day:2027-02-09']={events:[a.instance(r,'2027-02-09')]};a=planner(data,'2027-02-05');assert.deepEqual(titles(a,'2027-02-09'),['출근']);
});
test('substitute holidays follow the rule: a weekday right after, never for New Year or Memorial Day',()=>{
 const {holiday}=globalThis.NoahPlannerCore,wd=d=>new Date(d+'T00:00').getDay(),next=d=>{const x=new Date(d+'T00:00Z');x.setUTCDate(x.getUTCDate()+1);return x.toISOString().slice(0,10);};
 let n={};for(let d='2027-01-01';d<'2029-01-01';d=next(d)){const h=holiday(d);if(!h)continue;n[d.slice(0,4)]=(n[d.slice(0,4)]||0)+1;
  if(h==='대체공휴일')assert.ok(wd(d)>0&&wd(d)<6,d);
  else if((wd(d)===0||(wd(d)===6&&!/연휴/.test(h)))&&!/새해|현충일/.test(h)){let x=next(d);while(holiday(x)&&holiday(x)!=='대체공휴일'||[0,6].includes(wd(x)))x=next(x);assert.equal(holiday(x),'대체공휴일',d);}}
 assert.deepEqual(n,{2027:24,2028:18});assert.equal(holiday('2027-02-10'),'');
});
