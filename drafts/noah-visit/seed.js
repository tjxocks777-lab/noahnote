/* 노아가 말을 걸어 주기 시험판의 예시 공책과 아래 막대 (v20270102-A). 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const MORE=[["Day 3", "adjacent 인접한|allocate 할당하다|amend 수정하다|anticipate 예상하다"], ["Day 4", "appliance 가전제품|appoint 임명하다|assess 평가하다|attire 복장"], ["Day 5", "audit 감사, 회계 검사|authorize 허가하다|banquet 연회|beneficial 유익한"], ["Day 6", "bid 입찰|brochure 안내 책자|bulk 대량|candidate 후보자, 지원자"], ["Day 7", "cater 음식을 공급하다|certify 증명하다|clarify 명확하게 하다|coincide 동시에 일어나다"], ["Day 8", "commence 시작하다|commute 통근하다|compile 엮다, 모으다|complimentary 무료의"], ["Day 9", "comprehensive 포괄적인|concise 간결한|confidential 기밀의|consecutive 연속적인"], ["Day 10", "consent 동의|consult 상담하다|courteous 공손한|crucial 매우 중요한"], ["Day 11", "deadline 마감일|deduct 공제하다|defective 결함이 있는|delegate 위임하다"], ["Day 12", "demolish 철거하다|designate 지정하다|deteriorate 악화되다|dispatch 발송하다"], ["Day 13", "diverse 다양한|durable 내구성이 있는|endorse 지지하다|enforce 시행하다"], ["Day 14", "enroll 등록하다|exceed 초과하다|exempt 면제된|expedite 신속히 처리하다"], ["Day 15", "expire 만료되다|extensive 광범위한|facilitate 용이하게 하다|feasible 실현 가능한"], ["Day 16", "fluctuate 변동하다|forfeit 몰수당하다|fragile 깨지기 쉬운|grant 수여하다"], ["Day 17", "hazardous 위험한|implement 시행하다, 실행하다|incentive 장려책|incur 비용을 발생시키다"], ["Day 18", "inspect 점검하다|invoice 송장|itinerary 여행 일정표|lease 임대차 계약"], ["Day 19", "mandatory 의무적인|merger 합병|minutes 회의록|negotiate 협상하다"], ["Day 20", "notify 알리다|obsolete 구식의|outstanding 미지불의, 뛰어난|patronage 애용, 단골 거래"], ["Day 21", "premises 구내, 부지|prior 이전의|proficient 능숙한|prohibit 금지하다"], ["이메일 표현", "attached 첨부된|enclosed 동봉된|regarding ~에 관하여|inquiry 문의"], ["광고 표현", "affordable 가격이 알맞은|exclusive 독점적인|discount 할인|warranty 보증"], ["사진묘사 단어", "stack 쌓다|lean 기대다|sweep 쓸다|railing 난간"]];
const n=(id,part,title,content)=>({id,part,title,content}),NOTES=()=>[
n('h1','조선 후기','임진왜란','■ 한 줄 핵심\n1592년 일본이 조선에 쳐들어와 7년 동안 이어진 전쟁이에요.\n■ 정리\n일본을 통일한 도요토미 히데요시가 대륙으로 나아가려고 일으켰어요.\n■ 순서\n일본군이 빠르게 올라와 선조가 의주로 피란했어요.\n이순신의 수군과 곳곳의 의병이 일본군의 보급을 막았어요.\n조선과 명의 연합군이 평양성을 되찾았어요.\n휴전 협상이 깨지자 1597년에 일본이 다시 쳐들어왔어요(정유재란).\n도요토미 히데요시가 죽자 일본군이 물러났어요.'),
n('h2','일제 강점기','3·1 운동','■ 한 줄 핵심\n1919년 3월 1일에 시작된 전국적인 독립 만세 운동이에요.\n■ 정리\n민족 자결주의와 도쿄 유학생의 2·8 독립 선언이 영향을 주었어요.\n민족 대표들이 독립 선언서를 발표하고, 학생과 시민이 탑골 공원에서 만세를 불렀어요.\n일본이 무단 통치를 이른바 문화 통치로 바꾸는 계기가 되었어요.\n대한민국 임시 정부가 세워지는 계기가 되었어요.')];
function make(c){
 const t=todayStr(),at=d=>Date.parse(addDays(t,-d)+'T11:00:00Z'),s=emptySubjectData(),h=emptySubjectData(),gap=c===2?6:c===3?0:1;
 const words=MORE.flatMap(([part,l])=>l.split('|').map(w=>{const i=w.indexOf(' ');return [part,w.slice(0,i),w.slice(i+1)];}));
 words.forEach(([part,w,m],i)=>{
  const q={id:'w'+i,type:'memo',part,question:w,answer:m,wrongCount:0,correctCount:0,nextReviewDate:t},d=gap+i%3,on=addDays(t,-d);
  const hit=(next)=>Object.assign(q,{studyStart:addDays(t,-d-4),studyDay:on,lastReviewed:at(d),correctCount:1+i%3,box:1,nextReviewDate:next,recall:[[on,1,3,0,'']]});
  if(c===0){if([1,4,6,10,15,19].includes(i))Object.assign(q,{studyStart:addDays(t,-4),studyDay:addDays(t,-1),lastReviewed:at(1),lastWrong:addDays(t,-1),wrongCount:1,recall:[[addDays(t,-1),0,4,0,'']]});else hit(i<34?t:addDays(t,3));}
  else if(c===2)hit(addDays(t,-(i%5)));
  else hit(addDays(t,1+i%4));
  s.questions.push(q);
 });
 s.history={[addDays(t,-gap)]:{memo:{done:20,correct:14}}};
 s.goal=c===2?null:{name:'토익 시험',examDate:addDays(t,12)};
 h.notes=NOTES();if(c===3)h.notes.forEach(x=>x.kp={m:0,s:1,d:addDays(t,3),t});if(c===1)h.goal={name:'한국사 시험',examDate:addDays(t,1)};
 for(const k of Object.keys(allSubjects))delete allSubjects[k];allSubjects['토익']=s;allSubjects['한국사']=h;lastSubject='토익';currentSubject=null;
 try{const K='noah-atelier-v7-appearance',m=JSON.parse(localStorage.getItem(K)||'{}');m['토익']={design:7,color:'#2f4a3a',name:'토익',solo:true};m['한국사']={design:6,color:'#efe6d2',name:'한국사',solo:true};localStorage.setItem(K,JSON.stringify(m));for(const k of Object.keys(localStorage))if(/^noah-note-(block|course|recent):/.test(k))localStorage.removeItem(k);}catch(_){}
 try{localStorage.removeItem('noah-note-word:1');}catch(_){}persistBlob();
}
const set=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
const go=()=>{
 if(typeof dataReady==='undefined'||!dataReady||!window.NoahWord||!window.NoahVisit||typeof NoahReviewPriority==='undefined')return setTimeout(go,80);
 for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])set(k,'1');set('noah-note-sync-hint','off');set('noah-note-last-backup',todayStr());
 const css=document.createElement('style');css.textContent=':root{--nv-bar:calc(52px + env(safe-area-inset-bottom,0px))}#nv-try{position:fixed;inset:auto 0 0;z-index:300;display:flex;justify-content:center;gap:2px;height:52px;padding:0 6px env(safe-area-inset-bottom,0px);background:#23211e;color:#fff}#nv-try button{flex:1;max-width:130px;min-height:44px;margin:4px 0;padding:0 4px;border:0;border-radius:6px;background:none;color:#fff;font:500 14px/1.2 var(--font-body);white-space:nowrap}#nv-try [aria-pressed=true]{background:#ffdf85;color:#23211e;font-weight:700}#nv-try[hidden]{display:none}#subject-picker .picker-inner{padding-bottom:110px!important}#course{bottom:var(--nv-bar)!important}';document.head.append(css);
 const bar=document.createElement('div');bar.id='nv-try';bar.setAttribute('role','group');bar.setAttribute('aria-label','노아가 나오는 순간');document.body.append(bar);
 const NAMES=['처음 만날 때','오늘 열 때','틀릴 때','끝냈을 때'];let now=0,day=0;
 const paint=()=>bar.innerHTML=NAMES.map((x,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(i===now)+'">'+x+'</button>').join('');
 const shelf=()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();if(CS)csExit();NoahVisit.close();$id('cover-screen').style.display='none';$id('app-shell').style.display='none';$id('subject-picker').style.display='block';currentSubject=null;window.scrollTo(0,0);};
 /* 어제 틀린 단어 여섯 개를 편 채로, 앞의 것을 이미 푼 것처럼 둔다. 그다음부터는 앱이 하는 그대로다 */
 const open=()=>{const w=NoahWord.word();selectSubject('토익');csOpenBlock(w.task.ids,'quiz','어제 틀린 단어',()=>{$id('app-shell').style.display='none';$id('subject-picker').style.display='block';renderSubjectList();});csBlock.back='마치기';return CS;};
 const play=i=>{
  now=i;paint();shelf();NoahVisit.again();
  if(i===0){for(const k of Object.keys(allSubjects))delete allSubjects[k];persistBlob();renderSubjectList();return;}
  make(i===1?[0,2,1][day++%3]:0);if(i>1)set('noah-note-visit-day',todayStr());renderSubjectList();
  if(i===2){const c=open();for(let k=0;k<3;k++){c.miss.push(c.todo.shift());c.graded++;if(k<2)csRender();}csRender();}
  if(i===3){const c=open(),t=todayStr();c.batch.forEach((id,k)=>{const q=csIndex.get(id),bad=k===2||k===4;Object.assign(q,{studyDay:t,lastReviewed:Date.now(),lastWrong:bad?t:null,retryOkOn:bad?t:null,nextReviewDate:addDays(t,bad?1:3)});if(bad){c.miss.push(id);}c.graded++;csRender();});c.todo=[];c.miss=[];csRender();}
 };
 bar.onclick=e=>{const b=e.target.closest('button');if(b)play(+b.dataset.i);};
 play(0);setInterval(()=>{bar.hidden=!!document.querySelector('dialog[open]');},200);
};go();})();
