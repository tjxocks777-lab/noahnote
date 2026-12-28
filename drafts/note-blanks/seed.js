/* 빈칸학습 시험판 예시 공책 (v20261228-N). 쓰는 앱의 기록과는 저장 공간이 다르다. */
(()=>{const go=async()=>{
 if(typeof dataReady==='undefined'||!dataReady)return setTimeout(go,120);
 try{for(const k of ['noah-note-tut-practice','noah-note-tut-done','nn-plan-intro-seen'])localStorage.setItem(k,'1');localStorage.setItem(SCAN_CODE_KEY,'try');}catch(_){}
 const N='빈칸학습 예시';
 if(!allSubjects[N]){
  const s=emptySubjectData(),d=todayStr();
  const K=(id,part,title,o)=>{const c=kpFromScan({category:part,title,...o});s.notes.push({id,part,title,content:c.content,...(c.kb?{kb:c.kb}:{}),createdAt:d,att:[]});};
  K('n1','영어 문법','가정법 과거',{core:'지금 사실과 반대로 말할 때 써요.',shape:'formula',body:['If + 주어 + 과거동사,','주어 + would + 동사원형'],example:'If I were you, I would go.',gloss:'내가 너라면 갈 텐데.',trap:['모양은 과거지만 뜻은 지금이에요.']});
  K('n2','영어 문법','during과 while',{core:'뒤에 오는 말이 달라요.',shape:'compare',body:[{name:'during',rule:'+ 명사',example:'during the meeting',meaning:'회의하는 동안'},{name:'while',rule:'+ 주어 + 동사',example:'while I was away',meaning:'내가 없는 동안'}]});
  K('n3','영어 문법','형용사 자리',{core:'명사 바로 앞이 비어 있으면 형용사를 골라요.',shape:'list',body:['관사 + 형용사 + 명사','be동사 뒤에도 올 수 있어요.'],made:[{en:'The **annual** report is ready.',ko:'연례 보고서가 준비됐어요.'}]});
  K('n4','한국사','조선의 시작',{core:'고려가 무너지고 새 나라가 세워진 흐름이에요.',shape:'order',body:[{mark:'1388',name:'위화도 회군',desc:'이성계가 군대를 돌려 권력을 잡았다.'},{mark:'1391',name:'과전법 시행',desc:'신진 사대부의 경제 기반이 되었다.'},{mark:'1392',name:'조선 건국',desc:'이성계가 왕이 되었다.'},{mark:'1394',name:'한양 천도',desc:'수도를 개경에서 옮겼다.'}]});
  K('n5','생명과학','삼투압',{core:'물이 농도가 높은 쪽으로 이동하려는 힘이에요.',shape:'meaning',body:['반투과성 막을 사이에 두고 농도가 낮은 용액에서 높은 용액으로 용매가 이동하는 압력'],trap:['이동하는 것은 용질이 아니라 용매다.']});
  s.notes.push({id:'n6',part:'생명과학',title:'광합성',createdAt:d,att:[],content:'광합성은 빛에너지를 화학에너지로 바꾸는 과정이다.\n명반응 장소: 틸라코이드\n명반응에서 물을 분해해 산소와 ATP, NADPH를 만든다.\n암반응 장소: 스트로마\n암반응에서 이산화탄소를 포도당으로 고정한다.'});
  const cz='세포막은 인지질 이중층과 단백질로 이루어진다.';s.notes.push({id:'n7',part:'생명과학',title:'세포막',createdAt:d,att:[],content:cz,cz:{text:cz,bl:[3,7]}});
  [['reluctant','꺼리는, 마지못해 하는'],['thorough','철저한, 빈틈없는'],['postpone','미루다, 연기하다'],['eligible','자격이 있는'],['renovate','보수하다, 새로 고치다'],['tentative','임시의, 잠정적인']].forEach((x,i)=>s.questions.push({id:'m'+i,type:'memo',part:'Day 1',question:x[0],answer:x[1],nextReviewDate:d}));
  s.questions.push({id:'q0',type:'quiz',part:'RC5',question:'All employees must submit the form _____ Friday.',choices:{A:'by',B:'until',C:'during',D:'since'},answer:'A',explanation:'끝내야 하는 때는 by로 말해요.',nextReviewDate:d});
  allSubjects[N]=s;selectSubject(N);await saveData();
 }else if(!currentSubject)selectSubject(N);
 const c=document.getElementById('cover-screen');if(c)c.style.display='none';
};go();})();
