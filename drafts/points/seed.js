/* 요점 공부 기록 시험판 예시 공책 (v20261230-D). 쓰는 앱의 기록과는 저장 공간이 다르다.
   '내일로 가 보기'는 기록의 날짜를 모두 하루 전으로 옮겨, 하룻밤 지난 것처럼 보이게 한다. */
(()=>{const N='시험 공부 예시',past=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?addDays(d,-1):d,week=d=>NoahDiary.week(d);
function later(s){
 for(const q of s.questions){for(const k of ['studyStart','studyDay','lastWrong','nextReviewDate','retryOkOn','gameMissDay','guessDay'])if(q[k])q[k]=past(q[k]);if(typeof q.lastReviewed==='number')q.lastReviewed-=864e5;if(Array.isArray(q.recall))q.recall=q.recall.map(([d,...x])=>[past(d),...x]);}
 for(const n of s.notes)if(n.kp)n.kp={...n.kp,d:past(n.kp.d),t:past(n.kp.t)};
 s.goal={...s.goal,examDate:past(s.goal.examDate)};const next={};
 for(const [k,v] of Object.entries(s.studyDiary||{})){const x=v.day?{...v,day:past(v.day)}:v;next[k.startsWith('day:')?'day:'+past(k.slice(4)):k]=x;}
 next['week:'+addDays(week(todayStr()),-7)]={...next['week:'+addDays(week(todayStr()),-7)],rvAt:1};s.studyDiary=next;
 for(const r of Object.values(s.arkFocus||{})){r.day=past(r.day);if(r.spans)r.spans=r.spans.map(x=>x.map(t=>t-864e5));}
 for(const k of ['history','todayProgress','harborDaily'])delete s[k];s.history={};
}
const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');if(!localStorage.getItem('nn-paper'))localStorage.setItem('nn-paper','grid');}catch(_){}
 const u=new URL(location.href).searchParams;
 if(!allSubjects[N]){
  const s=emptySubjectData(),d=todayStr();
  const K=(id,part,title,o)=>{const c=kpFromScan({category:part,title,...o});s.notes.push({id,part,title,content:c.content,...(c.kb?{kb:c.kb}:{}),createdAt:d,att:[]});};
  K('n1','영어 문법','가정법 과거',{core:'지금 사실과 반대로 말할 때 써요.',shape:'formula',body:['If + 주어 + 과거동사,','주어 + would + 동사원형'],example:'If I were you, I would go.',gloss:'내가 너라면 갈 텐데.',trap:['모양은 과거지만 뜻은 지금이에요.']});
  K('n2','영어 문법','during과 while',{core:'뒤에 오는 말이 달라요.',shape:'compare',body:[{name:'during',rule:'+ 명사',example:'during the meeting',meaning:'회의하는 동안'},{name:'while',rule:'+ 주어 + 동사',example:'while I was away',meaning:'내가 없는 동안'}]});
  K('n3','영어 문법','형용사 자리',{core:'명사 바로 앞이 비어 있으면 형용사를 골라요.',shape:'list',body:['관사 + 형용사 + 명사','be동사 뒤에도 올 수 있어요.'],made:[{en:'The **annual** report is ready.',ko:'연례 보고서가 준비됐어요.'}]});
  K('n4','한국사','조선의 시작',{core:'고려가 무너지고 새 나라가 세워진 흐름이에요.',shape:'order',body:[{mark:'1388',name:'위화도 회군',desc:'이성계가 군대를 돌려 권력을 잡았다.'},{mark:'1391',name:'과전법 시행',desc:'신진 사대부의 경제 기반이 되었다.'},{mark:'1392',name:'조선 건국',desc:'이성계가 왕이 되었다.'},{mark:'1394',name:'한양 천도',desc:'수도를 개경에서 옮겼다.'}]});
  K('n5','생명과학','삼투압',{core:'물이 농도가 높은 쪽으로 이동하려는 힘이에요.',shape:'meaning',body:['반투과성 막을 사이에 두고 농도가 낮은 용액에서 높은 용액으로 용매가 이동하는 압력'],trap:['이동하는 것은 용질이 아니라 용매다.']});
  s.notes.push({id:'n6',part:'생명과학',title:'광합성',createdAt:d,att:[],content:'광합성은 빛에너지를 화학에너지로 바꾸는 과정이다.\n명반응 장소: 틸라코이드\n명반응에서 물을 분해해 산소와 ATP, NADPH를 만든다.\n암반응 장소: 스트로마\n암반응에서 이산화탄소를 포도당으로 고정한다.'});
  K('n8','한국사','고려의 건국',{core:'신라가 약해진 틈에 왕건이 나라를 다시 하나로 묶었어요.',shape:'order',body:[{mark:'918',name:'고려 건국',desc:'왕건이 궁예를 몰아내고 왕이 되었다.'},{mark:'935',name:'신라 항복',desc:'경순왕이 나라를 넘겼다.'},{mark:'936',name:'후삼국 통일',desc:'후백제를 이겼다.'}]});
  K('n9','영어 문법','관계대명사',{core:'앞의 말이 사람인지 사물인지 먼저 봐요.',shape:'compare',body:[{name:'who',rule:'사람',example:'the man who called',meaning:'전화한 남자'},{name:'which',rule:'사물',example:'the book which I read',meaning:'내가 읽은 책'}]});
  K('n10','생명과학','세포 호흡',{core:'포도당을 분해해 에너지를 얻는 과정이에요.',shape:'meaning',body:['산소를 써서 포도당을 분해하고 ATP를 만드는 과정'],trap:['미토콘드리아에서만 일어나지 않고 세포질에서 시작해요.']});
  [['reluctant','꺼리는, 마지못해 하는'],['thorough','철저한, 빈틈없는'],['postpone','미루다, 연기하다'],['eligible','자격이 있는'],['renovate','보수하다, 새로 고치다'],['tentative','임시의, 잠정적인']].forEach((x,i)=>s.questions.push({id:'m'+i,type:'memo',part:'Day 1',question:x[0],answer:x[1],nextReviewDate:d}));
  s.goal={name:'기말시험',examDate:addDays(d,5),week:[0,1,2,3,4,5,6]};
  s.studyDiary={'pref:routines':{events:[{id:'z',sleep:true,title:'잠',time:'00:30',duration:390,repeat:'daily',at:1}]},['week:'+addDays(week(d),-7)]:{rvAt:1}};
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(currentSubject!==N)selectSubject(N);
 if(u.has('later')){history.replaceState(null,'','/');if(!Ark.timer.get()){later(data);await saveData();location.reload();return;}}
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
 setTimeout(()=>document.querySelector('[data-na-tab=note]')?.click(),400);
 const b=document.createElement('button');b.type='button';b.id='try-b';b.textContent='시험판: 내일로 가 보기';b.style.cssText='position:fixed;right:12px;top:calc(66px + env(safe-area-inset-top));z-index:38;min-height:44px;padding:0 14px;border:1px solid #8a7c5c;border-radius:6px;background:#fffdf4;color:#3c372e;font:500 14px sans-serif;box-shadow:0 2px 8px #0003';b.onclick=()=>{location.href='/?later=1';};b.hidden=true;document.body.append(b);
 setInterval(()=>{b.hidden=!data?.notes?.some(n=>n.kp?.t===todayStr())||!!document.querySelector('dialog[open]')||!!Ark.timer.get()||syncUiBusy();b.style.display=b.hidden?'none':'';},400);
};go();})();
