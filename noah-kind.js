/* 다이어리 (v20261225-AE)
   공책마다 고르는 다이어리 여섯 권. 색과 모양은 noah-kind.css 에 있고, 여기서는 표지와 화면마다 하나씩 있는 '주인공' 그림을 실제 공부 기록으로 그린다.
   고른 값은 noah-atelier.js 의 공책 디자인(이 기기에만 저장)에 kind 로 들어간다. 학습 기록은 읽기만 하고 고치지 않는다. */
(()=>{'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),root=document.documentElement;
// [열쇠, 이름, 한 줄 소개, 어울리는 글씨체]
const LIST=[['num','스물일곱','오늘의 숫자가 크게','pretend'],['weave','올','공부한 만큼 짜여요','dambaek'],['page','하루 한 장','날짜 하나로 시작','hahm'],['trip','여행길','할 일이 노선처럼','pretend'],['bloom','꽃밭','공부한 날마다 한 송이','pov'],['crayon','크레파스','손으로 칠한 그림','maru']];
const has=k=>LIST.some(x=>x[0]===k);
const R=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x6D2B79F5|0),((s^s>>>13)>>>0)/4294967296);
const f1=n=>n.toFixed(1);
/* 비치는 꽃: 꽃잎을 겹쳐 곱하고 가는 결을 넣는다 */
const PAL={rose:['#c9506b','#f3bcc6'],blush:['#d98a92','#f8dcdc'],butter:['#dba63a','#f7e3a6'],lilac:['#8b78b8','#d9cfeb'],white:['#cfc6b4','#fbf8f0'],coral:['#d9694a','#f6c3ac']};
let gid=0;
function bloom(x,y,r,c,o={}){const[a,b]=PAL[c],rn=R(o.s||x*7+y*3+r),n=o.n||8,id='g'+gid++,sq=o.sq||1,rot=o.rot||0;let g='';
 for(let i=0;i<n;i++){const t=i*360/n+rn()*9-4,L=r*(.93+rn()*.13),w=r*(n>7?.36:.47)*(.93+rn()*.14);
  let v='';for(let k=-2;k<=2;k++)v+=`M0 ${f1(-r*.16)}Q${f1(k*w*.3)} ${f1(-L*.55)} ${f1(k*w*.27)} ${f1(-L*(.9-Math.abs(k)*.045))}`;
  g+=`<g transform="rotate(${f1(t)})"><path d="M0 0C${f1(-w*.5)} ${f1(-L*.3)} ${f1(-w*1.12)} ${f1(-L*.72)} ${f1(-w*.62)} ${f1(-L*.95)}Q${f1(-w*.4)} ${f1(-L*1.02)} ${f1(-w*.2)} ${f1(-L*.965)}Q0 ${f1(-L*1.04)} ${f1(w*.22)} ${f1(-L*.965)}Q${f1(w*.42)} ${f1(-L*1.02)} ${f1(w*.62)} ${f1(-L*.94)}C${f1(w*1.12)} ${f1(-L*.72)} ${f1(w*.5)} ${f1(-L*.3)} 0 0Z" fill="url(#${id})" style="mix-blend-mode:multiply"/><path d="${v}" fill="none" stroke="${a}" stroke-opacity=".28" stroke-width="${f1(Math.max(.4,r*.008))}"/></g>`}
 let d='';for(let i=0;i<(r>30?46:12);i++){const q=Math.sqrt(rn())*r*.15,t=rn()*6.28;d+=`<circle cx="${f1(q*Math.cos(t))}" cy="${f1(q*Math.sin(t))}" r="${f1(Math.max(.7,r*.02))}" fill="${rn()>.4?'#d79a22':'#8f5d18'}"/>`}
 return `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}"><stop offset="0" stop-color="${a}" stop-opacity=".95"/><stop offset=".34" stop-color="${a}" stop-opacity=".62"/><stop offset=".8" stop-color="${b}" stop-opacity=".88"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot}) scale(1 ${sq})">${g}<circle r="${f1(r*.13)}" fill="#e2ad3c"/>${d}</g>`}
const stem=(x,y,x2,y2,w=1.6,c='#74805c')=>`<path d="M${f1(x)} ${f1(y)}C${f1(x+(x2-x)*.1+6)} ${f1(y+(y2-y)*.4)} ${f1(x2-7)} ${f1(y+(y2-y)*.7)} ${f1(x2)} ${f1(y2)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const frond=(x,y,s,d=1,c='#7f8b66')=>{let p='';for(let i=0;i<6;i++)p+=`M${f1(x+d*i*s*.13)} ${f1(y-i*s*.15)}q${f1(d*s*.1)} ${f1(-s*.2)} ${f1(d*s*(.34-i*.03))} ${f1(-s*.22)}M${f1(x+d*i*s*.13)} ${f1(y-i*s*.15)}q${f1(-d*s*.02)} ${f1(-s*.16)} ${f1(d*s*.04)} ${f1(-s*.3+i*s*.02)}`;return `<path d="M${f1(x)} ${f1(y)}Q${f1(x+d*s*.3)} ${f1(y-s*.5)} ${f1(x+d*s*.85)} ${f1(y-s)}${p}" fill="none" stroke="${c}" stroke-width="${f1(Math.max(.8,s*.016))}" stroke-linecap="round"/>`};
const bud=(x,y,r,c)=>`<path d="M${x} ${y}c${-r} ${-r*.5} ${-r*.7} ${-r*1.8} 0 ${-r*2.3}c${r*.7} ${r*.5} ${r} ${r*1.8} 0 ${r*2.3}z" fill="${PAL[c][0]}" fill-opacity=".75"/><path d="M${x} ${y}c${-r*.8} ${-r*.2} ${-r*.8} ${-r*.9} ${-r*.5} ${-r*1.2}q${r*.4} ${r*.7} ${r*.5} ${r*.2}q${r*.2} ${r*.4} ${r*.5} ${-r*.2}c${r*.3} ${r*.3} ${r*.3} ${r} ${-r*.5} ${r*1.2}z" fill="#74805c"/>`;
const noise=(f,o,c='0 0 0')=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${f}' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${c.split(' ')[0]} 0 0 0 0 ${c.split(' ')[1]} 0 0 0 0 ${c.split(' ')[2]} 0 0 0 ${o} 0'/></filter><rect width='240' height='240' filter='url(#n)'/></svg>`)}")`;
const leather=`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='l' x='0' y='0' width='1' height='1'><feTurbulence type='turbulence' baseFrequency='.16' numOctaves='3' seed='4' stitchTiles='stitch' result='t'/><feDiffuseLighting in='t' surfaceScale='.9' lighting-color='#fff'><feDistantLight azimuth='235' elevation='62'/></feDiffuseLighting></filter><rect width='300' height='300' filter='url(#l)'/></svg>`)}")`;
/* 숫자 글꼴은 0-9 만 담은 작은 것을 쓰일 때만 받는다 */
const NUMF={num:'Barlow+Condensed:wght@500;600&text=0123456789:',page:'Newsreader:opsz,wght@6..72,400&text=0123456789'};
function fonts(k){const f=NUMF[k],id='nk-font-'+k;if(!f||document.getElementById(id))return;const l=document.createElement('link');l.id=id;l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+f+'&display=swap';document.head.append(l)}
/* 종이와 가죽 결은 표지가 처음 그려질 때 한 번만 넣는다 */
let ready=false;function textures(){if(ready)return;ready=true;for(const [k,v] of [['--kd-grain',noise(.8,.09)],['--kd-grain2',noise(.8,.16)],['--kd-leather',leather]])root.style.setProperty(k,v)}
const COVER={
 num:()=>`<svg viewBox="0 0 300 420">${Array.from({length:9},(_,i)=>`<path d="M5 ${30+i*42}l11 13M16 ${30+i*42}l-11 13" stroke="#c8402a" stroke-width="1.7" stroke-linecap="round"/>`).join('')}</svg><b>27</b>`,
 weave:()=>'<i class="v"></i><i class="v b"></i><i class="h"></i><em></em>',
 page:()=>`<i class="w"><b>${+todayStr().slice(8)}</b></i>`,
 trip:()=>'<i class="band"></i><i class="tag"></i>',
 bloom:()=>`<svg viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice">${stem(196,150,150,430,2.4)}${stem(84,262,128,430,2)}${stem(246,316,190,430,1.7)}${stem(58,96,118,430,1.6)}${frond(146,400,92,1)}${frond(122,330,74,-1)}${frond(170,300,54,1)}${bloom(196,146,96,'rose',{n:8,rot:8,sq:.94,s:5})}${bloom(82,262,62,'butter',{n:8,rot:20,sq:.86,s:9})}${bloom(248,312,42,'white',{n:8,rot:-12,sq:.8,s:21})}${bud(58,104,11,'coral')}</svg>`};
function cover(k){textures();fonts(k);return '<span class="na-book-custom nk-bk k-'+k+'" aria-hidden="true"><span class="kp"></span><span class="kc">'+COVER[k]()+'</span></span>'}

/* 공부 기록 읽기 */
const minutesOf=d=>Object.values(data.arkFocus||{}).reduce((n,x)=>n+(x?.day===d?Number(x.minutes)||0:0),0);
const studied=d=>minutesOf(d)>0||Object.values(data.history?.[d]||{}).some(r=>Number(r?.done)>0);
const span=n=>(n=Math.round(n))>=60?Math.floor(n/60)+'시간'+(n%60?' '+n%60+'분':''):n+'분';
const DAYS='일월화수목금토',at=d=>new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10));
const mins=t=>/^\d{1,2}:\d{2}$/.test(t||'')?+t.split(':')[0]*60+ +t.split(':')[1]:Infinity;
function todo(d){const v=data.studyDiary?.['day:'+d]||{},ev=Array.isArray(v.events)?v.events:[];
 return (Array.isArray(v.tasks)?v.tasks:[]).map((t,i)=>({i,title:String(t.title||'').split(' · ').pop(),done:!!t.done,at:mins(ev.find(e=>e.title===t.title&&e.time)?.time)})).sort((a,b)=>b.done-a.done||a.at-b.at||a.i-b.i)}
const COUNT=n=>{const one=['','한','두','세','네','다섯','여섯','일곱','여덟','아홉'],ten=['','열','스물','서른'];return n===20?'스무':ten[n/10|0]+one[n%10]};
const cut=(s,n)=>[...s].length>n?[...s].slice(0,n-1).join('').trim()+'…':s;

const HERO={
 num({plan,saved,finished,today}){const n=plan.old+plan.fresh,big=n||finished,m=Math.round(minutesOf(today));
  return `<p>${n||!finished?'오늘의 카드':'오늘 푼 카드'}</p><strong data-n="${Math.min(4,String(big).length)}">${big}</strong><dl><div><dt>복습</dt><dd>${plan.old}</dd></div><div><dt>새 학습</dt><dd>${plan.fresh}</dd></div><div><dt>오늘 공부</dt><dd>${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}</dd></div></dl>`},
 weave({today}){const H=132,n=9,id='nk'+gid++,first=addDays(today,-((at(today).getDay()+6)%7)),days=Array.from({length:7},(_,i)=>addDays(first,i)),ms=days.map(minutesOf),top=Math.max(180,...ms),sum=ms.reduce((a,b)=>a+b,0);
  const s=days.map((d,i)=>{const x=i*44+4,on=d===today,k=ms[i]?Math.max(1,Math.round(ms[i]/top*n)):0;let g=`<rect class="warp" x="${x+3}" y="0" width="30" height="${H}" fill="url(#${id})"/>`;for(let j=0;j<k;j++)g+=`<rect class="${on?'on':''} ${j%2?'b':'a'}" x="${x-(j%2?0:4)}" y="${(H-(j+1)*(H/n)+1.2).toFixed(1)}" width="${j%2?36:44}" height="${(H/n-2.4).toFixed(1)}"/>`;return g+`<text x="${x+18}" y="${H+23}" text-anchor="middle" class="${on?'on':''}">${DAYS[at(d).getDay()]}</text>`}).join('');
  return `<p>이번 주</p><strong>${sum?span(sum):'첫 올을 걸 차례'}</strong><svg viewBox="0 0 310 158" role="img" aria-label="요일별 공부 시간. ${days.map((d,i)=>DAYS[at(d).getDay()]+' '+span(ms[i])).join(', ')}"><defs><pattern id="${id}" width="5" height="6" patternUnits="userSpaceOnUse"><rect class="w0" width="5" height="6"/><rect class="w1" width="1.2" height="6" x="1"/></pattern></defs>${s}</svg>`},
 page({today}){return `<p><span>${+today.slice(5,7)}월</span><span>${DAYS[at(today).getDay()]}요일</span></p><strong>${+today.slice(8)}</strong>`},
 /* 지나온 곳은 아래, 갈 곳은 위. 지금 있는 곳이 가운데 언덕이다 */
 trip({today}){const list=todo(today),done=list.filter(t=>t.done),left=list.filter(t=>!t.done),last=done.at(-1),next=left.slice(0,last?2:3),end=list.length&&!left.length;
  const label=(x,y,t,b,n=10,a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" class="${b?'b':''}">${esc(cut(t,n))}</text>`,stop=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="6.5" class="${c}"/>`;let g;
  if(!list.length)g='<path d="M14 72H92Q104 72 112 64L140 36Q148 28 160 28H296" class="r0"/><circle cx="14" cy="72" r="10" class="me"/><circle cx="14" cy="72" r="3.6" class="mi"/>';
  else if(end)g='<path d="M14 72H92Q104 72 112 64L140 36Q148 28 160 28H278" class="r1"/>'+(done.length>1?stop(60,72,'s1')+label(60,98,done.at(-2).title):'')+'<circle cx="278" cy="28" r="10" class="me"/><circle cx="278" cy="28" r="3.6" class="mi"/>'+label(302,58,last.title,1,12,'end');
  else if(last)g='<path d="M14 72H92Q104 72 112 64L140 36Q148 28 160 28H296" class="r0"/><path d="M14 72H92Q104 72 112 64L126 50" class="r1"/>'+stop(60,72,'s1')+label(60,98,last.title)+next.map((t,i)=>stop(184+i*96,28,'s0')+(i?label(304,56,t.title,0,6,'end'):label(186,56,t.title,1,next.length>1?8:12))).join('')+'<circle cx="126" cy="50" r="10" class="me"/><circle cx="126" cy="50" r="3.6" class="mi"/>';
  else g='<path d="M22 72H60Q72 72 80 64L108 36Q116 28 128 28H296" class="r0"/>'+next.slice(0,2).map((t,i)=>stop(154+i*122,28,'s0')+(i?label(304,56,t.title,0,8,'end'):label(154,56,t.title,1,9))).join('')+'<circle cx="22" cy="72" r="10" class="me"/><circle cx="22" cy="72" r="3.6" class="mi"/>'+label(26,99,'출발');
  return `<p><span>오늘의 길</span>${list.length?`<span>${end?'모두 도착':list.length+'곳 중 '+done.length+'곳'}</span>`:''}</p><svg viewBox="0 0 310 104" aria-hidden="true">${g}</svg>${list.length?'':'<small>일지에 할 일을 적으면 길이 그려져요.</small>'}`},
 bloom({today}){const cs=['rose','butter','white','lilac','blush','coral'],rn=R(77),m=today.slice(0,8),days=Array.from({length:+today.slice(8)},(_,i)=>m+String(i+1).padStart(2,'0')).filter(studied),N=days.length,now=days.at(-1)===today,slots=Math.max(6,N+(now?0:1)),gap=Math.min(46,300/slots),r0=slots>18?8:slots>11?10:N<6?19:13,width=gap*(N+(now?0:1)),from=Math.max(10,(310-width)/2);let s='',g='';
  for(let i=0;i<N+(now?0:1);i++){const x=from+gap*(i+.5)+rn()*4-2,h=44+rn()*88,y=170-h,r=r0+rn()*r0*.7,x2=x+rn()*14-7;if(i===N){s+=stem(x,122,x2,172,1.2);g+=bud(+f1(x),122,6,'rose');continue}s+=stem(x,y,x2,172,1.2);if(i%3===1)s+=frond(x2,166,24,i%2?1:-1);g+=bloom(x,y,r,cs[i*5%6],{n:i%3===2?6:8,sq:.72+rn()*.28,rot:rn()*40-20,s:i*13+3})}
  return `<p>${+today.slice(5,7)}월</p><strong>${N?COUNT(N)+' 송이':'첫 꽃을 기다려요'}</strong><svg viewBox="0 0 310 172" role="img" aria-label="이번 달에 공부한 날 ${N}일">${s}${g}</svg>`},
 crayon({today}){return `<p>${+today.slice(5,7)}월 ${+today.slice(8)}일 ${DAYS[at(today).getDay()]}요일</p><i class="pic" aria-hidden="true"></i>`}};

/* 복습 첫 화면: csHome 이 오늘 분량을 넘겨주면 그 위에 주인공을 그린다. 다이어리를 바꿀 때는 받아 둔 값으로 다시 그린다. */
let last=null;
const hero=()=>{const k=root.dataset.kind;return has(k)&&last&&last.book===currentSubject?HERO[k]({...last,today:todayStr()}):''};
function home(x){if(x)last={...x,book:currentSubject};const box=document.getElementById('cs-home'),k=root.dataset.kind;if(!box)return;const old=box.querySelector('.kh');
 if(!has(k)||!last||last.book!==currentSubject){old?.remove();return}
 const el=old||document.createElement('div');el.className='kh';el.innerHTML=hero();if(!old)box.prepend(el);box.dataset.plan=last.saved||!(last.plan.old+last.plan.fresh)?'':'1'}
/* 일지 하루 화면: 줄과 팻말에 다이어리마다 다른 손질을 한다 */
function day(host){const k=root.dataset.kind;if(!has(k)||!host)return;
 if(k==='num')for(const s of host.querySelectorAll('.dp-row>span'))s.innerHTML=esc(s.textContent).replace(/:(\d+)$/,'<sup>$1</sup>');
 const p=host.querySelector('.dp-now .dp-sign p');
 if(k==='trip'&&p){const t=p.textContent.split(' – ');if(t.length===2)p.innerHTML=t.map(esc).join('<br>')}
 if(k==='bloom'){const cs=['rose','butter','lilac','coral','lilac','butter','blush','white'];host.querySelectorAll('.dp-row:not(.life)').forEach((e,i)=>{const r=[...e.querySelectorAll('i.real')].at(-1);r?.insertAdjacentHTML('beforeend','<svg class="fl" viewBox="-20 -20 40 40" aria-hidden="true">'+bloom(0,0,18,cs[Math.max(0,PENS.bloom.indexOf(e.style.getPropertyValue('--pen').trim()))],{s:i+4})+'</svg>')});
  host.querySelector('.dp-now .dp-sign')?.insertAdjacentHTML('afterbegin','<img class="sf" alt="" src="data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130">'+stem(66,48,40,134,1.7)+frond(46,118,34,1)+bloom(64,48,42,'lilac',{s:8,rot:12,sq:.93})+'</svg>')+'">')}}
/* 과목 색: 앱의 펜 여덟 색을 다이어리에 어울리는 여덟 색으로 바꾼다. 같은 과목은 하루·주간·타이머에서 늘 같은 색이다 */
const PENS={num:['#bdb6a7','#d9c3b4','#c9c8bd','#d6cbb0','#b9bcb6','#cfbcae','#c5bfb4','#d2cfc4'],weave:['#a9b9e2','#e7b9be','#c3cbe0','#b5d0e6','#c9bfe4','#9fb0dc','#e3cdd8','#cdd6ea'],page:['#f1b9a2','#f2d3a6','#e9c3b6','#f5cbb0','#e3c9b4','#eab0a0','#f0d8c4','#dcc6ba'],trip:['#9dbfa6','#d6dd9a','#b6cdb9','#c5d2ae','#a7c7bb','#8fb59c','#cfd8b8','#c2ccc0'],bloom:['#efb4c1','#f2dc9c','#cfc5e8','#f1c5ae','#d8cbec','#c9d6b6','#e6c3dc','#ded3c0'],crayon:['#c5cb9f','#ecca88','#e5b9a4','#a9bcd6','#d3cfae','#dba98f','#b9c7b0','#dccfb4']},pens=()=>PENS[root.dataset.kind];
/* 지금 펼친 공책의 다이어리를 화면에 입힌다. 책장에서는 null 을 받아 벗는다 */
function set(k){k=has(k)?k:'';if((root.dataset.kind||'')===k)return;if(k){textures();fonts(k);root.dataset.kind=k}else delete root.dataset.kind;home();
 k?bar():prefsApply()}
/* 휴대폰 맨 위 상태 막대도 다이어리 바탕색으로 */
function bar(){if(!root.dataset.kind)return;const c=getComputedStyle(root).getPropertyValue('--kd-bg').trim();if(c)document.querySelector('meta[name="theme-color"]')?.setAttribute('content',c)}
window.NoahKind={list:LIST,has,suit:k=>LIST.find(x=>x[0]===k)?.[3],cover,home,hero,day,set,bar,pens};
})();
