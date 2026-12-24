(kind)=>{const T=todayStr(),at=(h,m)=>{const d=new Date();d.setHours(h,m,0,0);return d.getTime()};
data.questions=['동사','단어','독해'].map((p,i)=>({id:'q'+i,type:'quiz',part:p,question:'q',answer:'A',wrongCount:0}));
data.arkFocus={};data.journal={};data.studyDiary={};data.history={};
if(kind!=='empty'){const done=kind==='done';
data.studyDiary['day:'+T]={minutes:120,memo:done?'단어가 생각보다 잘 외워졌다':'',tasks:[{id:'a',title:'동사 · 개념 정리 40분',done:true},{id:'b',title:'단어 · 60개 외우기',done},{id:'c',title:'독해 · 지문 3개 풀기',done},...(done?[]:[{id:'d',title:'오답 다시 보기',done:false}])]/*nudge*/,events:[{id:'1',title:'동사 · 개념 정리 40분',time:'09:00',duration:40},{id:'2',title:'단어 · 60개 외우기',time:'10:00',duration:50},{id:'3',title:'독해 · 지문 3개 풀기',time:'13:30',duration:60}]};
data.arkFocus.x={day:T,minutes:40,complete:true,plannedMinutes:40,spans:[[at(9,5),at(9,45)]]};
if(done){data.arkFocus.y={day:T,minutes:45,complete:true,plannedMinutes:45,spans:[[at(10,0),at(10,45)]]};data.arkFocus.z={day:T,minutes:50,complete:true,plannedMinutes:50,spans:[[at(13,40),at(14,30)]]};
const c=document.createElement('canvas');c.width=600;c.height=380;const g=c.getContext('2d');g.fillStyle='#cfe0d2';g.fillRect(0,0,600,380);g.fillStyle='#7d6249';g.fillRect(0,280,600,100);g.fillStyle='#fffdf5';g.fillRect(160,150,280,170);g.fillStyle='#6f93bd';g.fillRect(180,175,150,10);g.fillRect(180,200,220,10);g.fillRect(180,225,190,10);
data.journal[T]={text:'',drawing:c.toDataURL('image/png'),drawingW:600,drawingH:380,at:1};}}
renderJournal();}