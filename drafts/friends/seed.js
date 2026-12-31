/* 친구와 같이 공부하기 시험판 예시 공책 (v20261231-C). 쓰는 앱의 기록과는 저장 공간이 다르다.
   주소가 둘이다. 뒤에 -2 가 붙은 주소는 '친구 폰'으로, 혼자서도 받은 쪽을 눌러 볼 수 있다. */
(()=>{const two=/friends-2\./.test(location.hostname)||location.port==='8796',N=two?'친구 공책 예시':'토익 예시';
const other=()=>location.port?location.protocol+'//'+location.hostname+':'+(two?8795:8796):location.origin.replace(two?'friends-2.':'friends.',two?'friends.':'friends-2.');
const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');if(!localStorage.getItem('nn-paper'))localStorage.setItem('nn-paper','ring');}catch(_){}
 if(!allSubjects[N]){
  const s=emptySubjectData(),d=todayStr(),t0=+new Date(d+'T00:00:00'),nowM=Math.floor((Date.now()-t0)/6e4);
  'adjacent 인접한|allocate 할당하다|amend 수정하다|anticipate 예상하다|appliance 가전제품|appoint 임명하다|assess 평가하다|attire 복장'.split('|').forEach((w,i)=>s.questions.push({id:'w'+i,type:'memo',part:'Day 3',question:w.split(' ')[0],answer:w.slice(w.indexOf(' ')+1),wrongCount:0,correctCount:0,nextReviewDate:d}));
  const len=two?15:30,a=Math.max(0,Math.min(nowM-len-10,20*60)),hm=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),b=Math.min(1380,Math.ceil((nowM+5)/10)*10);
  s.arkFocus={f1:{day:d,minutes:len,title:'단어 외우기',spans:[[t0+a*6e4,t0+(a+len)*6e4]]},f0:{day:addDays(d,-1),minutes:two?50:75,title:'문제 풀기',spans:[[t0-14*36e5,t0-14*36e5+(two?50:75)*6e4]]}};
  s.studyDiary={['day:'+d]:{tasks:[{id:'t1',title:'단어 외우기',done:true},{id:'t2',title:'문제 풀기',done:false}],events:[{id:'e1',title:'단어 외우기',time:hm(a),duration:len},{id:'e2',title:'문제 풀기',time:hm(b),duration:40}]},['week:'+addDays(NoahDiary.week(d),-7)]:{rvAt:1}};
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(currentSubject!==N)selectSubject(N);
 /* 별명을 적지 않아도 친구 둘과 함께하는 모습이 바로 보이게, 예시 모임을 미리 만들어 둔다 */
 if(!two&&!localStorage.getItem('noah-note-mates')){try{
  const key=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join(''),q=await fetch('/api/friends?op=create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({day:todayStr(),key,nick:'예시 별명'})}),b=await q.json();
  if(q.ok){localStorage.setItem('noah-note-mates',JSON.stringify({code:b.code,key,seen:0,board:b}));location.reload();return;}
 }catch(_){}}
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
 setTimeout(()=>{document.querySelector('[data-na-tab=journal]')?.click();if(NoahFriends.code())setTimeout(()=>document.dispatchEvent(new Event('pg-mates')),500);},400);
 /* 시험판에만 있는 것: 지금 어느 폰인지 적고, 친구 폰으로 건너간다 */
 const css='min-height:44px;padding:0 14px;border:1px solid #8a7c5c;border-radius:6px;background:#fffdf4;color:#3c372e;font:500 14px sans-serif;box-shadow:0 2px 8px #0003',bar=document.createElement('button');bar.type='button';bar.id='try-bar';bar.style.cssText='position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:38;'+css;document.body.append(bar);
 const jump=()=>window.open(other()+'/#mate='+NoahFriends.code(),two?'noah-me':'noah-friend');
 bar.onclick=()=>two?window.close():jump();
 setInterval(()=>{
  const nk=two&&document.querySelector('#dp-mates input[name=nick]');if(nk&&!nk.dataset.ex){nk.dataset.ex=1;if(!nk.value)nk.value='친구 예시';}
  const on=!!document.querySelector('#pg.mates')?.getClientRects().length&&!!NoahFriends.code();bar.textContent=two?'시험판: 여기는 친구 폰이에요':'시험판: 친구 폰으로 보기';if(two)bar.style.pointerEvents='none';bar.style.display=on?'':'none';
  const m=document.querySelector('#dp-mates .tk');if(m&&!two&&!document.querySelector('#try-go')){const b=document.createElement('button');b.id='try-go';b.type='button';b.textContent='시험판: 친구 폰으로 이 링크 열어 보기';b.style.cssText=css+';display:block;width:100%;margin:18px 0 0';b.onclick=jump;document.querySelector('#dp-mates .pg').append(b);}
  if(on&&!document.hidden&&Date.now()%5000<600)NoahFriends.beat();
 },500);
};go();})();
