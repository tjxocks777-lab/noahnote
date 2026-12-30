/* 말하기 시험 주소에서만 쓰는 예시 공책과 바로 열기. 앱에는 들어가지 않는다 */
(async()=>{
  try{localStorage.setItem('noah-note-tut-practice','1');}catch(_){}
  const at=location.pathname,sleep=t=>new Promise(r=>setTimeout(r,t)),n=(id,part,title,content)=>({id:'try'+id,part,title,content});
  for(let i=0;i<240&&!(typeof dataReady!=='undefined'&&dataReady);i++)await sleep(50);
  const words=[{"id": "tw0", "type": "memo", "part": "여행과 일", "question": "postpone", "answer": "미루다, 연기하다", "explanation": "The meeting was postponed until Friday.\n회의는 금요일로 미뤄졌다.", "box": 0, "correctCount": 0}, {"id": "tw1", "type": "memo", "part": "여행과 일", "question": "commute", "answer": "통근하다", "explanation": "I commute to work by subway.\n나는 지하철로 출근한다.", "box": 0, "correctCount": 0}, {"id": "tw2", "type": "memo", "part": "여행과 일", "question": "available", "answer": "이용할 수 있는", "explanation": "Tickets are available online.\n표는 온라인에서 살 수 있다.", "box": 0, "correctCount": 0}, {"id": "tw3", "type": "memo", "part": "여행과 일", "question": "recommend", "answer": "추천하다", "explanation": "Can you recommend a good restaurant?\n좋은 식당을 추천해 줄래요?", "box": 0, "correctCount": 0}, {"id": "tw4", "type": "memo", "part": "여행과 일", "question": "reluctant", "answer": "꺼리는, 마지못해 하는", "explanation": "He was reluctant to speak in public.\n그는 사람들 앞에서 말하기를 꺼렸다.", "box": 0, "correctCount": 0}, {"id": "tw5", "type": "memo", "part": "여행과 일", "question": "anticipate", "answer": "예상하다, 기대하다", "explanation": "We anticipate a busy weekend.\n우리는 바쁜 주말을 예상한다.", "box": 0, "correctCount": 0}, {"id": "tw6", "type": "memo", "part": "여행과 일", "question": "abundant", "answer": "풍부한", "explanation": "The region has abundant natural resources.\n그 지역은 천연자원이 풍부하다.", "box": 0, "correctCount": 0}, {"id": "tw7", "type": "memo", "part": "여행과 일", "question": "accomplish", "answer": "이루다, 해내다", "explanation": "She accomplished her goal in a year.\n그녀는 1년 만에 목표를 이뤘다.", "box": 0, "correctCount": 0}, {"id": "tw8", "type": "memo", "part": "여행과 일", "question": "look forward to", "answer": "~을 기대하다", "explanation": "I look forward to meeting you.\n당신을 만나기를 기대해요.", "box": 0, "correctCount": 0}, {"id": "tw9", "type": "memo", "part": "여행과 일", "question": "get used to", "answer": "~에 익숙해지다", "explanation": "You will get used to the new job.\n새 일에 익숙해질 거예요.", "box": 0, "correctCount": 0}],memo=()=>words.map(q=>({...q,nextReviewDate:todayStr(),createdAt:todayStr()}));
  const BOOKS={
    '노아와 말하기':[()=>[
      n(1,'관계사','관계대명사','■ 한 줄 핵심\n앞의 명사를 뒤에서 꾸며 주는 문장을 이어 줘요.\n■ 공식\n명사 + who / which / that + 동사\n■ AI 예문\nThe man **who** called you is here.\n→ 전화한 남자가 여기 있어요.\nThis is the book **that** changed my life.\n→ 이것이 내 인생을 바꾼 책이에요.\n■ 자주 틀려요\n사람이면 who, 사물이면 which를 써요.\n앞에 콤마가 있으면 that은 쓸 수 없어요.'),
      n(2,'관계사','관계부사 where','■ 한 줄 핵심\n장소를 꾸며 주는 문장을 이어 줘요.\n■ 공식\n장소 + where + 주어 + 동사\n■ AI 예문\nThis is the cafe **where** we first met.\n→ 여기가 우리가 처음 만난 카페예요.\nI miss the town **where** I grew up.\n→ 내가 자란 동네가 그리워요.'),
      n(3,'가정법','가정법 과거','■ 한 줄 핵심\n지금 사실과 반대로 말할 때 써요.\n■ 공식\nIf + 주어 + 과거동사, 주어 + would + 동사원형\n■ 예시\nIf I were you, I would go.\n→ 내가 너라면 갈 텐데.\nIf I had more time, I would travel.\n→ 시간이 더 있다면 여행할 텐데.\n■ 자주 틀려요\n모양은 과거지만 뜻은 지금이에요.')],memo],
    '단어장':[()=>[],()=>memo().map((q,i)=>({...q,id:'try-w2-'+i,explanation:[0,4,6,8].includes(i)?'':q.explanation}))],
    '한국사':[()=>[
      n('h1','조선 후기','임진왜란','■ 한 줄 핵심\n1592년 일본이 조선에 쳐들어와 7년 동안 이어진 전쟁이에요.\n■ 정리\n일본을 통일한 도요토미 히데요시가 대륙으로 나아가려고 일으켰어요.\n■ 순서\n일본군이 빠르게 올라와 선조가 의주로 피란했어요.\n이순신의 수군과 곳곳의 의병이 일본군의 보급을 막았어요.\n조선과 명의 연합군이 평양성을 되찾았어요.\n휴전 협상이 깨지자 1597년에 일본이 다시 쳐들어왔어요(정유재란).\n도요토미 히데요시가 죽자 일본군이 물러났어요.'),
      n('h2','일제 강점기','3·1 운동','■ 한 줄 핵심\n1919년 3월 1일에 시작된 전국적인 독립 만세 운동이에요.\n■ 정리\n민족 자결주의와 도쿄 유학생의 2·8 독립 선언이 영향을 주었어요.\n민족 대표들이 독립 선언서를 발표하고, 학생과 시민이 탑골 공원에서 만세를 불렀어요.\n일본이 무단 통치를 이른바 문화 통치로 바꾸는 계기가 되었어요.\n대한민국 임시 정부가 세워지는 계기가 되었어요.')],()=>[]],
    '생명과학':[()=>[
      n('b1','에너지','광합성과 세포 호흡','■ 한 줄 핵심\n광합성은 빛에너지를 양분에 저장하고, 세포 호흡은 양분을 분해해 에너지를 얻어요.\n■ 비교\n광합성이 일어나는 곳 | 엽록체\n세포 호흡이 주로 일어나는 곳 | 미토콘드리아\n광합성에 쓰이고 생기는 것 | 이산화 탄소와 물을 써서 포도당과 산소를 만들어요.\n세포 호흡에 쓰이고 생기는 것 | 포도당과 산소를 써서 이산화 탄소와 물이 생겨요.\n■ 정리\n광합성은 빛이 있을 때 일어나고, 세포 호흡은 낮과 밤에 모두 일어나요.'),
      n('b2','항상성','혈당량 조절','■ 한 줄 핵심\n인슐린과 글루카곤이 서로 반대로 작용해 혈당량을 일정하게 지켜요.\n■ 정리\n혈당량이 높아지면 이자에서 인슐린이 더 나와요.\n인슐린은 간에서 포도당을 글리코젠으로 바꾸어 저장하게 해요.\n혈당량이 낮아지면 이자에서 글루카곤이 더 나와요.\n글루카곤은 간에 저장된 글리코젠을 포도당으로 분해하게 해요.')],()=>[]]
  };
  const DIRECT={'/noah':'노아와 말하기','/echo':'노아와 말하기','/words':'단어장','/history':'한국사','/bio':'생명과학'},book=DIRECT[at]||'';let made=false;
  for(const [name,[notes,items]] of Object.entries(BOOKS))if(!allSubjects[name]){allSubjects[name]={...emptySubjectData(),notes:notes(),questions:items()};made=true;}
  if(book||!currentSubject||made)selectSubject(book||'노아와 말하기');if(made)await saveData();
  if(!book){document.querySelector('[data-na-tab=study]')?.click();document.querySelector('[data-na-tab=note]')?.click();return;}
  const veil=document.getElementById('noah-veil'),note=(t,buttons)=>{veil.querySelector('span').textContent=t;veil.querySelectorAll('button').forEach(b=>b.remove());for(const [name,f] of buttons){const x=document.createElement('button');x.type='button';x.textContent=name;x.onclick=f;veil.append(x);}};
  const again=['다시 열기',()=>location.reload()],go=u=>()=>{location.href=u;};
  if(currentSubject!==book||!data){note('화면을 준비하지 못했어요.',[again]);return;}
  if(at==='/words'){veil.remove();document.getElementById('cover-screen').style.display='none';document.querySelector('[data-na-tab=study]')?.click();document.querySelector('[data-na-tab=memo]')?.click();await sleep(300);for(let i=0;i<3&&!document.querySelector('#memo-list .memo-row');i++){document.querySelector('#memo-list [data-mn-card]')?.click();await sleep(300);}return;}
  const open=()=>{
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());
    if(at==='/echo')kpEcho('여행과 일',echoLines(data.notes,words));else if(at==='/noah')kpTalk('여행과 일',talkGoals([],words),echoLines([],words));else kpTeach(BOOKS[book][0]().map(x=>sayNote(data.notes.find(y=>y.id===x.id)||x)));
    if(!document.getElementById('kp-say')){note('화면을 열지 못했어요.',[again]);return;}
    note(at==='/echo'?'연습을 마쳤어요':at==='/noah'?'이야기를 마쳤어요':'수업을 마쳤어요',[[at==='/echo'?'다시 따라 말하기':at==='/noah'?'다시 이야기하기':'다시 가르치기',open],...[['/history','한국사 가르치기'],['/bio','생명과학 가르치기'],['/noah','영어로 대화하기'],['/echo','따라 말하기'],['/words','단어장에서 듣기']].filter(x=>x[0]!==at).map(x=>[x[1],go(x[0])]),...(['/noah','/echo'].includes(at)?[]:[['요점 탭에서 보기',()=>{veil.remove();document.getElementById('cover-screen').style.display='none';document.querySelector('[data-na-tab=study]')?.click();document.querySelector('[data-na-tab=note]')?.click();}]])]);
  };
  open();
})();
