import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=src.slice(src.indexOf('function unitPublisher('),src.indexOf('const FP =',src.indexOf('function unitPublisher(')));
const {unitCategory,unitGroups,unitMatches,unitSelection}=new Function(code+';return {unitCategory,unitGroups,unitMatches,unitSelection};')();
test('recognizes screenshot verb labels, preserves separate verbal categories and other word classes',()=>{
 for(const cat of ['동사형식 1형식 단독자동사','동사형식 1형식 자동사+전치사','동사형식 2형식 동사','동사형식 3형식 동명사목적어','동명사목적어동사','동사형식 4형식 수여동사','동사형식 5형식 기타','1형식 동사','Verb patterns'])assert.equal(unitCategory(cat),'동사',cat);
 for(const [cat,expected] of [['동명사관용표현','준동사'],['to부정사','준동사'],['01. 형용사+전치사','형용사'],['불가산명사','명사'],['부사절 접속사','접속사'],['관계대명사','대명사'],['전치사 구문','전치사'],['부사 어휘','부사'],['CT 촬영','기타 단원'],['영상학 > 흉부','영상학']])assert.equal(unitCategory(cat),expected,cat);
});
test('every exact unit survives grouping unchanged and counts remain exact',()=>{
 const rows=[['동사형식 1형식 단독자동사',26],['동사형식 2형식 동사',15],['형용사',8],['기타',4],['<script>',1],['동명사관용표현',48]];
 const before=JSON.stringify(rows),groups=unitGroups(rows);assert.equal(JSON.stringify(rows),before);
 assert.deepEqual(groups.flatMap(g=>g.rows).sort(),rows.slice().sort());assert.equal(groups.reduce((n,g)=>n+g.total,0),102);
 assert.deepEqual(groups.map(g=>g.name),['동사','준동사','형용사','기타 단원']);
});
test('subset checkbox is mixed and respects original IDs; search never mutates selection',()=>{
 const rows=[['동사 형식',9],['동사 표현',3]],sel=new Set(['동사 형식']);assert.deepEqual(unitSelection(rows,sel),{units:1,count:9,checked:false,mixed:true});
 assert.equal(unitMatches('동사 형식','동사형식'),true);assert.equal(unitMatches('형용사','동사'),false);
 assert.deepEqual(unitSelection(rows,new Set(rows.map(x=>x[0]))),{units:2,count:12,checked:true,mixed:false});
 assert.deepEqual([...sel],['동사 형식']);
});
const {unitDisplayName,unitAliasKey,unitAliases}=new Function(code+';return {unitDisplayName,unitAliasKey,unitAliases};')();
test('publisher vocabulary is grouped under vocabulary, adjectives and complements remain separate',()=>{
 for(const name of ['해커스단어 Day 01','해커스 단어장 3','Hackers Vocabulary Day 1','단어장 Day 2','형용사 해커스 단어'])assert.equal(unitCategory(name),'단어장',name);
 for(const name of ['형용사','감정 형용사','Adjective forms'])assert.equal(unitCategory(name),'형용사',name);
 for(const name of ['보어','주격 보어','목적격보어','Complement patterns'])assert.equal(unitCategory(name),'보어',name);
 assert.equal(unitDisplayName('해커스단어 Day 01'),'Day 01');
 assert.equal(unitDisplayName('Hackers Vocabulary Day 1'),'Day 1');
 assert.equal(unitDisplayName('해커스'),'단어');
});
test('duplicate labels combine into one display row but preserve every raw category',()=>{
 const rows=[['해커스단어 Day 01',8],['Hackers Vocabulary DAY 1',3],['단어장 Day 1',2],['해커스단어 Day 2',4]];
 const before=JSON.stringify(rows),aliases=unitAliases(rows);
 assert.equal(aliases.length,2);assert.equal(aliases[0].total,13);assert.equal(aliases[1].total,4);
 assert.deepEqual(aliases.flatMap(x=>x.rows),rows);assert.equal(JSON.stringify(rows),before);
 assert.equal(unitSelection(aliases[0].rows,new Set([rows[0][0]])).mixed,true);
 assert.equal(unitAliasKey('형용사 자리'),unitAliasKey('형용사자리'));
 assert.notEqual(unitAliasKey('형용사 1'),unitAliasKey('형용사 2'));
});
const {unitOrgChange,unitOrgRead,unitTitle,unitCommonFolders,unitDuplicateRows,unitDuplicateCsv}=new Function(code+';return {unitOrgChange,unitOrgRead,unitTitle,unitCommonFolders,unitDuplicateRows,unitDuplicateCsv};')();
test('repeated meaningful tokens create an automatic group without grouping unrelated terms',()=>{
 const cats=[['회의 표현',2],['회의 어휘',3],['계약 체결',2],['계약 해지',4],['사진',1],['형용사 자리',4]];
 const groups=unitGroups(cats);assert.equal(groups.find(g=>g.name==='회의').total,5);assert.equal(groups.find(g=>g.name==='계약').total,6);
 assert.equal(groups.find(g=>g.name==='기타 단원').total,1);assert.equal(groups.find(g=>g.name==='형용사').total,4);
 assert.equal(unitCommonFolders([['초음파검사',1],['초음파기기',2]]).get('초음파검사'),'초음파');
});
test('custom folders, move, merge and reset only modify layout metadata',()=>{
 const cats=[['형용사',3],['보어',4],['회의 표현',1]],available=new Set(cats.map(x=>x[0])),raw={};
 const created=unitOrgChange(raw,'create',[],'내 단어장','',available);assert.equal(created['f:내 단어장'],true);
 const moved=unitOrgChange(created,'move',['형용사'],'내 단어장','',available);assert.equal(unitGroups(cats,moved).find(g=>g.name==='내 단어장').total,3);
 const merged=unitOrgChange(moved,'merge',['형용사','보어'],'내 단어장','문법 단어',available);
 const group=unitGroups(cats,merged).find(g=>g.name==='내 단어장');assert.equal(group.total,7);assert.equal(unitAliases(group.rows,merged).length,1);assert.equal(unitTitle('형용사',merged),'문법 단어');
 assert.deepEqual(raw,{});assert.equal(created['u:형용사'],undefined);assert.equal(moved['u:보어'],undefined);
 const reset=unitOrgChange(merged,'reset',['형용사','보어'],'','',available);assert.equal(unitTitle('형용사',reset),'형용사');assert.equal(unitGroups(cats,reset).find(g=>g.name==='보어').total,4);
 assert.throws(()=>unitOrgChange(merged,'move',['missing'],'내 단어장','',available));assert.throws(()=>unitOrgChange(merged,'merge',['형용사'],'내 단어장','x',available));
 assert.equal(unitOrgRead({'u:x':{folder:'x',label:'x'},bogus:true}).bogus,undefined);
});
test('duplicate report lists all matching terms including different meanings, escapes formulas and leaves records alone',()=>{
 const bank=[{id:'1',type:'memo',question:' Apple ',answer:'사과',part:'A',recall:[['2026-12-20',1]]},{id:'2',type:'memo',question:'ＡＰＰＬＥ',answer:'회사',part:'B'},{id:'3',type:'memo',question:'=cmd',answer:'x',part:'B'},{id:'4',type:'memo',question:'=cmd',answer:'y',part:'C'},{id:'5',type:'quiz',question:'apple',answer:'A'}];
 const before=JSON.stringify(bank),rows=unitDuplicateRows(bank,{});assert.equal(rows.length,4);assert.equal(rows[0][5],2);assert.equal(rows[1][1],'회사');
 const csv=unitDuplicateCsv(rows);assert.ok(csv.startsWith('\uFEFF'));assert.ok(csv.includes('"\'=cmd"'));assert.equal(JSON.stringify(bank),before);
});
test('compound part-of-speech names with trailing or embedded grammar terms are recognized',()=>{
 for(const name of ['감정타동사','명사짝꿍타동사','짝없는자동사','지각사역동사','To부정사목적어동사'])assert.equal(unitCategory(name),'동사',name);
 for(const name of ['명사짝꿍형용사','헷갈리는형용사','수량형용사명사수일치','be+형용사+전치사'])assert.equal(unitCategory(name),'형용사',name);
 for(const name of ['사람명사','헷갈리는명사','가산불가산비교','불가산대표','순수명사(동명사형태)'])assert.equal(unitCategory(name),'명사',name);
 assert.equal(unitCategory('목적격보어(형용사명사)'),'보어');assert.equal(unitCategory('동사형식 5형식 toV목적보어'),'동사');
 assert.equal(unitDisplayName('해커스 보카 Day 01 · 채용'),'Day 01 · 채용');
});
test('recurring two-syllable suffix and infix roots group even without a keyword dictionary',()=>{
 const rows=[['흉부촬영기법',2],['골반촬영조건',3],['무릎촬영자세',4],['신입채용',5],['경력채용',6],['특수검사법',7],['응급검사절차',8],['독립',1]];
 const groups=unitGroups(rows);
 for(const [root,count] of [['촬영',9],['채용',11],['검사',15]])assert.equal(groups.find(g=>g.name===root)?.total,count,root);
 assert.equal(groups.find(g=>g.name==='기타 단원').total,1);
 assert.deepEqual(groups.flatMap(g=>g.rows).sort(),rows.slice().sort());
});
test('grammatical head wins over overlapping modifiers, quotes and parenthetical terms',()=>{
 for(const [name,expected] of [['감정타\'동사\'','동사'],['사람\'명사\'','명사'],['순수\'명사\' (동명사형태)','명사'],['지각사역\'동사\'','동사'],['타동사+전치사','동사'],['자동사vs타동사','동사'],['명사짝꿍타동사','동사'],['명사짝꿍형용사','형용사'],['목적격보어(형용사명사)','보어'],['수량형용사명사수일치','형용사'],['핵심대명사모음','대명사'],['핵심동명사모음','준동사'],['토익 다의어','다의어'],['사진묘사','사진묘사'],['틀린 문제 단어','오답 단어']])assert.equal(unitCategory(name),expected,name);
});
test('manual override wins and automatic category is used in duplicate export',()=>{
 const bank=[{type:'memo',question:'sample',part:'흉부촬영기법'},{type:'memo',question:'sample',part:'골반촬영조건'},{type:'memo',question:'other',part:'무릎촬영자세'}];
 assert.deepEqual(unitDuplicateRows(bank,{}).map(r=>r[3]),['촬영','촬영']);
 const org={'u:흉부촬영기법':{folder:'내 분류',label:''}};
 const groups=unitGroups(bank.map(q=>[q.part,1]),org);
 assert.equal(groups.find(g=>g.name==='내 분류').total,1);
 assert.equal(groups.find(g=>g.name==='촬영').total,2);
});
const {recentUnits}=new Function(code+';return {recentUnits};')();
test('최근 공부한 단원: 어제 공부한 단원이 섞어 푼 단원보다 먼저 나오고 원본은 그대로다',()=>{
 const rows=[['단어장 Day 1',30],['Day 01',10],['Day 2',40],['Day 3',40],['짧은 단원',3]];
 const history={'2026-12-24':{'단어장 Day 1':{done:12,correct:9},'Day 3':{done:1,correct:1}},'2026-12-25':{'Day 2':{done:1,correct:1},'단어장 Day 1':{done:1,correct:1}}},log={'2026-12-23':{'짧은 단원':2},'2026-12-01':{'Day 3':40}};
 const before=JSON.stringify([rows,history,log]),got=recentUnits(rows,history,log,{},'2026-12-25','2026-12-12');
 assert.deepEqual(got.map(u=>[u.label,u.day,u.n]),[['Day 1','2026-12-24',12],['짧은 단원','2026-12-23',2]]);
 assert.deepEqual(got[0].rows.map(r=>r[0]),['단어장 Day 1','Day 01']);
 assert.equal(JSON.stringify([rows,history,log]),before);
 // 많이 본 단원이 없으면 조금 본 단원이라도 보여 준다. 기록이 깨져도 멈추지 않는다
 assert.deepEqual(recentUnits(rows,{'2026-12-25':{'Day 2':{done:1}}},{},{},'2026-12-25','2026-12-12').map(u=>u.label),['Day 2']);
 assert.deepEqual(recentUnits(rows,undefined,{'2026-12-25':null,'엉뚱한 값':3},{},'2026-12-25','2026-12-12'),[]);
});
const {unitSide,unitSplit}=new Function(code+';return {unitSide,unitSplit};')();
test('확실한 문법만 요점으로 보낸다: 직접 정한 곳, 이름, 담긴 내용 순서 (v20261225-L)',()=>{
 const en=[{question:'invoice',answer:'송장'},{question:'be subject to',answer:'~의 대상이다'}],ko=[{question:'주어 자리에 오는 것',answer:'명사, 대명사, 동명사'}];
 for(const name of ['동사','준동사','명사','형용사','전치사','관사·한정사','구문·문법','토익 문법'])assert.equal(unitSide(name,en),'rule',name);
 for(const name of ['단어장','숙어·표현','오답 단어','명사 단어장','TOEIC vocabulary'])assert.equal(unitSide(name,ko),'word',name);
 assert.equal(unitSide('토익',en),'word');assert.equal(unitSide('토익',ko),'rule');assert.equal(unitSide('빈 곳',[]),'word');
 // 영어가 아닌 공책의 암기와 품사 표시가 붙은 단어는 암기에 남는다
 assert.equal(unitSide('한국사',[{question:'위화도 회군',answer:'이성계가 군대를 돌린 일'}]),'word');
 assert.equal(unitSide('독일어',[{question:'der Tisch',answer:'[명사] 책상'}]),'word');assert.equal(unitSide('한자',[{question:'집 가',answer:'[명사] 家'}]),'word');
 const raw={'f:토익':true,'u:명사':{folder:'토익',label:''}},before=JSON.stringify(raw),set=unitOrgChange(raw,'word',[],'명사','',new Set());
 assert.equal(JSON.stringify(raw),before);assert.equal(unitSide('명사',ko,set),'word');assert.equal(set['f:토익'],true);assert.deepEqual(set['u:명사'],raw['u:명사']);
 assert.equal(unitSide('명사',ko,unitOrgChange(set,'rule',[],'명사','',new Set())),'rule');
 assert.equal(unitOrgRead({'s:명사':'x'})['s:명사'],undefined);assert.equal(unitOrgChange(set,'create',[],'새 칸','',new Set())['s:명사'],'word');
});
test('나누어 보여도 모든 암기 항목이 암기나 요점 한 곳에 꼭 한 번 나온다 (v20261225-L)',()=>{
 const qs=['명사','복합명사','단어장 Day 1','토익 RC','토익 LC',undefined,'한국사','constructor','__proto__'].flatMap((part,i)=>[0,1].map(j=>({id:i+'-'+j,type:'memo',part,question:'w'+i+j,answer:'뜻',correctCount:3,favorite:true})));
 const before=JSON.stringify(qs),{groups,parents,rules}=unitSplit([...qs,{id:'q',type:'quiz',part:'명사'}],{});
 assert.deepEqual(parents.flatMap(g=>g.rows.flatMap(([c])=>groups[c].map(q=>q.id))).sort(),qs.map(q=>q.id).sort());
 assert.equal(JSON.stringify(qs),before);assert.deepEqual(rules.map(g=>g.name),['명사']);assert.equal(rules[0].total,4);
});
