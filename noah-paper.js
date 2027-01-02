/* 일지 속지 (v20261228-M): 월간, 주간, 일간을 한 권의 속지로 새로 그린다. 모눈, 플래너, 바인더에서 고른다 (기본 속지는 v20261228-N 에서 뺐다).
   인쇄된 것(선, 날짜, 이름표)과 손으로 쓴 것(할 일, 한 줄)을 글씨체로 나눈다. 기록은 읽기만 하고, 고치는 일은 원래 일지의 버튼에 맡긴다. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],A=x=>Array.isArray(x)?x:[];
const E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const KINDS=[['grid','모눈','큰 날짜와 연한 모눈종이. 하루가 시각 순서대로 흘러요.'],['ten','플래너','한 칸이 10분인 공부 플래너. 한 주 합계도 보여요.'],['ring','바인더','색지와 메모지. 다음에 할 일이 맨 위에 있어요.']],W='월화수목금토일',CIRC=['월','화','수','목','금','토','일'];
/* 글씨체는 속지를 처음 펼칠 때 받는다 */
let inked=false;const fonts=()=>{if(inked)return;inked=true;const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400&family=Gowun+Batang&family=IBM+Plex+Sans+KR:wght@400;500;600&family=Figtree:wght@500;700&family=Gowun+Dodum&family=Nanum+Pen+Script&display=swap';document.head.append(l);};
/* 날짜 */
const at=s=>new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10),12),str=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const shift=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return str(d);},dow=s=>(at(s).getDay()+6)%7,mon=s=>shift(s,-dow(s)),D=s=>+s.slice(8),M=s=>+s.slice(5,7);
const mins=t=>/^\d{2}:\d{2}$/.test(t||'')?+t.slice(0,2)*60+ +t.slice(3):NaN,clock=n=>String(n/60|0).padStart(2,'0')+':'+String(n%60|0).padStart(2,'0');
const span=n=>(n=Math.round(n))>=60?(n/60|0)+'시간'+(n%60?' '+n%60+'분':''):n+'분',hm=n=>(n=Math.round(n),(n/60|0)+':'+String(n%60).padStart(2,'0'));
const weekNo=s=>{const t=at(shift(mon(s),3));return 1+Math.round((at(shift(mon(s),3))-at(shift(mon(t.getFullYear()+'-01-04'),3)))/6048e5);},yday=s=>Math.round((at(s)-at(s.slice(0,4)+'-01-01'))/864e5)+1;
const weekName=s=>{const t=at(shift(mon(s),3));return (t.getMonth()+1)+'월 '+['첫째','둘째','셋째','넷째','다섯째'][Math.ceil(t.getDate()/7)-1]+' 주';};
/* 기록 읽기 */
const rec=k=>data?.studyDiary?.[k]||{},day=d=>rec('day:'+d);
const PENS=['#f4c0d3','#f8dd90','#b2ccf1','#fbcfaa','#ccbef0','#a9dce0','#e9bfe6','#dcd3c3'],JOB={'단어 외우기':'#f8dd90','문제 풀기':'#b2ccf1','오답 다시 보기':'#ccbef0','개념 정리':'#f4c0d3'};
function pen(t){t=String(t||'').replace(/^(단어|문제|다시 볼 것) \d+개( \d+)?$/,(_,k)=>({단어:'단어 외우기',문제:'문제 풀기'})[k]||'오답 다시 보기');const n=String(t||'').split(' · ')[0].trim(),b=n.replace(/ \d+$/,''),own=A(rec('pref:jobs').events).find(j=>PENS.includes(j?.color)&&(j.title===t||j.title===b)),parts=[...new Set([...A(data.questions),...A(data.notes)].map(x=>x?.part).filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))],i=parts.indexOf(n);
 return own?.color||(i>=0?PENS[i%8]:JOB[b])||PENS[[...n].reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,7)%8];}
const nice=t=>String(t||'').split(' · ').join(' ');
const occurs=(r,d)=>{const w=at(d).getDay();return !r.sleep&&!globalThis.NoahPlannerCore?.holiday?.(d)&&d>=(r.since||'0')&&(r.repeat==='daily'||(r.repeat==='weekdays'&&w>0&&w<6)||(r.repeat==='weekends'&&(w===0||w===6))||(r.repeat==='custom'&&A(r.days).includes(w)));};
function events(d){const raw=A(day(d).events),seen=new Set(raw.map(x=>x.id));return [...raw.filter(x=>!x.routineSkip),...A(rec('pref:routines').events).filter(r=>r&&occurs(r,d)).map(r=>({id:'routine:'+r.id+':'+d,title:r.title,time:r.time,duration:r.duration,kind:r.kind,routineId:r.id})).filter(r=>!seen.has(r.id))];}
const minutes=d=>Object.values(data.arkFocus||{}).reduce((n,x)=>n+(x?.day===d?+x.minutes||0:0),0);
function runs(d){const from=+new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8));return Object.entries(data.arkFocus||{}).flatMap(([id,r])=>A(r?.spans).filter(x=>Number.isFinite(x?.[0])&&Number.isFinite(x[1])).map(([a,b])=>({id,title:r.title||'',a:Math.max(0,(a-from)/6e4),b:Math.min(1440,(b-from)/6e4)}))).filter(x=>x.b>x.a).sort((x,y)=>x.a-y.a);}
const linked=d=>[...A(rec('month:'+d.slice(0,8)+'01').events),...A(rec('week:'+mon(d)).events)].filter(x=>x.day===d);
function items(d){const v=day(d),ts=A(v.tasks),ev=events(d).filter(e=>Number.isFinite(mins(e.time)));
 const l=ev.map(e=>{const t=ts.find(t=>t.title===e.title),rt=!!e.routineId&&e.kind!=='study';return{title:nice(e.title),raw:e.title,id:t?.id,eid:rt?'':t?.id||e.id,done:!!t?.done,rt,a:mins(e.time),b:Math.min(1440,mins(e.time)+Math.max(10,+e.duration||60)),runs:[],pen:rt?'#dccff5':pen(e.title)};});
 for(const t of ts)if(!l.some(x=>x.raw===t.title))l.push({title:nice(t.title),raw:t.title,id:t.id,eid:t.id,done:!!t.done,a:NaN,b:NaN,runs:[],pen:pen(t.title)});
 for(const r of runs(d)){const m=l.find(x=>!x.rt&&x.raw===r.title)||l.find(x=>!x.rt&&x.a<r.b&&x.b>r.a);if(m)m.runs.push(r);else l.push({title:nice(r.title)||'공부',raw:r.title,a:r.a,b:r.b,own:true,runs:[r],pen:r.title?pen(r.title):'#dcd3c3'});}
 for(const x of l)x.real=x.runs.reduce((n,r)=>n+r.b-r.a,0);
 /* 할 일 칸의 세 가지 모습: 다 했으면 체크, 아직이면 빈 칸, 손대지 못한 채 날이 지났으면 가위표. 계획 없이 공부한 것은 이미 한 일이다 (v20261230-I) */
 for(const x of l){x.ok=x.done||!x.id&&!x.rt&&x.real>0;x.miss=!!x.id&&!x.ok&&!x.real&&d<todayStr();}
 /* 루틴 자리에서 공부했으면 루틴 이름은 비운다. 두 글이 한 자리에 겹쳐 읽히지 않는다 */
 for(const x of l)if(x.rt)x.mute=l.some(y=>!y.rt&&y.a<x.b&&y.b>x.a&&(Math.abs(y.a-x.a)<45||Math.abs(y.a+y.b-x.a-x.b)<90));
 return l.sort((x,y)=>(x.a||1e4)-(y.a||1e4)||!!y.rt-!!x.rt);}
const shots=d=>{const off=new Set(A(day(d).noShots));return Object.entries(data.arkFocus||{}).filter(([,r])=>r?.day===d).flatMap(([run,r])=>A(r.att).filter(a=>a?.id&&!off.has(a.id)).map(a=>({run,id:a.id,title:nice(r.title)})));};
const next=d=>{if(d!==todayStr())return null;const n=new Date(),m=n.getHours()*60+n.getMinutes(),l=items(d).filter(x=>x.id&&!x.done);return l.find(x=>x.a<=m&&m<x.b)||l.find(x=>x.a>m)||l[0]||null;};
const dday=()=>{const e=data.goal?.examDate;return e?{day:e,name:data.goal.name||'시험'}:null;},left=d=>{const x=dday();if(!x)return'';const n=Math.round((at(x.day)-at(d))/864e5);return n>0?'D-'+n:n?'':'D-DAY';};
/* 조각 */
const svg=(p,w=20,s=1.6)=>'<svg viewBox="0 0 24 24" width="'+w+'" height="'+w+'" fill="none" stroke="currentColor" stroke-width="'+s+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const I={play:'<path fill="currentColor" d="M8 5.500v13l10.500-6.500z"/>',no:'<path d="m6.500 6.500 11 11m0-11-11 11"/>',tick:'<path d="m4.500 12.500 5 5.500 10.500-13"/>',l:'<path d="m14 6-6 6 6 6"/>',r:'<path d="m10 6 6 6-6 6"/>',dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',cam:'<path d="M3.500 8h4l1.500-2.500h6L16.500 8h4v11h-17z"/><circle cx="12" cy="13.200" r="3.200"/>'};
const b=(act,html,cls='',x='')=>'<button type="button" class="'+cls+'"'+(act?' data-sd="'+act+'"':'')+' '+x+'>'+html+'</button>';
function moon(d,r=9){const age=((at(d)-Date.UTC(2000,0,6,18,14))/864e5%29.53059+29.53059)%29.53059/29.53059,k=Math.cos(age*2*Math.PI),rx=Math.abs(k)*r,wax=age<.5;const lit='M0 '+-r+'A'+r+' '+r+' 0 0 '+(wax?1:0)+' 0 '+r+'A'+rx.toFixed(1)+' '+r+' 0 0 '+((k>0)===wax?0:1)+' 0 '+-r;return '<svg class="moon" viewBox="-11 -11 22 22" width="22" height="22" role="img" aria-label="달 모양"><circle r="'+r+'"/><path d="'+lit+'"/></svg>';}
const mark=(ok,miss)=>'<i class="mk'+(ok?' ok':miss?' no':'')+'">'+(ok?svg(I.tick,15,3):miss?svg(I.no,11,2.4):'')+'</i>';
const check=x=>x.id?'<label class="ck'+(x.miss?' miss':'')+'"><input type="checkbox" data-task="'+E(x.id)+'"'+(x.done?' checked':'')+' aria-label="'+E(x.title)+' 다 했어요"><i>'+svg(I.tick,20,2.6)+(x.miss?'<u>'+svg(I.no,13,2.2)+'</u>':'')+'</i></label>':x.ok?'<span class="ck on"><i>'+svg(I.tick,20,2.6)+'</i></span>':'';
const hit=x=>x.eid?b('quick-edit','','hit','data-id="'+E(x.eid)+'" aria-label="'+E(x.title)+' 고치기"'+(!x.done&&Number.isFinite(x.a)?' data-ring="'+x.a+'" data-name="'+E(x.raw)+'"':'')):'';
/* 알람이 맞춰진 줄에 작은 종을 붙인다. 맡기는 일은 저장 뒤에 끝나므로 그때 다시 본다 (v20261228-U) */
const bells=()=>{const d=$('[data-date-select]',host||document)?.value;for(const e of $$('#pg .hit[data-ring]')){const t=d&&at(d).setHours(0,+e.dataset.ring,0,0);e.classList.toggle('bell',!!t&&!!window.NoahDiary?.alarmHas?.(t,e.dataset.name));}};
document.addEventListener('noah-alarm',bells);
const go=x=>b('planner-timer',svg(I.play,17,2)+'시작','go','data-id="'+E(x.id)+'" aria-label="'+E(x.title)+' 타이머 열기"');
/* 공부 인증 카드: 그림은 원래 앱이 기록과 사진으로 그려 준다. 여기서는 끼울 자리만 만든다 (v20261228-M) */
const look=(run,v)=>{let k=v.cards?.[run];if(!k)try{k=localStorage.getItem('noah-note-card');}catch(_){}return k||'matte';};
const cards=d=>{const v=day(d),m=new Map();for(const s of shots(d))if(!m.has(s.run))m.set(s.run,{run:s.run,d,title:s.title,kind:look(s.run,v),m:Math.round(+data.arkFocus[s.run].minutes||0)});return [...m.values()];};
const art=(c,z)=>'<img alt="" data-card="'+E(c.run)+'" data-kind="'+E(c.kind)+'" data-size="'+z+'">';
const proof=l=>'<div class="dp-shots'+(l.length>1?' many':'')+'">'+l.map(c=>b('card','<span class="mount">'+art(c,1.4)+'</span>','','data-id="'+E(c.run)+'" aria-label="'+E(c.title)+' 인증 카드 열기"')).join('')+'</div>';
const album=d=>{const l=monthDays(d).filter(k=>k.slice(0,7)===d.slice(0,7)).flatMap(cards);return l.length?'<section class="album"><p><span class="pr">이달의 공부 인증</span><em>'+l.length+'장</em></p><div>'+l.map(c=>b('card',art(c,.7)+'<span><b>'+D(c.d)+'일</b><u>'+span(c.m)+'</u></span>','','data-id="'+E(c.run)+'" aria-label="'+D(c.d)+'일 '+E(c.title)+' 인증 카드 열기"')).join('')+'</div></section>':'';};
const memo=(v,label,hint)=>'<label class="memo"><span class="pr">'+label+'</span><textarea data-field="memo" maxlength="2000" rows="2" placeholder="'+hint+'">'+E(v.memo||'')+'</textarea></label>';
const camera=d=>d<=todayStr()?b('legacy-edit',svg(I.cam,22)+'<span>사진 붙이기</span>','cam'):'';
const head2=(a,z)=>'<div class="arrows">'+b('prev',svg(I.l),'','aria-label="앞 장"')+b('next',svg(I.r),'','aria-label="다음 장"')+'</div>';
const dots='<button type="button" class="more" data-more aria-label="일지 더 보기">'+svg(I.dots,22)+'</button>';
const pick=(d,html,cls)=>'<label class="pickday '+cls+'">'+html+'<input type="date" aria-label="날짜 이동" data-date-select value="'+d+'"></label>';
const ask=()=>{const o=$('#study-diary .sd-paper .dw-ask');if(!o)return'';const g=$('[data-sd=review]',o);return '<div class="ask"><b>'+E($('strong',o)?.textContent)+'</b><p>'+E($('p',o)?.textContent)+'</p>'+b('review','한 주 돌아보기','go','data-date="'+E(g?.dataset.date)+'"')+'</div>';};
const vow=d=>{const v=rec('week:'+mon(d)).vow;return v?'<p class="vow"><span class="pr">다짐</span><mark>'+E(v)+'</mark>'+b('vow-edit','','hit','aria-label="다짐 고치기"')+'</p>':'';};
const mini=(d,on)=>{const f=d.slice(0,8)+'01',n=new Date(+d.slice(0,4),M(d),0).getDate();return '<div class="mini"><b class="pr">'+M(d)+'</b><div>'+CIRC.map(x=>'<i>'+x+'</i>').join('')+'<i></i>'.repeat(dow(f))+Array.from({length:n},(_,i)=>{const x=shift(f,i);return b('date',i+1,(x===d?'on ':'')+(minutes(x)?'st ':'')+(dow(x)===6?'su':''),'data-date="'+x+'" aria-label="'+(i+1)+'일"');}).join('')+'</div></div>';};
const none=(d,t)=>'<div class="none"><p>'+t+'</p>'+(d>=todayStr()?b('wizard','계획 짜기','go'):'')+'</div>';
const addLine=d=>b('quick','<i>+</i> 할 일 적기','addl','data-date="'+d+'"');
const nowLine=d=>d===todayStr();
/* ── 1 모눈: 하루 한 쪽. 세로로 인쇄된 시각 위에 형광펜이 제 시각에 놓인다 ── */
const U=16;
const grid={
 day(d){const v=day(d),l=items(d),t=l.filter(x=>Number.isFinite(x.a)),free=l.filter(x=>!Number.isFinite(x.a)),nx=next(d),m=minutes(d),H=U*2.5;
  let from=Math.min(8,...t.map(x=>x.a/60|0)),to=Math.max(from+13,...t.map(x=>Math.ceil(x.b/60)));to=Math.min(24,to);if(to-from>15){/* 이른 루틴 하나 때문에 빈 줄이 길어지지 않게 */const f=t.filter(x=>!x.rt);if(f.length)from=Math.max(from,Math.min(...f.map(x=>x.a/60|0))-1);}
  /* 20분짜리가 이어지면 글씨가 겹치므로, 겹치는 만큼만 아래로 내려 적는다 (v20261228-V) */
  let low=-99;const y=n=>(n/60-from)*H,vis=t.filter(x=>x.b/60>from).sort((p,q)=>p.a-q.a),n=new Date(),nm=n.getHours()*60+n.getMinutes();
  /* 형광펜은 시각 줄에서 종이 끝까지 가로로 이어 긋고, 공부한 만큼 그 안을 진하게 채운다. 루틴 이름은 할 일과 겹치지 않는 첫 자리에 적는다 (v20261230-A) */
  const busy=vis.filter(x=>!x.rt).map(x=>({a:x.a,b:Math.max(x.b,x.a+42)})),slot=x=>{const s=Math.max(x.a,from*60),n=Math.min(42,x.b-s),c=[s,...busy.map(y=>y.b)].sort((p,q)=>p-q).find(c=>c>=s&&c+n<=x.b&&!busy.some(y=>y.a<c+n&&y.b>c));if(c===undefined)return null;busy.push({a:c,b:c+42});return (c-s)/60*H;};
  return '<header>'+pick(d,'<strong class="num'+(dow(d)===6?' su':'')+'">'+D(d)+'</strong>','')+'<div class="hd"><b>'+W[dow(d)]+'요일</b><span>'+d.slice(0,4)+'년 '+M(d)+'월</span>'+(m?'<span class="sumw dp-total"><b>'+span(m)+'</b></span>':'')+'</div><div class="hr">'+dots+'<span>'+moon(d)+(left(d)||yday(d)+'일째')+'</span>'+head2()+'</div></header>'+ask()+vow(d)+
  (free.length?'<div class="free">'+free.map(x=>'<div class="fr" style="--pen:'+x.pen+'">'+check(x)+'<em>'+E(x.title)+'</em>'+((nx&&nx.id===x.id)?go(x):'')+hit(x)+'</div>').join('')+'</div>':'')+
  '<section class="axis" style="height:'+(to-from)*H+'px">'+Array.from({length:to-from+1},(_,i)=>'<span class="h'+((from+i)===12?' noon':'')+'" style="top:'+i*H+'px">'+(from+i)+'</span>').join('')+
  vis.map(x=>{const top=Math.max(x.a,from*60),h=Math.max(24,(x.b-top)/60*H-2),at=x.rt?y(top):Math.max(y(top),low),full=x.own?x.real:Math.max(x.b-x.a,x.real),w=k=>k/full*100,nm=x.rt?slot(x):0;if(!x.rt)low=at+Math.min(h,28)+2;return '<div class="bk'+(x.rt?' rt':'')+(x.done?' done':'')+(!x.rt&&vis.some(y=>y.rt&&y.a<x.b&&y.b>x.a)?' over':'')+'" style="--pen:'+x.pen+';top:'+at+'px;height:'+h+'px"><div class="ln">'+(x.own?'':'<i class="plan"></i>')+((o=>x.runs.map(r=>{const z='<i class="real" data-run="'+E(r.id)+'" style="left:'+w(o)+'%;width:'+w(r.b-r.a)+'%"></i>';o+=r.b-r.a;return z;}).join(''))(0))+(nm===null?'':'<em'+(x.rt?' style="top:'+nm+'px"':'')+'>'+E(x.title)+'</em>')+hit(x)+'</div>'+((nx&&nx.id===x.id)?go(x):x.rt?'':'<span class="mins">'+span(x.real||x.b-x.a)+'</span>')+check(x)+'</div>';}).join('')+
  (nowLine(d)&&nm/60>from&&nm/60<to?'<i class="now" style="top:'+y(nm)+'px"></i>':'')+(l.length?'':none(d,d<todayStr()?'':'아직 비어 있는 하루예요'))+'</section>'+(d>=todayStr()?addLine(d):'')+
  '<footer><div class="nt">'+memo(v,'오늘 한 줄','')+'</div><div class="ph">'+(cards(d).length?proof(cards(d)):camera(d))+'</div></footer>'+mini(d);},
 week(d){const f=mon(d),v=rec('week:'+f),ds=CIRC.map((_,i)=>shift(f,i)),tot=ds.reduce((n,x)=>n+minutes(x),0),all=ds.map(items),long=l=>l.filter(x=>!x.rt).reduce((n,x)=>n+Math.max(x.b-x.a||30,x.real),0),max=Math.max(190,...all.map(long));
  return '<header class="wk">'+pick(d,'<strong class="num sm">'+D(f)+'<i>–</i>'+D(ds[6])+'</strong>','')+'<div class="hd"><b>'+weekName(d)+'</b><span>'+weekNo(d)+'번째 주</span></div><div class="hr">'+dots+head2()+'</div></header>'+ask()+vow(d)+
  goals(v,ds)+'<section class="rows">'+ds.map((x,i)=>{const l=all[i].filter(y=>!y.rt),m=minutes(x),L=long(all[i]),me=String(day(x).memo||''),ev=linked(x);return b('date','<span class="dt'+(i===6?' su':'')+'"><b>'+D(x)+'</b>'+CIRC[i]+'</span><span class="bd">'+(ev.length?'<em class="ev">'+E(ev[0].title)+'</em>':'')+(l.length?'<span class="bar" style="width:'+Math.min(100,L/max*100)+'%">'+l.map(y=>{const w=Math.max(y.b-y.a||30,y.real);return '<i style="--pen:'+y.pen+';flex:'+w+'"><u style="width:'+Math.min(100,y.real/w*100)+'%"></u><s>'+(w/max>.24?mark(y.ok,y.miss)+E(y.title.split(' ')[0]):'')+'</s></i>';}).join('')+'</span>':'')+(me?'<em class="me">'+E(me)+'</em>':'')+'</span><span class="tt">'+(m?hm(m):'')+'</span>',x===todayStr()?'row now':'row','data-date="'+x+'" aria-label="'+M(x)+'월 '+D(x)+'일 '+CIRC[i]+'요일'+(m?', 공부 '+span(m):'')+'"');}).join('')+'</section>'+
  '<section class="sum"><span class="pr">이번 주 공부</span><strong>'+(tot?span(tot):'')+'</strong></section>'+memo(v,'한 주를 마치며','');},
 month(d){return monthHead(d,'<strong class="num">'+M(d)+'</strong><div class="hd"><b>'+['January','February','March','April','May','June','July','August','September','October','November','December'][M(d)-1]+'</b><span>'+d.slice(0,4)+'년 '+M(d)+'월</span></div>')+cal(d)+coming(d)+album(d);}
};
const goals=(v,ds)=>'<section class="goals" data-goals role="button" tabindex="0" aria-label="이번 주 목표 고치기"><span class="pr">꼭 해낼 일</span>'+(A(v.tasks).map(t=>{const days=ds.map(x=>A(day(x).tasks).filter(y=>y.title===t.title)).filter(x=>x.length),ok=days.filter(x=>x.every(y=>y.done)).length;return '<p style="--pen:'+pen(t.title)+'"><label class="ck"><input type="checkbox" data-task="'+E(t.id)+'"'+(t.done?' checked':'')+' aria-label="'+E(t.title)+' 다 했어요"><i>'+svg(I.tick,20,2.6)+'</i></label><em>'+E(nice(t.title))+'</em><small>'+(days.length&&!t.done?days.length+'일 중 '+ok+'일':'')+'</small></p>';}).join('')||'<p class="hint">눌러서 적기</p>')+'</section>';
const monthHead=(d,h)=>'<header class="mo">'+pick(d,h,'wide')+'<div class="hr">'+dots+head2()+'</div></header>';
function monthDays(d){const f=d.slice(0,8)+'01',n=new Date(+d.slice(0,4),M(d),0).getDate(),o=dow(f),c=Math.ceil((o+n)/7)*7;return Array.from({length:c},(_,i)=>shift(f,i-o));}
function cal(d,extra){const t=todayStr(),ds=monthDays(d),x=dday();return '<section class="cal'+(extra?' wt':'')+'"><div class="wh">'+CIRC.map((c,i)=>'<b'+(i===6?' class="su"':'')+'>'+c+'</b>').join('')+(extra?'<b>합계</b>':'')+'</div>'+Array.from({length:ds.length/7},(_,w)=>{const r=ds.slice(w*7,w*7+7);return '<div class="wr">'+r.map((k,i)=>{const out=k.slice(0,7)!==d.slice(0,7);if(out)return '<span class="c out">'+D(k)+'</span>';const m=minutes(k),s=cards(k),ev=linked(k),ex=x?.day===k,run=m&&i<6&&minutes(shift(k,1))&&r[i+1].slice(0,7)===d.slice(0,7);
  return b('date','<b class="n">'+D(k)+'</b>'+(s.length?'<span class="fan n'+Math.min(3,s.length)+'">'+s.slice(-3).map(c=>art(c,.7)).join('')+(s.length>3?'<i>+'+(s.length-3)+'</i>':'')+'</span>':'')+(ex?'<em class="ev ex">시험</em>':ev.length?'<em class="ev">'+E(ev[0].title)+'</em>':'')+(m?'<span class="t'+(run?' run':'')+'" style="--p:'+Math.min(1,m/180).toFixed(2)+'"><span class="sum" data-m="'+m+'">'+hm(m)+'</span></span>':''),'c'+(k===t?' today':'')+(i===6?' su':'')+(s.length?' has sd-cell proof':'')+(m?' st':''),'data-date="'+k+'" aria-label="'+M(k)+'월 '+D(k)+'일'+(m?', 공부 '+span(m):'')+(ev.length?', '+E(ev[0].title):'')+'"');}).join('')+(extra?'<span class="c wsum">'+(q=>q?hm(q):'')(r.reduce((n,k)=>n+(k.slice(0,7)===d.slice(0,7)?minutes(k):0),0))+'</span>':'')+'</div>';}).join('')+'</section>';}
function coming(d){const v=rec('month:'+d.slice(0,8)+'01'),ds=monthDays(d).filter(k=>k.slice(0,7)===d.slice(0,7)),tot=ds.reduce((n,k)=>n+minutes(k),0),on=ds.filter(k=>minutes(k)).length,x=dday(),ev=[...A(v.events).filter(e=>e.day).map(e=>[e.day,e.title]),...(x?[[x.day,x.name,1]]:[])].filter(e=>e[0]>=todayStr()||e[0].slice(0,7)===d.slice(0,7)).sort();
 return '<section class="sum"><span class="pr">이달의 공부</span><strong>'+(tot?span(tot):'')+'</strong><small>'+(on?on+'일 공부했어요':'')+'</small></section><div class="two"><section class="lst" data-mon="sd-events" role="button" tabindex="0" aria-label="이달의 일정 고치기"><span class="pr">다가오는 날</span>'+(ev.map(e=>'<p><b>'+M(e[0])+'.'+D(e[0])+'</b><em>'+E(e[1])+'</em></p>').join('')||'<p class="tip">눌러서 적기</p>')+'</section><section class="lst" data-mon="sd-goals" role="button" tabindex="0" aria-label="이달의 목표 고치기"><span class="pr">이달의 목표</span>'+(A(v.tasks).map(t=>'<p style="--pen:'+pen(t.title)+'">'+mark(t.done)+'<em>'+E(nice(t.title))+'</em></p>').join('')||'<p class="tip">눌러서 적기</p>')+'</section></div>'+memo(v,'이달의 메모','');}
/* ── 2 플래너: 한 줄이 한 시간, 한 칸이 10분. 공부한 만큼 가로로 칠한다 ── */
const ten={
 day(d){const v=day(d),l=items(d),todo=l.filter(x=>!x.rt),nx=next(d),m=minutes(d),t=l.filter(x=>Number.isFinite(x.a)),from=Math.min(7,...t.map(x=>x.a/60|0)),to=Math.max(24,from+17),R=to-from,goal=+v.minutes||0;
  const seg=(a,z,f)=>{let o='';for(let h=a/60|0;h*60<z;h++){const p=Math.max(a,h*60),q=Math.min(z,h*60+60);if(q>p&&h>=from&&h<to)o+=f(h-from,(p-h*60)/60*100,(q-p)/60*100,p===a);}return o;};
  const n=Math.max(10,todo.length+2);
  return '<header class="tb"><div class="r1">'+pick(d,'<span class="pr">날짜</span><strong>'+M(d)+'월 '+D(d)+'일 <i>'+W[dow(d)]+'</i></strong>','cell')+'<div class="cell dd"><span class="pr">'+(dday()?E(dday().name):'디데이')+'</span><strong>'+left(d)+'</strong></div><div class="cell nav">'+dots+head2()+'</div></div><div class="r2"><div class="cell"><span class="pr">공부한 시간</span><strong class="dp-total"><b>'+(m?span(m):'0분')+'</b></strong></div><div class="cell"><span class="pr">목표</span><strong>'+(goal?span(goal):'')+'</strong></div></div></header>'+ask()+
  '<div class="com"><span class="pr">다짐</span><em>'+E(rec('week:'+mon(d)).vow||'')+'</em>'+b('vow-edit','','hit','aria-label="다짐 고치기"')+'</div>'+
  '<div class="cols"><section class="todo"><div class="cap pr">할 일</div>'+todo.map(x=>'<div class="td'+((nx&&nx.id===x.id)?' nx':'')+'" style="--pen:'+x.pen+'"><i class="chip"></i><em>'+E(x.title)+'</em>'+hit(x)+check(x)+((nx&&nx.id===x.id)?go(x):'')+'</div>').join('')+(d>=todayStr()?addLine(d):'')+Array.from({length:Math.max(0,n-todo.length-(nx?1:0)-1)},()=>'<div class="td e"></div>').join('')+'</section>'+
  '<section class="tm" style="--r:'+R+'"><div class="cap pr"><span></span>'+[10,20,30,40,50,60].map(x=>'<i>'+x+'</i>').join('')+'</div><div class="tg">'+Array.from({length:R},(_,i)=>'<span class="h" style="--y:'+i+'">'+(from+i)+'</span>').join('')+'<div class="ink">'+
   t.map(x=>'<div class="sg" style="--pen:'+x.pen+'">'+(x.own?'':seg(x.a,x.b,(y,a,w)=>'<i class="plan'+(x.rt?' rt':'')+'" style="--y:'+y+';left:'+a+'%;width:'+w+'%"></i>'))+x.runs.map(r=>seg(r.a,r.b,(y,a,w)=>'<i class="real" data-run="'+E(r.id)+'" style="--y:'+y+';left:'+a+'%;width:'+w+'%"></i>')).join('')+((x.b-x.a)>=30&&!x.mute?'<em style="--y:'+((x.a/60|0)-from)+';left:'+(x.a%60>30?0:x.a%60/60*100)+'%;'+(x.a%60>30?'--y:'+((x.a/60|0)-from+1):'')+'">'+E(x.title)+'</em>':'')+'</div>').join('')+'</div></div></section></div>'+
  '<footer>'+memo(v,'오늘 한 줄','')+'<div class="ph"><span class="pr">인증 카드</span>'+(cards(d).length?proof(cards(d)):camera(d))+'</div></footer>';},
 week(d){const f=mon(d),v=rec('week:'+f),ds=CIRC.map((_,i)=>shift(f,i)),all=ds.map(items),t=all.flat().filter(x=>Number.isFinite(x.a)&&!x.rt),from=Math.min(17,...t.map(x=>x.a/60|0)),to=Math.max(from+7,...t.map(x=>Math.ceil(Math.max(x.b,...x.runs.map(r=>r.b))/60))),R=to-from,tot=ds.reduce((n,x)=>n+minutes(x),0),aim=ds.reduce((n,x)=>n+(+day(x).minutes||0),0);
  return '<header class="tb"><div class="r1">'+pick(d,'<span class="pr">주간</span><strong>'+weekName(d)+'</strong>','cell')+'<div class="cell nav">'+dots+head2()+'</div></div><div class="r2"><div class="cell"><span class="pr">공부한 시간</span><strong>'+(tot?span(tot):'0분')+'</strong></div><div class="cell"><span class="pr">목표</span><strong>'+(aim?span(aim):'')+'</strong></div></div></header>'+ask()+'<div class="com"><span class="pr">다짐</span><em>'+E(v.vow||'')+'</em></div>'+goals(v,ds)+
  '<section class="hw"><div class="hs"><span></span><div>'+Array.from({length:R+1},(_,i)=>i%(R>9?2:1)?'':'<span style="left:'+i/R*100+'%">'+(from+i)+'</span>').join('')+'</div><span></span></div>'+ds.map((x,i)=>{const l=all[i].filter(y=>!y.rt),X=z=>Math.max(0,(z/60-from)/R*100).toFixed(2),me=String(day(x).memo||''),ev=linked(x);return b('date','<span class="dh'+(i===6?' su':'')+'">'+CIRC[i]+'<b>'+D(x)+'</b></span><span class="tr" style="--n:'+R+'">'+l.filter(y=>Number.isFinite(y.a)).map(y=>(y.own?'':'<i class="plan" style="--pen:'+y.pen+';left:'+X(y.a)+'%;width:'+((y.b-y.a)/60/R*100).toFixed(2)+'%"></i>')+y.runs.map(r=>'<i class="real" style="--pen:'+y.pen+';left:'+X(r.a)+'%;width:'+((r.b-r.a)/60/R*100).toFixed(2)+'%"></i>').join('')).join('')+'<s>'+(ev.length?'<em class="ev">'+E(ev[0].title)+'</em> ':'')+l.map(y=>'<em>'+mark(y.ok,y.miss)+E(y.title.split(' ')[0])+'</em>').join('')+'</s></span><span class="ds">'+(minutes(x)?hm(minutes(x)):'')+'</span>',x===todayStr()?'vd now':'vd','data-date="'+x+'" aria-label="'+M(x)+'월 '+D(x)+'일 '+CIRC[i]+'요일, 공부 '+span(minutes(x))+'"');}).join('')+'</section>'+memo(v,'한 주를 마치며','');},
 month(d){return '<header class="tb"><div class="r1">'+pick(d,'<span class="pr">월간</span><strong>'+d.slice(0,4)+'년 '+M(d)+'월</strong>','cell')+'<div class="cell dd"><span class="pr">'+(dday()?E(dday().name):'디데이')+'</span><strong>'+left(todayStr())+'</strong></div><div class="cell nav">'+dots+head2()+'</div></div></header>'+cal(d,1)+coming(d)+album(d);}
};
/* ── 3 바인더: 여섯 고리에 끼운 색지. 쪽지와 사진을 붙인다 ── */
const strip=d=>{const f=mon(d);return '<div class="strip">'+CIRC.map((c,i)=>{const x=shift(f,i);return b('date',c+'<b>'+D(x)+'</b>',(x===d?'on ':'')+(minutes(x)?'st ':'')+(i===6?'su':''),'data-date="'+x+'" aria-label="'+M(x)+'월 '+D(x)+'일"');}).join('')+'</div>';};
const ring={
 day(d){const t0=todayStr(),v=day(d),l=items(d),nx=next(d),m=minutes(d),s=cards(d);
  return '<header>'+pick(d,'<strong>'+M(d)+'월 '+D(d)+'일</strong><span>'+W[dow(d)]+'요일</span>','')+'<div class="hr">'+head2()+dots+'</div></header>'+strip(d)+ask()+
  (d<t0&&!s.length&&!nx&&!rec('week:'+mon(d)).vow?'<div class="gap"></div>':'<div class="desk'+(s.length?'':' solo')+'"><div class="sticky">'+(nx?'<span class="pr">'+(nx.a<=new Date().getHours()*60+new Date().getMinutes()?'지금 할 것':'다음 할 것')+'</span><strong>'+E(nx.title)+'</strong><small>'+(Number.isFinite(nx.a)?clock(nx.a)+' – '+clock(nx.b):'')+'</small>'+go(nx):l.some(x=>x.id)&&l.filter(x=>x.id).every(x=>x.done)?'<span class="pr">오늘 할 일</span><strong>다 했어요</strong>':rec('week:'+mon(d)).vow?'<span class="pr">다짐</span><strong>'+E(rec('week:'+mon(d)).vow)+'</strong>':d<t0?'<span class="pr">공부한 시간</span><strong>'+(m?span(m):'')+'</strong>':'<span class="pr">'+(d===t0?'오늘':'이날')+'</span><strong>무엇부터 할까요?</strong>')+'</div>'+(s.length?'<div class="ph">'+(s.length?proof(s):'')+'</div>':'')+'</div>')+
  '<section class="list"><div class="cap"><span class="pr">할 일</span><span class="dp-total"><b>'+span(m)+'</b>'+(+v.minutes?' / '+span(+v.minutes):'')+'</span></div>'+(l.map(x=>{const full=Math.max(x.own?0:x.b-x.a||0,x.real)||1,w=k=>k/full*100;return '<div class="li'+(x.rt?' rt':'')+'" style="--pen:'+x.pen+'">'+(check(x)||'<span class="ck"></span>')+'<time>'+(Number.isFinite(x.a)?clock(x.a):'')+'</time><div class="ln">'+(x.own?'':'<i class="plan"></i>')+((o=>x.runs.map(r=>{const z='<i class="real" data-run="'+E(r.id)+'" style="left:'+w(o)+'%;width:'+w(r.b-r.a)+'%"></i>';o+=r.b-r.a;return z;}).join(''))(0))+'<em>'+E(x.title)+'</em>'+hit(x)+'</div><span class="mins">'+(x.real?span(x.real):x.b-x.a?span(x.b-x.a):'')+'</span></div>';}).join('')||none(d,d<todayStr()?'':'아직 비어 있는 하루예요'))+(d>=todayStr()?addLine(d):'')+'</section>'+
  '<footer>'+memo(v,'오늘 한 줄','')+(s.length?'':camera(d))+'</footer>';},
 week(d){const f=mon(d),v=rec('week:'+f),ds=CIRC.map((_,i)=>shift(f,i)),tot=ds.reduce((n,x)=>n+minutes(x),0);
  return '<header>'+pick(d,'<strong>'+weekName(d)+'</strong><span>'+M(f)+'.'+D(f)+' – '+M(ds[6])+'.'+D(ds[6])+'</span>','')+'<div class="hr">'+head2()+dots+'</div></header>'+ask()+(v.vow?'<div class="sticky slim"><span class="pr">이번 주 다짐</span><strong>'+E(v.vow)+'</strong>'+b('vow-edit','','hit','aria-label="다짐 고치기"')+'</div>':'')+
  goals(v,ds)+'<section class="box">'+ds.map((x,i)=>{const l=items(x).filter(y=>!y.rt),m=minutes(x),s=cards(x),ev=linked(x);return b('date','<span class="bh'+(i===6?' su':'')+'"><b>'+D(x)+'</b>'+CIRC[i]+'<u>'+(m?hm(m):'')+'</u></span>'+(ev.length?'<em class="ev">'+E(ev[0].title)+'</em>':'')+l.slice(0,3).map(y=>'<span class="tl" style="--pen:'+y.pen+'">'+mark(y.ok,y.miss)+'<em class="tk"><i style="width:'+Math.min(100,y.b-y.a?y.real/(y.b-y.a)*100:y.done*100)+'%"></i>'+E(y.title)+'</em></span>').join('')+(s.length&&l.length<3?art(s.at(-1),.7):''),x===todayStr()?'bx now':'bx','data-date="'+x+'" aria-label="'+M(x)+'월 '+D(x)+'일 '+CIRC[i]+'요일'+(m?', 공부 '+span(m):'')+'"');}).join('')+'<div class="bx tot"><span class="pr">이번 주 공부</span><strong>'+(tot?span(tot):'')+'</strong></div></section>'+memo(v,'한 주를 마치며','');},
 month(d){return monthHead(d,'<strong>'+M(d)+'월</strong><span>'+d.slice(0,4)+'년</span>')+cal(d)+coming(d)+album(d);}
};
const DRAW={grid,ten,ring};
/* 그리기 */
/* 'off' 는 화면 검사가 속지 밑의 원래 일지를 직접 볼 때만 쓴다. 고르는 화면에는 없다. 빠진 속지('base')를 쓰던 기기는 다시 고르게 된다 */
const known=k=>k==='off'||KINDS.some(x=>x[0]===k);
let kind=(()=>{try{const k=localStorage.getItem('nn-paper');return known(k)?k:'grid';}catch(_){return'grid';}})(),shown='',was=null,host=null,mon1='';
/* 고른 속지가 있으면 일지는 늘 기본 배치(A)로 그려진다. 속지가 그 단추를 대신 누르기 때문이다 */
window.NoahPaper={get on(){return kind!=='off';}};
const bind=()=>kind==='ten'?'<div class="wire" aria-hidden="true"></div>':kind==='ring'?'<div class="rings" aria-hidden="true">'+'<i></i>'.repeat(3)+'<b></b>'+'<i></i>'.repeat(3)+'</div>':'<div class="gut" aria-hidden="true"></div>';
function paint(){
 if(!host||!host.isConnected)return;const drawn=new Map($$('#pg img[data-card][src]',host).map(i=>[i.dataset.card+i.dataset.kind,i.src]));$('#pg',host)?.remove();$('.pg-old',host)?.remove();$('#pg-tray',host)?.remove();
 const o=$('.sd-paper',host),mode=['day','week','month'].find(m=>o?.classList.contains(m));if(!mode||!data||kind==='off'){delete host.dataset.pg;delete document.documentElement.dataset.pg;if(mode)first();return;}
 fonts();
 host.dataset.pg=kind;document.documentElement.dataset.pg=kind;
 const mates=!!mateOn&&!!window.NoahFriends,d=$('[data-date-select]',host)?.value||todayStr(),t=todayStr(),key=mates?kind+',mates':[kind,mode,mode==='day'?d:mode==='week'?mon(d):d.slice(0,7)].join();
 for(const e of $$('[data-run]',o))e.removeAttribute('data-run');for(const e of $$('.dp-grid,.dp-total',o))e.classList.remove('dp-grid','dp-total');for(const e of $$('textarea[data-field=memo]',o))e.removeAttribute('data-field');
 let html;try{html=mates?NoahFriends.page():DRAW[kind][mode](d);}catch(e){console.error('paper',e);delete host.dataset.pg;return;}
 const here=mode==='day'?d===t:mode==='week'?mon(d)===mon(t):d.slice(0,7)===t.slice(0,7);
 const p=document.createElement('div');p.id='pg';p.className=kind+' '+(mates?'mates':mode)+(key!==shown?' fresh':'');
 p.innerHTML='<nav class="ix" aria-label="속지">'+[['month','월'],['week','주'],['day','일']].map(([m,n])=>b('mode',n,m===mode&&!mates?'on':'','data-id="'+m+'" aria-label="'+n+'간" aria-pressed="'+(m===mode&&!mates)+'"')).join('')+(window.NoahFriends?'<button type="button" data-mates class="'+(mates?'on':NoahFriends.fresh()?'new':'')+'" aria-label="친구와 같이" aria-pressed="'+mates+'">같<br>이</button>':'')+(here||mates?'':b('today','오늘','ribbon','aria-label="오늘로 돌아가기"'))+'</nav><article class="sheet'+(mates?'':' dp-grid')+'">'+bind()+'<div class="in">'+html+'</div></article>';
 host.prepend(p);
 if(mates){NoahFriends.shown();first();if(was&&key!==shown&&performance.now()-was.t<900)turn(p,was);was=null;shown=key;return;}
 const inn=$('.in',p),head=$('header',inn);
 if(mode==='day'){
  const lk=linked(d);if(lk.length)($('.strip',inn)||head).insertAdjacentHTML('afterend','<p class="lk">'+lk.map(x=>b('quick-edit',E(x.title),'','data-id="'+E(x.id)+'" aria-label="'+E(x.title)+' 고치기"')).join('')+'</p>');
  /* 빈 날의 '짜 드릴까요'와 '지난번처럼 채우기', 예전에 남긴 글과 손글씨 */
  const q=$(':scope>.dp-ask',o);if(q){const c=document.createElement('div'),t=$('strong',q),g=[...q.children].find(x=>!x.matches('strong,p,div:last-child')),n=$$('button[data-sd]',q);c.className='ask plan';
   c.innerHTML='<b>'+E(t.innerHTML.replace(/<br>/g,' ').replace(/<[^>]*>/g,''))+'</b><p>'+E($(':scope>p',q)?.textContent)+'</p>';if(g){const w=document.createElement('div');w.className='pre';w.append(g.cloneNode(true));c.append(w);}
   c.insertAdjacentHTML('beforeend','<div class="ac">'+n.map((x,i)=>b(x.dataset.sd,E(x.textContent),i?'qt':'go')).join('')+'</div>');
   ($('.ask',inn)||$('.strip',inn)||head).after(c);$('.none',inn)?.remove();if(!$('.desk .ph',inn))$('.desk',inn)?.remove();}
  if(d===t&&window.NoahFriends)$('footer',inn)?.insertAdjacentHTML('beforebegin',NoahFriends.strip());
  const j=$('.sd-old-journal',o);if(j){$('.cam',inn)?.remove();$('footer',inn).before(j.cloneNode(true));}
 }
 if(mode==='week'){const k=$('.dw-look',o);if(k){const r=$('[data-sd=review]',k),t=$('p',k);const e=document.createElement('section');e.className='look';e.innerHTML=(t?'<p>'+$$('span',t).map(x=>'<mark>'+E(x.textContent)+'</mark>').join(' ')+'</p>':'')+(r?b('review',E(r.textContent),'go','data-date="'+E(r.dataset.date)+'"'):'');$('.memo',inn).before(e);}}
 if(mode==='month'&&mon1===key)for(const e of $$('.sd-goals,.sd-events',o))e.classList.add('s-open');
 watch();
 /* 스티커: 원래 일지가 그린 것을 그대로 옮긴다. 붙이는 동안에는 옮기기와 떼기 단추도 함께 온다 */
 const st=$$(':scope>.sd-stamps',o),into=inn,top=st[0]?.cloneNode(true),low=st[1]?.cloneNode(true);if(top)head.after(top);if(low)into.append(low);
 const cz=$('.sd-customizer',o);if(cz){const y=document.createElement('section');y.id='pg-tray';y.setAttribute('aria-label','스티커 붙이기');y.innerHTML='<p><b>스티커 붙이기</b>'+b('layout','다 붙였어요','ok')+'</p>';for(const q of ['.sd-swatches','.sd-sticker-palette']){const e=$(q,cz);if(e)y.append(e.cloneNode(true));}host.append(y);}
 for(const i of $$('img[data-card]',p)){const u=drawn.get(i.dataset.card+i.dataset.kind);if(u)i.src=u;}
 /* 카드가 끼워지면 앱이 그날 시간을 '1h 42m' 꼴로 세어 올린다. 칸이 좁아 속지에서는 1:42 로 적는다 */
 for(const x of $$('.sum[data-m]',p))new MutationObserver(()=>{const g=x.textContent.match(/^(?:(\d+)h)? ?(?:(\d+)m)?$/);if(g&&g[0])x.textContent=hm(60*(g[1]||0)+ +(g[2]||0));}).observe(x,{childList:true});
 /* 카드가 날아와 끼워지는 장면: 원래 일지가 비워 둔 자리를 속지에서도 비워 둔다 */
 const w0=$('.sd-cell.wait',o),w1=$('.mount.wait [data-card]',o);
 if(w0){const c=$('.sd-cell[data-date="'+w0.dataset.date+'"]',p),r=$('img.new',w0)?.dataset.card;if(c){c.classList.add('wait');for(const i of $$('img',c))if(i.dataset.card===r)i.classList.add('new');}}
 if(w1)for(const i of $$('.mount [data-card]',p))if(i.dataset.card===w1.dataset.card)i.closest('.mount').classList.add('wait');
 new MutationObserver((l,ob)=>{if(!p.isConnected)return ob.disconnect();for(const {target:x} of l)for(const i of $$('img[data-card]:not([src])',p))if(i.dataset.card===x.dataset.card)i.src=x.src;}).observe(o,{subtree:true,attributes:true,attributeFilter:['src']});
 /* 높이는 한꺼번에 재고 한꺼번에 적는다. 하나씩 하면 칸마다 화면을 다시 계산한다 (v20261229-G) */
 const ta=$$('textarea',p);for(const x of ta)x.style.height='auto';const th=ta.map(x=>x.scrollHeight);ta.forEach((x,i)=>{x.style.height=Math.max(th[i],1)+'px';});
 if(mode==='day')bells();
 first();
 if(was&&key!==shown&&performance.now()-was.t<900)turn(p,was);was=null;shown=key;
}
/* 저장이 안 되면 숨겨 둔 저장 줄을 꺼내 보인다 */
function watch(){const s=$('#sd-status',host),bar=s?.closest('.sd-savebar');if(!bar)return;const f=()=>bar.classList.toggle('pg-show',/못했|멈췄|확인/.test(s.textContent));f();new MutationObserver(f).observe(s,{childList:true,characterData:true,subtree:true});}
const fit=x=>{x.style.height='auto';x.style.height=Math.max(x.scrollHeight,1)+'px';};
/* 장 넘기기: 앞으로 가면 보던 장이 왼쪽으로 넘어가고, 뒤로 가면 앞 장이 다시 덮인다 */
function turn(p,w){window.NoahSfx?.play('page');if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const now=$('.sheet',p),old=w.el;if(!now||!old)return;
 old.classList.add('ghost');for(const e of $$('[id],[data-run],[data-card]',old)){e.removeAttribute('id');e.removeAttribute('data-run');e.removeAttribute('data-card');}old.inert=true;old.style.height=w.h+'px';
 const box=document.createElement('div');box.id='pg';box.className=w.cls.replace('fresh','')+' pg-old turning';box.setAttribute('aria-hidden','true');box.style.cssText='left:'+p.offsetLeft+'px;top:'+p.offsetTop+'px;width:'+p.offsetWidth+'px;height:'+p.offsetHeight+'px';box.append(old);p.after(box);p.classList.add('turning');if(w.back)p.style.zIndex=2;
 const up=w.back?now:old,shade=document.createElement('i');shade.className='shade';up.append(shade);const F=[{transform:'rotateY(0deg)'},{transform:'rotateY(-104deg)'}],o={duration:620,easing:'cubic-bezier(.45,.05,.3,1)',fill:'both'};
 if(w.back)now.style.zIndex=5;else old.style.zIndex=5;
 up.animate(w.back?F.reverse():F,o).finished.catch(()=>{}).then(()=>{box.remove();p.style.zIndex='';shade.remove();for(const a of now.getAnimations())a.cancel();now.style.zIndex='';p.classList.remove('turning');});
 shade.animate(w.back?[{opacity:.5},{opacity:0}]:[{opacity:0},{opacity:.5}],o);}
function hold(back){const s=$('#pg .sheet');if(s)was={el:s.cloneNode(true),h:s.offsetHeight,cls:$('#pg').className,back,t:performance.now()};}
/* 처음 일지를 펼쳤을 때 한 번 고르게 한다. 다른 창이나 안내가 떠 있으면 다음에 묻는다 */
const seen=()=>{try{return known(localStorage.getItem('nn-paper'));}catch(_){return 1;}};
function first(){if(seen())return;setTimeout(()=>{if(seen()||!host?.offsetWidth||$('dialog[open]')||$('#app-shell')?.inert||$('#dp-plan,#dp-timer,#dp-sheet'))return;shelf();if($('#pg-shelf'))try{localStorage.setItem('nn-paper',kind);}catch(_){}},500);}
/* 속지 고르기: 화면 전체에 세 속지를 옆으로 늘어놓고, 고르면 보던 장이 넘어가며 새 속지로 바뀐다. 처음 한 번은 저절로 열린다 (v20261228-M) */
function shelf(){
 if($('#pg-shelf')||!host?.isConnected)return;const d=document.createElement('dialog');d.id='pg-shelf';d.setAttribute('aria-labelledby','pg-shelf-t');
 d.innerHTML='<header><button type="button" data-x="back" aria-label="일지로 돌아가기">'+svg(I.l,24)+'</button></header><h2 id="pg-shelf-t" tabindex="-1" autofocus>어떤 속지로 쓸까요?</h2><p class="lead">바꿔 끼워도 적어 둔 것은 그대로 있어요.</p><div class="row">'+KINDS.map(([k,n,t])=>'<button type="button" data-k="'+k+'"><span class="im"><img src="noah-paper-'+k+'.webp" alt="'+n+' 속지의 하루"></span><b>'+n+'</b><span class="tx">'+t+'</span></button>').join('')+'</div><footer><button type="button" data-x="ok"></button></footer>';
 document.body.append(d);d.showModal();const row=$('.row',d),bs=$$('[data-k]',row),ok=$('[data-x=ok]',d);let on=kind;
 const mark=()=>{for(const x of bs)x.setAttribute('aria-pressed',String(x.dataset.k===on));const n=KINDS.find(k=>k[0]===on)[1];ok.textContent=on===kind?n+' 속지 그대로 쓰기':n+' 속지 끼우기';};
 const mid=x=>x.offsetLeft-(row.clientWidth-x.offsetWidth)/2,near=()=>bs.reduce((a,x)=>Math.abs(mid(x)-row.scrollLeft)<Math.abs(mid(a)-row.scrollLeft)?x:a);
 row.scrollLeft=mid(bs.find(x=>x.dataset.k===kind));mark();
 row.addEventListener('scroll',()=>{const k=near().dataset.k;if(k!==on){on=k;mark();}},{passive:true});
 d.addEventListener('close',()=>d.remove());
 d.addEventListener('click',e=>{const x=e.target.closest('button');if(!x)return;if(x.dataset.k){row.scrollTo({left:mid(x),behavior:'smooth'});return;}
  d.close();if(x.dataset.x!=='ok'||on===kind)return;const at=k=>KINDS.findIndex(x=>x[0]===k);scrollTo({top:0});hold(at(on)<at(kind));kind=on;try{localStorage.setItem('nn-paper',kind);}catch(_){}NoahDiary.render();});}
document.addEventListener('pg-shelf',shelf);
/* 친구와 같이 (v20261231-B): 네 번째 색인. 종이 한 장을 noah-friends.js 가 채운다. 월, 주, 일이나 날짜로 가는 버튼을 누르면 내 일지로 돌아온다 */
let mateOn=false;
document.addEventListener('pg-mates',()=>{if(!host?.isConnected)return;if(!mateOn){hold(false);mateOn=true;paint();scrollTo({top:0});}});
const RANK={month:0,week:1,day:2};
const keep=()=>{const s=$('.sd-savebar [data-sd=save]',host);if(s&&!s.disabled)s.click();};
function wire(h){if(h===host)return;host=h;const own=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
 /* 원래 일지가 다시 그려지는 바로 그 순간에 속지도 그린다. 타이머가 끝난 뒤 형광펜을 긋는 장면이 이 속지의 줄을 찾을 수 있게 */
 Object.defineProperty(h,'innerHTML',{configurable:true,get(){return own.get.call(this);},set(v){own.set.call(this,v);paint();}});
 h.addEventListener('click',e=>{const x=e.target.closest('[data-more],[data-goals],[data-mon],[data-mates],#pg [data-sd]');if(!x)return;
  if('mates' in x.dataset){e.stopPropagation();document.dispatchEvent(new Event('pg-mates'));return;}
  if(mateOn&&/^(mode|date|today)$/.test(x.dataset.sd)){hold(true);mateOn=false;if(x.dataset.sd==='mode'&&x.dataset.id===$('.sd-paper',h)?.className.match(/day|week|month/)?.[0]){e.stopPropagation();paint();scrollTo({top:0});}return;}
  if('more' in x.dataset){e.stopPropagation();$('.sd-paper',h)&&$('.sd-nav [data-s]',h)?.click();return;}
  if('mon' in x.dataset){mon1=mon1===shown?'':shown;for(const y of $$('.sd-paper>:is(.sd-goals,.sd-events)',h))y.classList.toggle('s-open',!!mon1);if(mon1)$('.sd-paper>.'+x.dataset.mon,h)?.scrollIntoView({block:'center',behavior:'smooth'});return;}
  if('goals' in x.dataset){if(e.target.closest('.ck'))return;$('.sd-paper [data-sd=week-write]',h)?.click();return;}
  const a=x.dataset.sd,mode=$('#pg')?.className.match(/day|week|month/)?.[0],cur=$('[data-date-select]',h)?.value;
  if(a==='prev'||a==='next')hold(a==='prev');else if(a==='mode'&&x.dataset.id!==mode)hold(RANK[x.dataset.id]<RANK[mode]);else if(a==='today')hold(cur>todayStr());
  else if(a==='date'&&(mode!=='day'||x.dataset.date!==cur)){hold(mode==='day'&&x.dataset.date<cur);
   /* 월간의 칸은 원래 창을 띄우지만, 다이어리에서는 그날 장이 펼쳐진다 */
   if(mode==='month'){/* 카드가 있는 날은 앱처럼 그날 기록(총 공부시간과 카드)이 열린다 */if(x.classList.contains('has')){was=null;return;}e.stopPropagation();const s=$('#pg [data-date-select]');const keep=was;was=null;s.value=x.dataset.date;s.dispatchEvent(new Event('change',{bubbles:true}));was=keep;if(was)was.t=performance.now();const m=$('.sd-nav [data-id=day]',h);m?.click();scrollTo({top:0});}
   else setTimeout(()=>scrollTo({top:0}),0);}
 },true);
 /* 속지에는 저장 단추가 없다. 고칠 때마다 바로 저장한다 */
 const soon=()=>{if(kind!=='off')setTimeout(keep,150);};h.addEventListener('submit',soon);h.addEventListener('change',e=>{if(e.target.matches('[data-task],[data-field]:not([data-field=memo])'))soon();});
 h.addEventListener('click',e=>{const x=e.target.closest('[data-sd]');if(x&&/^(sticker|color|mood|task-remove|event-remove|routine-)/.test(x.dataset.sd))soon();if(x?.dataset.sd==='layout'&&kind!=='off')scrollTo({top:0});});
 h.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('#pg [role=button]')){e.preventDefault();e.target.click();}});
 h.addEventListener('input',e=>{if(e.target.matches('#pg textarea'))fit(e.target);});
 h.addEventListener('focusout',e=>{if(e.target.matches('#pg textarea'))setTimeout(keep,150);});
 let sx=0,sy=0,on=false;h.addEventListener('touchstart',e=>{on=e.touches.length===1&&!!e.target.closest('#pg .sheet')&&!e.target.closest('textarea,input');sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});
 h.addEventListener('touchend',e=>{if(!on)return;const x=e.changedTouches[0].clientX-sx,y=e.changedTouches[0].clientY-sy;if(Math.abs(x)>64&&Math.abs(x)>Math.abs(y)*2.2)$('#pg [data-sd='+(x<0?'next':'prev')+']')?.click();},{passive:true});
 paint();}
new MutationObserver(()=>{const h=$('#study-diary');if(h)wire(h);}).observe(document.body,{childList:true,subtree:true});const h0=$('#study-diary');if(h0)wire(h0);
})();
