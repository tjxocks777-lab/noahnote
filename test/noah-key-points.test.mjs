// 요점 카드: AI 가 읽은 개념을 글로 바꾸고, 글을 다시 카드로 그리고, 떠올리기 날짜를 정하는 순수 함수
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>0&&j>i,a);return src.slice(i,j);};
const line=h=>cut(h,'\n}\n')+'\n}\n';
const code="const escapeHtml=v=>String(v??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]),escapeAttr=v=>escapeHtml(v).replace(/\"/g,'&quot;');\n"+line('function addDays(')+line('function scanNorm(').split('\n')[0]+'\n'+cut('/* ---------- 요점 카드 · 순수 함수 (','/* ---------- 요점 카드 · 순수 함수 끝')+cut('function groupScanResults(','function scanNorm(')+cut('function kpPartOf(','async function kpCommit(')+line('function kpPractice(')+"const todayStr=()=>'2026-12-30';";
const K=new Function(code+';return {kpFromScan,kpParse,kpCore,kpHtml,kpGrade,kbGrade,kpWeak,kpQueue,groupScanResults,kpPartOf,kpFirst,kpNeeds,kpMemoEx,kpMemoNeeds,kpAddMade,kpPractice,kbWords,kbMask,kbFit,kbHtml,kbTokens,kbChoices,kpHues,KP_FILES};')();

test('네 가지 모양이 글로 담기고 같은 내용의 카드로 다시 읽힌다',()=>{
  const f=K.kpFromScan({title:'가정법 과거',core:'지금 사실과 반대로 말할 때 써요.',shape:'formula',body:['If + 주어 + 과거동사,','주어 + would + 동사원형'],example:'If I were you, I would go.',gloss:'내가 너라면 갈 텐데.',tip:'',trap:['뜻은 지금이에요.']});
  assert.deepEqual(K.kpParse(f.content).map(x=>x.head),['한 줄 핵심','공식','예시','자주 틀려요']);   // 원문에 없는 칸은 생기지 않는다
  assert.equal(K.kpCore(f.content),'지금 사실과 반대로 말할 때 써요.');
  assert.match(K.kpHtml(f.content),/<small>내가 너라면 갈 텐데\.<\/small>/);
  const c=K.kpFromScan({title:'during과 while',core:'뒤에 오는 말이 달라요.',shape:'compare',body:[{name:'during',rule:'+ 명사',example:'during the meeting',meaning:'회의하는 동안'},{name:'while',rule:'+ 주어 + 동사',example:'',meaning:''}]});
  assert.match(c.content,/^during \| \+ 명사 \| during the meeting \| 회의하는 동안$/m);assert.match(c.content,/^while \| \+ 주어 \+ 동사$/m);
  assert.equal(K.kpHtml(c.content).match(/<strong>/g).length,2);
  const o=K.kpFromScan({title:'건국',core:'새 나라를 세웠어요.',shape:'order',body:[{mark:'1388',name:'위화도 회군',desc:'군대를 돌렸어요.'},{mark:'',name:'조선 건국',desc:''}]});
  assert.match(K.kpHtml(o.content),/<b>1388<\/b>/);assert.match(K.kpHtml(o.content),/<b>2<\/b><div><p>조선 건국/);
});
test('형식이 어긋난 답도 내용을 잃지 않는다',()=>{
  assert.match(K.kpFromScan({title:'x',core:'핵심',shape:'이상한 값',body:'한 줄'}).content,/■ 정리\n한 줄/);
  assert.match(K.kpFromScan({title:'x',core:'핵심',shape:'compare',body:['하나','둘']}).content,/■ 정리\n하나\n둘/);
  const abs=K.kpFromScan({title:'절댓값',core:'거리예요.',shape:'compare',body:[{name:'|x|',rule:'x의 거리'},{name:'x',rule:'그대로'}]});
  assert.equal(K.kpParse(abs.content)[1].lines[0].split(' | ').length,2);
  assert.deepEqual(K.kpFromScan({title:'옛 형식',content:'■ 소제목\n본문'}),{title:'옛 형식',category:'',content:'■ 소제목\n본문'});
  assert.equal(K.kpFromScan({title:'제목만'}),null);assert.equal(K.kpFromScan(null),null);
});
test('예전 요점은 카드로 바뀌지 않고, 화면에 넣는 글은 모두 이스케이프된다',()=>{
  for(const t of ['In and on','■ 시제\n- 현재','',null])assert.equal(K.kpParse(t),null);
  const html=K.kpHtml('■ 한 줄 핵심\n<img src=x onerror=1>\n■ <b>\n"a"\n■ 비교\n<i> | <u>\nb | c\n■ 순서\n<s> | <q> | <a>',[],true);
  assert.doesNotMatch(html,/<img|<i>|<u>|<s>|<q>|<a>|<b>"/);
});
test('PDF 여러 쪽의 개념은 쪽 번호와 함께 한 장씩 나뉘고, 단원은 앞쪽을 잇는다',()=>{
  const card=(title,category='')=>({kind:'note',title,category,core:title+' 핵심',shape:'list',body:['a']});
  const g=K.groupScanResults([[card('하나','문법 / 가정법'),card('둘')],null,[card('셋'),{kind:'practice',question:'q',answer:'A'},{kind:'memo',term:'t',meaning:'m'}]]);
  const notes=new Map(g).get('note');
  assert.deepEqual(notes.map(n=>[n.title,n.page]),[['하나',1],['둘',1],['셋',3]]);assert.equal(new Map(g).has('practice'),false);
  assert.deepEqual(K.kpPartOf(notes,[]),['문법/가정법','문법/가정법','문법/가정법']);
  assert.deepEqual(K.kpPartOf([{category:''},{category:'Grammar'}],['grammar']),['기타','grammar']);
});
test('잊으면 내일, 기억하면 점점 멀리. 두 번 이어 기억하면 자꾸 잊는 요점에서 빠진다',()=>{
  const t='2026-12-30';let k=K.kpGrade(undefined,false,t);assert.deepEqual(k,{m:1,s:0,d:'2026-12-31',t});assert.equal(K.kpWeak({kp:k}),true);
  k=K.kpGrade(k,true,t);assert.equal(k.d,'2027-01-02');assert.equal(K.kpWeak({kp:k}),true);k=K.kpGrade(k,true,t);assert.equal(K.kpWeak({kp:k}),false);assert.equal(k.m,1);
  const content='■ 한 줄 핵심\nx',notes=[{id:'new',content},{id:'weak',content,kp:{m:3,s:0,d:t,t}},{id:'later',content,kp:{m:0,s:1,d:'2027-02-01',t}},{id:'old',content:'옛 요점'}];
  assert.deepEqual(K.kpQueue(notes,t).map(n=>n.id),['weak','new']);
  assert.deepEqual(K.kpQueue([notes[2]],t).map(n=>n.id),['later']);
});
test('빈칸학습에서 틀린 요점은 내일 다시 나오고, 틀린 낱말이 남는다',()=>{
  const t='2026-12-30';let k=K.kbGrade(undefined,['who','that'],t);
  assert.deepEqual(k,{m:1,s:0,d:'2026-12-31',t,b:['who','that']});assert.equal(K.kpWeak({kp:k}),true);
  k=K.kbGrade(k,['which'],t);assert.equal(k.m,1);assert.deepEqual(k.b,['who','that','which']);   // 같은 날 또 틀려도 한 번
  assert.equal(K.kbGrade(k,[],t),k);   // 같은 날 다시 맞혀도 내일 복습은 남는다
  const next=K.kbGrade(k,[],'2026-12-31');assert.deepEqual(next,{m:1,s:1,d:'2027-01-03',t:'2026-12-31'});
  assert.equal(K.kbGrade(next,[],'2027-01-01'),next);   // 다시 볼 날이 아니면 맞혀도 미루지 않는다
  assert.deepEqual(K.kbGrade(undefined,[],t),{m:0,s:1,d:'2027-01-02',t});
  assert.equal('b' in K.kpGrade(k,true,'2026-12-31'),false);
});
test('책에 예문이 없을 때만 AI 예문 칸이 생기고, 문제는 그 요점에 딸려 간다',()=>{
  const made=[{en:'The **annual** report is ready.',ko:'연례 보고서가 준비됐어요.'},{en:'She is **late**.',ko:''},{en:'세 번째'}],quiz={question:'The _____ report is ready.',A:'annual',B:'annually',C:'annuals',D:'annualize',answer:'a',explanation:'명사 앞이에요.'};
  const base={kind:'note',title:'형용사 자리',category:'문법',core:'명사 앞은 형용사예요.',shape:'formula',body:['_____ + 명사']};
  const n=K.kpFromScan({...base,trap:['부사는 안 돼요.'],made,quiz});
  assert.deepEqual(K.kpParse(n.content).map(x=>x.head),['한 줄 핵심','공식','AI 예문','자주 틀려요']);
  assert.deepEqual(K.kpParse(n.content)[2].lines,['The **annual** report is ready.','→ 연례 보고서가 준비됐어요.','She is **late**.']);
  assert.equal(K.kpFirst(n.content),'The annual report is ready.');assert.match(K.kpHtml(n.content),/<strong class="kp-key">annual<\/strong>/);
  assert.equal(new Map(K.groupScanResults([[{...base,made,quiz}]])).get('note')[0].quiz.answer,'a');
  const q=K.kpPractice([n.quiz],'문법')[0];assert.equal(q.answer,'A');assert.equal(q.src,'ai');
  assert.equal(K.kpPractice([{...quiz,B:'annual'}],'문법').length,0);
  assert.doesNotMatch(K.kpFromScan({...base,example:'an annual report',made}).content,/AI 예문/);
  assert.doesNotMatch(K.kpFromScan({...base,shape:'compare',body:[{name:'a',rule:'b',example:'c'},{name:'d',rule:'e'}],made}).content,/AI 예문/);
  for(const bad of [undefined,null,'글',{},[null,{en:5},{}]])assert.doesNotMatch(K.kpFromScan({...base,made:bad,quiz:bad}).content,/AI 예문/);
  assert.equal(K.kpParse(K.kpFromScan({...base,made:[{en:'■ 순서\n나쁜 줄',ko:'x'}]}).content).length,3);
});
test('예문을 채울 대상만 고르고, 암기에 저장된 문법은 원래 칸을 건드리지 않는다',()=>{
  const content='■ 한 줄 핵심\n명사 앞은 형용사예요.';
  assert.equal(K.kpNeeds({content}),true);assert.equal(K.kpNeeds({content,kx:1}),false);assert.equal(K.kpNeeds({content:'옛 요점'}),false);
  assert.equal(K.kpNeeds({content:content+'\n■ 이렇게 구별해요\n빈칸을 봐요.'}),true);
  assert.equal(K.kpNeeds({content:K.kpAddMade(content,[{en:'an **annual** report'}])}),false);
  assert.equal(K.kpMemoNeeds({type:'memo',question:'명사 자리',answer:'[관사 _____ 전치사]는 명사'}),true);
  assert.equal(K.kpMemoNeeds({type:'memo',question:'명사 자리',answer:'명사',explanation:'The delivery of goods was late.'}),false);
  assert.equal(K.kpMemoNeeds({type:'memo',question:'명사 자리',answer:'명사',kpx:'x'}),false);
  assert.equal(K.kpMemoEx({question:'x'}),'');assert.doesNotMatch(K.kpMemoEx({kpx:'<img src=x> **<b>**\n→ <i>'}),/<img|<i>|<b>(?!AI)|<b><\/b>/);
});
const S=new Function(code+cut('/* ---------- 말로 설명하기 · 순수 함수 (','/* ---------- 말로 설명하기 · 순수 함수 끝')+';return {sayPoints,sayAsk,sayUnit,sayPrompt,sayRead,sayWav,sayNote,sayNext,sayJoin};')();
test('말로 설명하기: 말해야 할 줄에는 예문이 빠지고, 표와 순서는 한 줄씩 나뉜다',()=>{
  const c='■ 한 줄 핵심\n뒤에 오는 말이 달라요.\n■ 비교\nduring | + 명사 | during the meeting | 회의하는 동안\nwhile | + 주어 + 동사\n■ AI 예문\nHe slept **during** it.\n■ 이렇게 구별해요\n뒤를 봐요\n■ 자주 틀려요\n**while** 뒤에 명사만 쓰면 틀려요.';
  assert.deepEqual(S.sayPoints(c).map(p=>p.text),['뒤에 오는 말이 달라요.','during: + 명사 · 회의하는 동안','while: + 주어 + 동사','while 뒤에 명사만 쓰면 틀려요.']);
  assert.match(S.sayAsk(c),/어떻게 다른지/);
  assert.deepEqual(S.sayPoints('- 하나\n\n→ 뜻\n• 둘').map(p=>p.text),['하나 → 뜻','둘']);   // 카드가 아닌 예전 요점
  assert.deepEqual(S.sayPoints(''),[]);assert.equal(S.sayPoints('가\n'.repeat(30)).length,10);
  const u=S.sayUnit({id:'r',title:'시제',part:'문법',items:Array.from({length:7},(_,i)=>({question:'q'+i,answer:i===6?'':'a'+i}))});
  assert.deepEqual(u.map(x=>x.terms.length),[5,1]);assert.equal(u[0].points[0].text,'q0: a0');assert.equal(u[0].grade,false);
});
test('말로 설명하기: AI 가 빠뜨리거나 지어낸 번호는 말하지 않은 것으로 본다',()=>{
  const r=S.sayRead({heard:' 뒤에  명사 ',points:[{n:0,s:'o'},{n:1,s:'p'},{n:9,s:'o'},{n:2,s:'이상'}],wrong:[{said:'a',fix:''},{said:'a',fix:'b'}]},4);
  assert.deepEqual(r.marks,['o','p','x','x']);assert.equal(r.heard,'뒤에 명사');assert.equal(r.wrong.length,1);assert.equal(r.ok,false);
  assert.equal(S.sayRead({heard:'x',points:[{n:0,s:'o'},{n:1,s:'p'}],wrong:[]},2).ok,true);
  assert.equal(S.sayRead({heard:'x',points:[{n:1,s:'o'},{n:2,s:'o'}]},3).ok,false);   // 핵심을 빠뜨리면 기억한 것으로 권하지 않는다
  assert.equal(S.sayRead({heard:'',points:[{n:0,s:'o'}]},1),null);
  assert.equal(S.sayRead({heard:'',points:[{n:0,s:'o'}]},1,'내가 쓴 글').heard,'내가 쓴 글');
  assert.throws(()=>S.sayRead({heard:'x'},1),/형식/);
});
test('말로 설명하기: 빠뜨린 줄만 하나씩 되묻고, 처음에 맞게 말한 줄은 지워지지 않는다',()=>{
  const pts=[{text:'가'},{head:'공식',text:'나'},{text:'다'}],first={...S.sayRead({heard:'가',points:[{n:0,s:'o'},{n:1,s:'x'},{n:2,s:'p',q:'다는요?'}]},3),asked:[],late:[false,false,false]};
  assert.deepEqual(S.sayNext(first,pts),{n:1,q:'어떤 모양으로 쓰는지 떠올려 볼까요?'});first.asked.push(1);
  const next=S.sayJoin(first,S.sayRead({heard:'나',points:[{n:0,s:'x'},{n:1,s:'o'}]},3));
  assert.deepEqual(next.marks,['o','o','p']);assert.deepEqual(next.late,[false,true,false]);assert.equal(next.ok,false);assert.equal(next.heard,'가\n나');
  assert.deepEqual(S.sayNext(next,pts),{n:2,q:'다는요?'});next.asked.push(2);assert.equal(S.sayNext(next,pts),null);   // 같은 줄은 두 번 묻지 않는다
  assert.equal(S.sayNext({...first,asked:[],marks:['x','x','x']},pts),null);
  assert.match(S.sayPrompt({points:pts},'','다는요?'),/"되물은_질문":"다는요\?"/);
});
test('말로 설명하기: 마이크 소리가 16kHz WAV 로 바뀐다',()=>{
  const w=S.sayWav([new Float32Array(24000).fill(.5),new Float32Array(24000).fill(-2)],48000),v=new DataView(w.buffer);
  assert.equal(w.length,44+32000);assert.equal(Buffer.from(w.slice(0,4)).toString(),'RIFF');assert.equal(v.getUint32(24,true),16000);assert.equal(v.getUint32(40,true),32000);
  assert.equal(v.getInt16(44,true),16383);assert.equal(v.getInt16(w.length-2,true),-32768);
});
const holes=(n)=>{const w=K.kbWords(n);return K.kbMask(n.content,w).text.replace(/[\uE100-\uF8FF]/g,c=>'['+w[c.charCodeAt(0)-0xE100]+']');};
test('빈칸은 요점의 모양을 보고 저절로 생기고, 이름과 표제는 남긴다',()=>{
  const n=(title,r)=>({title,content:K.kpFromScan({title,...r}).content});
  assert.match(holes(n('조선의 시작',{core:'새 나라가 세워졌어요.',shape:'order',body:[{mark:'1388',name:'위화도 회군',desc:''},{mark:'1394',name:'한양 천도',desc:''}]})),/1388 \| \[위화도 회군\]\n1394 \| \[한양 천도\]/);
  assert.match(holes(n('촬영법',{core:'찍는 방법이에요.',shape:'list',body:['중심선: 미측 15°','거리: 100 cm']})),/중심선: \[미측 15°\]\n거리: \[100 cm\]/);
  assert.match(holes(n('형용사 자리',{core:'명사 앞은 형용사예요.',shape:'list',body:['관사 + 형용사 + 명사'],made:[{en:'The **annual** report is ready.',ko:''}]})),/The \*\*\[annual\]\*\* report/);
  assert.deepEqual(K.kbWords({title:'취소',content:'취소권은 추인할 수 있는 날로부터 3년 내에 행사해야 한다.'}),['3년']);   // 카드가 아닌 예전 요점도 된다
  assert.equal(K.kbWords({title:'광합성',content:'명반응 장소: 틸라코이드\n명반응에서 물을 분해해 산소를 만든다.'}).includes('명반응'),false);
  assert.deepEqual(K.kbWords({title:'x',content:''}),[]);
});
test('같은 낱말은 어디에 있든 함께 가려지고, 다른 낱말의 일부는 가리지 않는다',()=>{
  const m=(t,...w)=>K.kbMask(t,w).text.replace(/[\uE100-\uF8FF]/g,c=>'['+(c.charCodeAt(0)-0xE100)+']');
  assert.equal(m('용매가 이동한다. 이동은 용매만 한다. 용매화','용매'),'[0]가 이동한다. 이동은 [0]만 한다. 용매화');
  assert.equal(m('cat category cat은 15 150','cat','15'),'[0] category [0]은 [1] 150');
  assert.equal(m('■ 명사\n명사 앞','명사'),'■ 명사\n[0] 앞');   // 칸 이름은 그대로 둔다
  assert.equal(m('과거동사와 과거','과거','과거동사'),'[1]와 [0]');
});
test('AI 가 고른 빈칸은 요점에 그대로 있는 것만 담고, 고치거나 모두 뺀 것도 지켜진다',()=>{
  const r=K.kpFromScan({title:'삼투압',core:'물이 옮겨 가는 힘이에요.',shape:'list',body:['용매가 농도가 높은 쪽으로 이동한다'],blank:['용매','삼투압','없는 말','용매',7,null]});
  assert.deepEqual(r.kb,['용매']);assert.equal('kb' in K.kpFromScan({title:'x',core:'y',shape:'list',body:['z']}),false);
  assert.deepEqual(K.kbWords({title:'삼투압',content:r.content,kb:['농도']}),['농도']);
  assert.deepEqual(K.kbWords({title:'삼투압',content:r.content,kb:[]}),[]);
  assert.ok(K.kbWords({title:'삼투압',content:r.content,kb:['지워진 말']}).length);   // 요점을 고쳐 낱말이 사라지면 다시 고른다
});
test('빈칸 화면의 글은 모두 이스케이프되고, 보기에는 답과 다른 낱말이 섞인다',()=>{
  const c='■ 한 줄 핵심\n<img src=x> 용매\n■ 비교\n<i>a</i> | 용매\nb | c',html=K.kbHtml(K.kbMask(c,['용매']).text,i=>'<u>'+i+'</u>');
  assert.doesNotMatch(html,/<img|<i>/);assert.equal(html.match(/<u>0<\/u>/g).length,2);assert.doesNotMatch(html,/용매/);
  const t=K.kbTokens('용매가 이동한다',['용매']);assert.deepEqual(t.list,['용매','이동한다']);
  assert.deepEqual(K.kbChoices(['용매'],['용매','산소','15','이동','물질','농도'],'용매가 이동한다'),['용매','산소','물질','농도']);
});
test('요점 파일은 몇 개든, 사이가 빠져도 나란한 둘의 색이 다르다',()=>{
  assert.equal(new Set(K.KP_FILES).size,6);
  const all=[...Array(30).keys()],apart=l=>l.every((c,i)=>!i||c!==l[i-1]);
  assert.deepEqual(K.kpHues(all.slice(0,7)),[...K.KP_FILES,K.KP_FILES[0]]);   // 다 보일 때는 늘어놓은 순서 그대로
  for(let step=1;step<30;step++)for(let from=0;from<6;from++)assert.ok(apart(K.kpHues(all.filter(i=>i>=from&&(i-from)%step===0))));
  assert.ok(apart(K.kpHues([0,6,12,18,1,7,2])));
});

const T=new Function(code+line('const WL_PAGE=').split('\n')[0]+'\n'+cut('function wlPos(','function wlTools(')+cut('/* ---------- 노아와 대화하기 · 순수 함수 (','/* ---------- 노아와 대화하기 · 순수 함수 끝')+';return {echoLines,talkGoals,sayPick,echoPrompt,echoCheck,echoMark,echoHtml,soundTip,sayEnglish,talkUsed,talkPrompt,talkRead,talkScene,talkOpenPrompt,talkOpenRead,talkHello,talkWords,aiPart,saySplit};')();
const NOTE={id:'1',part:'관계사',title:'관계대명사',content:'■ 한 줄 핵심\n앞의 명사를 꾸며요.\n■ 공식\n명사 + who + 동사\n■ AI 예문\nThe man **who** called you is here.\n→ 전화한 남자가 여기 있어요.\n■ 예시\nI know the girl who won. (이긴 소녀를 알아요.)\n빈칸은 _____ 입니다'};
const MEMO={question:'postpone',answer:'미루다; 연기하다',explanation:'동사\nThe meeting was postponed until Friday.\n회의는 금요일로 미뤄졌다.'};
test('따라 말하기: 요점의 예문 칸과 암기의 예문에서 영어 문장만 고른다',()=>{
  const l=T.echoLines([NOTE,{...NOTE,id:'2'}],[MEMO,{question:'대동법',answer:'공물을 쌀로 냄',explanation:'광해군 때 시행'}]);
  assert.deepEqual(l.map(x=>[x.en,x.ko]),[['The man **who** called you is here.','전화한 남자가 여기 있어요.'],['I know the girl who won.','이긴 소녀를 알아요.'],['The meeting was postponed until Friday.','회의는 금요일로 미뤄졌다.']]);
  assert.equal(l[2].term,'postpone');assert.deepEqual(T.echoLines([{content:'그냥 글'}],[]),[]);
});
test('따라 말하기: 못 들은 낱말과 다르게 들린 낱말을 찾는다',()=>{
  const L=[{en:"I'm going to the store."},{en:'The meeting was **postponed** until Friday.'},{en:'She has three dogs.'}];
  const r=T.echoCheck(L,"I am going to store. The meeting was postpone until Friday. She has 3 dogs.");
  assert.deepEqual(r.map(x=>x.ok.map(Number).join('')),['11101','111011','1111']);assert.equal(r[1].heard,'the meeting was postpone until friday');assert.deepEqual(r[1].as,['','','','postpone','','']);
  assert.deepEqual(T.echoCheck(L,'').map(x=>x.ok.some(Boolean)),[false,false,false]);
  assert.deepEqual(T.echoCheck([{en:'I see two men there.'}],'I sea to men their')[0].ok,[true,true,true,true,true]);   // 소리가 같으면 맞은 것
  const m=T.echoMark({en:'Can you recommend a good restaurant?'},'can you recommend a good restaurant','Can you recommend a good lestaurant?');
  assert.deepEqual(m.marks,[2,2,2,2,2,1]);assert.equal(m.as[5],'lestaurant');
  assert.deepEqual(T.echoMark({en:'She has a zoo ticket.'},'she has a jew ticket').marks,[2,2,2,0,2]);
  const h=T.echoHtml('Go **to** the zoo',[2,1,2,0]);assert.match(h,/class="near">to<\/span>/);assert.match(h,/class="miss">zoo</);assert.doesNotMatch(h,/\*\*/);assert.match(T.echoHtml('a <b> c',[true,true,true]),/&lt;/);assert.doesNotMatch(T.echoPrompt(),/postponed/);
});
test('따라 말하기: 한국어를 쓰는 사람이 자주 바꿔 내는 소리에만 고치는 법을 알려 준다',()=>{
  const t=(a,b)=>T.soundTip(a,b).slice(0,4).trim();
  assert.deepEqual([['restaurant','lestaurant'],['light','right'],['work','walk'],['fan','pan'],['very','berry'],['think','sink'],['zoo','jew'],['life','lipe'],['she','see']].map(x=>t(...x)[0]),['R','L','R','F','V','T','Z','F','S']);
  assert.match(T.soundTip('postponed','postpone'),/끝에 붙은 d/);assert.match(T.soundTip('cat','cut'),/모음/);assert.equal(T.soundTip('meeting','table'),'');assert.equal(T.soundTip('word',''),'');
});
test('노아가 읽어 줄 영어만 고른다',()=>{assert.equal(T.sayEnglish('**look** forward to'),'look forward to');for(const x of ['대동법','I ____ go','a','x '.repeat(150)])assert.equal(T.sayEnglish(x),'');});
test('노아와 대화하기: 써 볼 말은 영어만, 바뀐 꼴로 말해도 쓴 것으로 본다',()=>{
  const g=T.talkGoals([NOTE],[MEMO,MEMO,{question:'대동법',answer:'x'}]);assert.deepEqual(g,[{word:'postpone',ko:'미루다'},{word:'who',ko:'관계대명사'}]);
  assert.ok(T.talkUsed(g[0],'We postponed it.'));assert.ok(!T.talkUsed(g[0],'We post it.'));assert.ok(T.talkUsed(g[1],'Who is it?'));assert.ok(!T.talkUsed(g[1],'the whole day'));
  const p=T.talkPrompt(g,[{who:'noah',text:'Hi'},{who:'me',text:'I postponed it'}],2),d=JSON.parse(p.slice(p.lastIndexOf('\n')+1));
  assert.deepEqual(d.아직_안_쓴_말,['who']);assert.deepEqual(d.지금까지,['노아: Hi','친구: I postponed it']);assert.match(T.talkPrompt(g,[],0),/질문은 하지 않습니다/);
  assert.equal(new Set(T.sayPick([1,2,3,4,5],3)).size,3);assert.deepEqual(T.sayPick([1],3),[1]);
});
test('노아와 대화하기: 답이 다 오기 전에 끝난 문장부터 말한다',()=>{
  const raw='{"heard":"I go","reply":"It\\u0027s \\"nice\\"! What';
  assert.deepEqual(T.aiPart(raw,'reply'),{text:'It\'s "nice"! What',done:false});assert.deepEqual(T.aiPart(raw+' time?","ko":"','reply'),{text:'It\'s "nice"! What time?',done:true});
  assert.deepEqual(T.aiPart(raw,'ko'),{text:'',done:false});assert.equal(T.aiPart('{"reply":"a\\','reply').text,'a');assert.equal(T.aiPart('{"reply":"a\\u00','reply').text,'a');
  let x=T.saySplit("Hi, I'm Noah! What",0,false);assert.deepEqual(x.parts,["Hi, I'm Noah!"]);
  x=T.saySplit("Hi, I'm Noah! What is 3.5? Ok.",x.at,true);assert.deepEqual(x,{parts:['What is 3.5? Ok.'],at:30});
  assert.deepEqual(T.saySplit('Yes! I like it a lot.',0,true).parts,['Yes! I like it a lot.']);assert.deepEqual(T.saySplit('끝에 점이 없는 말',0,true).parts,['끝에 점이 없는 말']);assert.deepEqual(T.saySplit('Still going on.',0,false).parts,[]);
});
test('노아와 대화하기: 못 들은 말은 버리고, 같은 문장을 고쳐 주지 않는다',()=>{
  assert.equal(T.talkRead({heard:' ',reply:'Hi'}),null);assert.throws(()=>T.talkRead({heard:'hello'}));
  assert.equal(T.talkRead({heard:'I am fine',reply:'Good!',fix:{better:'I am fine.',why:'x'}}).fix,null);
  assert.deepEqual(T.talkRead({reply:'Nice!',ko:'좋아!',fix:{better:'I went home.',why:'지난 일이에요.'}},'I go home'),{heard:'I go home',reply:'Nice!',ko:'좋아!',words:[],fix:{better:'I went home.',why:'지난 일이에요.'}});
});
test('노아와 대화하기: 배운 문장에서 이야깃거리를 가져오고 첫마디에서 정한 주제를 이어 간다',()=>{
  const l=T.echoLines([NOTE],[MEMO]),g=T.talkGoals([],[MEMO]),c=T.talkScene('여행/일',g,l),tail=p=>JSON.parse(p.slice(p.lastIndexOf('\n')+1));
  assert.equal(c.part,'여행 › 일');assert.match(c.lines[0],/^The meeting was postponed until Friday\. \(회의는/);assert.equal(c.lines.length,3);assert.ok(!c.lines.join('').includes('**'));
  assert.deepEqual(tail(T.talkOpenPrompt(g,c)).배운_문장,c.lines);
  const p=T.talkPrompt(g,[],2,'I go',c,'미뤄진 회의');assert.equal(tail(p).오늘_주제,'미뤄진 회의');assert.equal(tail(p).친구의_글,'I go');
  assert.equal(T.talkOpenRead({reply:' '}),null);assert.equal(T.talkOpenRead(null),null);assert.deepEqual(T.talkOpenRead({topic:'회의',reply:"Hi, I'm Noah! What was it?",ko:'안녕, 난 노아야! 뭐였어?'}),{topic:'회의',text:"Hi, I'm Noah! What was it?",ko:'안녕, 난 노아야! 뭐였어?',words:[]});
  assert.deepEqual(T.talkWords([{en:'refresh',ko:'상쾌하게 하다'},{en:'Refresh',ko:'또'},{en:'castle',ko:'성'},{en:'ride',ko:''},null],'It refreshed me.'),[{en:'refresh',ko:'상쾌하게 하다'}]);assert.deepEqual(T.talkWords('x','x'),[]);   // 노아의 말에 없는 낱말, 뜻이 없는 낱말은 버린다
  assert.match(T.talkHello(g,c).text,/"The meeting was postponed until Friday\." Can you make your own sentence with "postpone"/);assert.match(T.talkHello(g,{part:'',lines:[]}).text,/"postpone"/);
});
const H=new Function(code+cut('/* ---------- 말로 설명하기 · 순수 함수 (','/* ---------- 말로 설명하기 · 순수 함수 끝')+cut('/* ---------- 노아에게 가르쳐 주기 · 순수 함수 (','/* ---------- 노아에게 가르쳐 주기 · 순수 함수 끝')+';return {sayNote,teachHello,teachPrompt,teachRead,teachStart,teachAdd,teachNext,teachMissed,teachGrade,TEACH_TURNS};')();
const WAR=H.sayNote({id:'h',title:'임진왜란',part:'조선',content:'■ 한 줄 핵심\n일본이 쳐들어온 전쟁\n■ 순서\n선조의 피란\n의병의 활약\n일본군 철수'});
test('노아에게 가르쳐 주기: 빠뜨린 줄만 하나씩 묻고, 틀린 줄은 한 번 더 묻는다',()=>{
  assert.match(H.teachHello(WAR),/임진왜란.*차례대로/);
  let st=H.teachStart(WAR),r=H.teachRead({react:'고맙구나.',points:[{n:0,s:'o'},{n:1,s:'o'},{n:2,s:'x',q:'선조가 떠난 뒤 누가 싸웠니?'}],wrong:[{n:1,said:'한양에 남았다',fix:'의주로 갔어요.'}]},4,'글');
  assert.deepEqual(r.marks,['o','p','x','x']);assert.deepEqual(r.off,[1]);   // 틀렸다고 한 줄은 맞게 말한 것으로 세지 않는다
  st=H.teachAdd(st,r);let q=H.teachNext(st,WAR.points,r.off);assert.equal(q.n,1);st.tries[1]++;
  q=H.teachNext(st,WAR.points,r.off);assert.equal(q.n,1);st.tries[1]++;
  q=H.teachNext(st,WAR.points,r.off);assert.deepEqual(q,{n:2,q:'선조가 떠난 뒤 누가 싸웠니?'});st.tries[2]++;
  st=H.teachAdd({...st,seen:[false,false,true,false]},H.teachRead({points:[{n:0,s:'x'},{n:2,s:'o'},{n:3,s:'o'}]},4,'글'));
  assert.deepEqual(st.marks,['o','p','x','o']);assert.deepEqual(H.teachMissed(st),[1,2]);   // 보여 준 줄은 따라 말해도 빠뜨린 줄이다
  assert.equal(H.teachNext(st,WAR.points),null);assert.equal(H.teachNext({...H.teachStart(WAR),turns:H.TEACH_TURNS},WAR.points),null);
  assert.equal(H.teachRead({heard:''},4),null);
});
test('노아에게 가르쳐 주기: 빠뜨리면 내일, 같은 날 여러 번 해도 한 번으로 센다',()=>{
  const D='2026-12-30',bad=H.teachGrade(undefined,false,D);assert.deepEqual(bad,{m:1,s:0,d:'2026-12-31',t:D});
  assert.equal(H.teachGrade(bad,false,D),bad);assert.equal(H.teachGrade(bad,true,D),bad);
  assert.equal(H.teachGrade(bad,true,'2026-12-31').s,1);const later={m:0,s:2,d:'2027-01-20',t:'2026-12-20'};assert.equal(H.teachGrade(later,true,D),later);
  const p=H.teachPrompt(WAR,['o','x','x','x'],'왜 그랬을까?','글'),d=JSON.parse(p.slice(p.lastIndexOf('\n')+1));assert.deepEqual(d.앞에서_이미_말한_번호,[0]);assert.equal(d.요점.length,4);
});
