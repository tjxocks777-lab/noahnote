/* 공책 꾸미기 (v20261225-R)
   좋아하는 그림을 넣고 → 색 조합 → 속지와 글씨체 → 이름을 적으면 표지가 조립된다.
   고른 값은 noah-atelier.js 의 공책 디자인(이 기기에만 저장)에 custom 으로 같이 들어가고, 그림은 용량이 커서 IndexedDB 에 따로 둔다.
   학습 기록과 동기화 데이터는 건드리지 않는다. */
(()=>{'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const SAMPLE=[{"name": "토끼", "kind": "s", "src": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NjAiIGhlaWdodD0iNTYwIiB2aWV3Qm94PSIwIDAgNDAwIDQwMCIgZmlsbD0iI2ZmZmFmMCIgc3Ryb2tlPSIjMmIyMzIwIiBzdHJva2Utd2lkdGg9IjgiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE1MCAxNTBDMTEyIDExMiAxMDQgMzAgMTM0IDIyYzMwLTYgNDYgNjIgNDYgMTE4TTIyMiAxNDBjMC01NiAxOC0xMjQgNTAtMTE2IDMwIDEwIDE4IDkyLTIyIDEzMCIvPjxwYXRoIHN0cm9rZT0ibm9uZSIgZmlsbD0iI2ZmYzljMCIgZD0iTTE1MCAxMjJjLTE2LTI4LTIwLTY2LTEwLTcyIDEyLTIgMjAgNDAgMjAgNzR6TTI0MCAxMjJjMi0zNiAxMi03MiAyNC02OCAxMCA2IDAgNDYtMTQgNzJ6Ii8+PHBhdGggZD0iTTEzNCAyNjhjLTIyIDM0LTI2IDgyLTEyIDEwMCAxMiAxNCAxNDYgMTQgMTU4IDAgMTQtMTggMTAtNjYtMTItMTAweiIvPjxwYXRoIGQ9Ik0yMDAgMTI4YzcwIDAgMTEyIDM0IDExMiA4NHMtNDYgODItMTEyIDgyUzg4IDI2MiA4OCAyMTJzNDItODQgMTEyLTg0eiIvPjxnIHN0cm9rZT0ibm9uZSI+PGVsbGlwc2UgY3g9IjEzMCIgY3k9IjIzNCIgcng9IjE3IiByeT0iMTEiIGZpbGw9IiNmZmIzYTciLz48ZWxsaXBzZSBjeD0iMjcwIiBjeT0iMjM0IiByeD0iMTciIHJ5PSIxMSIgZmlsbD0iI2ZmYjNhNyIvPjxjaXJjbGUgY3g9IjE1NCIgY3k9IjIxNCIgcj0iOCIgZmlsbD0iIzJiMjMyMCIvPjxjaXJjbGUgY3g9IjI0NiIgY3k9IjIxNCIgcj0iOCIgZmlsbD0iIzJiMjMyMCIvPjwvZz48cGF0aCBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9IjYiIGQ9Ik0xODcgMjI2cTYuNTAwIDkgMTMgMHE2LjUwMCA5IDEzIDAiLz48cGF0aCBmaWxsPSIjZmZkMjU3IiBkPSJNMjYyIDM1Mmw2Mi0xMTIgMjYgMTQtNjIgMTEyLTMwIDE4eiIvPjxwYXRoIGZpbGw9IiNmZjhmN2EiIGQ9Ik0zMjQgMjQwbDEwLTE4YzQtOCAzMCA2IDI2IDE0bC0xMCAxOHoiLz48cGF0aCBmaWxsPSIjMmIyMzIwIiBzdHJva2Utd2lkdGg9IjQiIGQ9Ik0yNTkgMzcybDItMTAgOCA1eiIvPjxwYXRoIGQ9Ik0yNjIgMzIwYzE0LTEwIDM4IDAgMzYgMTQtMiAxNi0yOCAxOC00MCA4Ii8+PHBhdGggZD0iTTEzOCAzMjJjLTEyLTYtMjYgNi0yMCAxOCA4IDEyIDI2IDggMzQtMiIvPjwvc3ZnPg=="}, {"name": "고양이", "kind": "s", "src": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NjAiIGhlaWdodD0iNTYwIiB2aWV3Qm94PSIwIDAgNDAwIDQwMCIgZmlsbD0iI2ZmZmFmMCIgc3Ryb2tlPSIjMmIyMzIwIiBzdHJva2Utd2lkdGg9IjgiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZmlsbD0iIzhmYjRmMCIgZD0iTTQwIDMyMmgzMjJ2NDRINTZjLTIyIDAtMjgtMzQtMTYtNDR6Ii8+PHBhdGggZmlsbD0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI2IiBkPSJNNTggMzMyaDI5NnYyMkg2MmMtMTAgMC0xMi0xNi00LTIyeiIvPjxwYXRoIGQ9Ik0zMTYgMjUwYzQ0LTYgNTAtNTQgMzItODQtOC0xMiAxMC0yNCAyMC0xMCAzMCA0NCAxNCAxMTgtMzggMTMwIi8+PHBhdGggZD0iTTYyIDMyMGMtMTQtNjAgNC0xMDYgMzQtMTI2bDE5MiAwYzQ0IDIyIDU2IDg4IDQyIDEyNnoiLz48cGF0aCBmaWxsPSIjZjBhNjVhIiBzdHJva2U9Im5vbmUiIGQ9Ik0yNTAgMTk5aDM2YzI0IDE0IDM0IDQyIDM4IDYyLTM0IDAtNjYtMjgtNzQtNjJ6Ii8+PHBhdGggZD0iTTc4IDExOGwtOC02MmMwLTggOC0xMCAxNC02bDQ0IDM0YzI2LTggNTYtOCA4MiAwbDQ0LTM0YzYtNCAxNC0yIDE0IDZsLTggNjJjMTggMjYgMjIgNTggNiA4Ni0xOCAzMC01NCA0MC05NyA0MHMtNzktMTAtOTctNDBjLTE2LTI4LTEyLTYwIDYtODZ6Ii8+PHBhdGggZmlsbD0iI2YwYTY1YSIgc3Ryb2tlPSJub25lIiBkPSJNNzQgNThsNDUgMzNjLTE0IDgtMjYgMTgtMzYgMzB6TTI2NCA1OGwtNDYgMzNjMTYgOCAyOCAxOCAzOCAzMHoiLz48ZyBzdHJva2U9Im5vbmUiPjxlbGxpcHNlIGN4PSI5OSIgY3k9IjE5MiIgcng9IjE3IiByeT0iMTEiIGZpbGw9IiNmZmIzYTciLz48ZWxsaXBzZSBjeD0iMjM5IiBjeT0iMTkyIiByeD0iMTciIHJ5PSIxMSIgZmlsbD0iI2ZmYjNhNyIvPjxjaXJjbGUgY3g9IjEyMyIgY3k9IjE3MiIgcj0iOCIgZmlsbD0iIzJiMjMyMCIvPjxjaXJjbGUgY3g9IjIxNSIgY3k9IjE3MiIgcj0iOCIgZmlsbD0iIzJiMjMyMCIvPjwvZz48cGF0aCBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9IjYiIGQ9Ik0xNTYgMTg0cTYuNTAwIDkgMTMgMHE2LjUwMCA5IDEzIDAiLz48cGF0aCBkPSJNMTAwIDMyMGMtNC0yMiA0MC0yMiAzOCAwTTE4NiAzMjBjLTQtMjIgNDAtMjIgMzggMCIvPjwvc3ZnPg=="}, {"name": "곰", "kind": "s", "src": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NjAiIGhlaWdodD0iNTYwIiB2aWV3Qm94PSIwIDAgNDAwIDQwMCIgZmlsbD0iI2ZmZmFmMCIgc3Ryb2tlPSIjMmIyMzIwIiBzdHJva2Utd2lkdGg9IjgiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGcgZmlsbD0iI2M5OGY2MiI+PHBhdGggZD0iTTEyNCAyNjRjLTM0IDI2LTQ0IDc4LTM0IDEwNCAzNCAxMiAxODYgMTIgMjIwIDAgMTAtMjYgMC03OC0zNC0xMDR6Ii8+PGNpcmNsZSBjeD0iMTEyIiBjeT0iMTEyIiByPSIzNiIvPjxjaXJjbGUgY3g9IjI4OCIgY3k9IjExMiIgcj0iMzYiLz48cGF0aCBkPSJNMjAwIDg0Yzc4IDAgMTIyIDQ2IDEyMiAxMDJzLTQ2IDk2LTEyMiA5NlM3OCAyNDIgNzggMTg2IDEyMiA4NCAyMDAgODR6Ii8+PC9nPjxlbGxpcHNlIGN4PSIyMDAiIGN5PSIyMjIiIHJ4PSI0NiIgcnk9IjM0IiBzdHJva2U9Im5vbmUiLz48ZyBzdHJva2U9Im5vbmUiPjxjaXJjbGUgY3g9IjE0NCIgY3k9IjE4NiIgcj0iOSIgZmlsbD0iIzJiMjMyMCIvPjxjaXJjbGUgY3g9IjI1NiIgY3k9IjE4NiIgcj0iOSIgZmlsbD0iIzJiMjMyMCIvPjxlbGxpcHNlIGN4PSIyMDAiIGN5PSIyMDgiIHJ4PSIxMyIgcnk9IjkiIGZpbGw9IiMyYjIzMjAiLz48ZWxsaXBzZSBjeD0iMTE4IiBjeT0iMjEyIiByeD0iMTciIHJ5PSIxMSIgZmlsbD0iI2Y0OWE3YyIvPjxlbGxpcHNlIGN4PSIyODIiIGN5PSIyMTIiIHJ4PSIxNyIgcnk9IjExIiBmaWxsPSIjZjQ5YTdjIi8+PC9nPjxwYXRoIGZpbGw9Im5vbmUiIHN0cm9rZS13aWR0aD0iNiIgZD0iTTIwMCAyMTZ2MTBtLTEyIDRxNiA4IDEyLTJxNiAxMCAxMiAyIi8+PHBhdGggZmlsbD0iI2VlNGQzZCIgZD0iTTE1MCAzMDBoODR2NTJjMCAxMi0xMCAxOC0yMCAxOGgtNDRjLTEwIDAtMjAtNi0yMC0xOHpNMjM0IDMxMmMzMC02IDMyIDM4IDAgMzYiLz48cGF0aCBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9IjYiIGQ9Ik0xNzYgMjg4Yy04LTEwIDgtMTQgMC0yNE0yMDYgMjg4Yy04LTEwIDgtMTQgMC0yNCIvPjxwYXRoIGZpbGw9IiNjOThmNjIiIGQ9Ik0xMTIgMzMwYzQtMjAgNDAtMjIgNDYtNCAyIDE4LTI0IDI2LTM4IDIyTTI4OCAzMzZjLTQtMTgtMzQtMjItNDItOC02IDE2IDE2IDI2IDMyIDIyIi8+PC9zdmc+"}];
// [열쇠, 이름, 글꼴, 굵기, 크기 보정, 미리보기 글자 크기, 속지 글꼴]
const FONTS=[['clean','깔끔','Noto Sans KR',700,1,15,'editorial'],['soft','다정','Gowun Dodum',400,1,15,'gowun'],['book','책','Gowun Batang',700,1,15,'batang'],['pen','손글씨','Nanum Pen Script',400,1.45,21,'pen'],['round','둥글','Jua',400,1.05,16,'jua'],['bold','굵게','Black Han Sans',400,1.08,15,'editorial']];
const PAPERS=[['ruled','줄'],['grid','모눈'],['dot','점'],['plain','무지'],['corn','코넬'],['voca','단어장']];
const MODES=[['one','하나','M11 5a6 6 0 100 12 6 6 0 000-12'],['win','액자','M5 19v-8a6 6 0 0112 0v8z'],['pat','무늬','M6 6h.1M16 6h.1M11 11h.1M6 16h.1M16 16h.1'],['full','꽉 차게','M4 4h14v14H4zM4 14l5-4 9 7']];
const PALS=[['딸기우유','#ffc4d3','#e2335a'],['하늘과 빨강','#bedcf6','#dc3328'],['버터와 파랑','#fbe9a0','#3f74dd'],['라벤더 귤','#d2c2f4','#f4703a'],['말차크림','#e0e7c6','#58733a'],['먹과 종이','#efece5','#23211f'],['체리콜라','#6f1230','#ffb5c8'],['밤바다','#1f3162','#ffd968'],['코코아핑크','#65402f','#f8bcc8'],['민트초코','#c3eadb','#5a3629'],['토마토','#e14732','#ffe0cf'],['포도','#5a3fa8','#ddd0fa']];
const HEX=/^#[0-9a-f]{6}$/i,num=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
function clean(c){
  if(!c||typeof c!=='object'||!HEX.test(c.c||'')||!HEX.test(c.a||''))return null;
  return{mode:MODES.some(m=>m[0]===c.mode)?c.mode:'one',x:num(c.x,0,100,50),y:num(c.y,0,100,41),s:num(c.s,35,130,74),c:c.c,a:c.a,p:String(c.p||'').slice(0,20),font:FONTS.some(f=>f[0]===c.font)?c.font:'clean',kind:c.kind==='p'?'p':'s',art:String(c.art||'').slice(0,20),...(c.cray===1?{cray:1}:{})};
}
/* 색 계산 */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t))};
const lum=h=>{const c=rgb(h).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},con=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const onc=c=>con(c,'#ffffff')>=con(c,'#1f1b1a')?'#ffffff':'#1f1b1a';
const darker=(c,on,r=5)=>{let t=0,x=c;while(con(x,on)<r&&t<1)x=mix(c,'#140d0c',t+=.08);return x},lighter=(c,on)=>{let t=0,x=c;while(con(x,on)<4.5&&t<1)x=mix(c,'#ffffff',t+=.1);return x};
const tones=(hue,n)=>Array.from({length:n},(_,i)=>mix(hue,'#ffffff',.78*(1-i/(n-1))));
const themes=new Map();
function theme(c,a){const key=c+a;if(themes.has(key))return themes.get(key);
  const dark=lum(c)<.3,hue=dark?c:a,bg=dark?mix(a,'#ffffff',.35):mix(c,'#ffffff',.5),deep=darker(hue,'#ffffff');
  const t={hue,c,a,k:dark?lighter(a,c):darker(a,c,4.5),bg,on:darker(hue,bg,6),deep,h:mix(hue,'#ffffff',.6),h2:mix(dark?a:c,'#ffffff',.7),w:mix(a,'#ffffff',.72),l:mix(hue,'#ffffff',.76),ld:mix(hue,'#ffffff',.5),tabs:tones(hue,5)};
  themes.set(key,t);return t}
/* 크레파스 그림 표지 (v20261225-AA): 그림이 표지를 다 채우고 글씨는 올리지 않는다. 바꿀 수 있는 것은 책등 색뿐이다. */
const CREAM='#faf6ec',SPINES=[['올리브','#6d7840'],['코발트','#2f4f9e'],['벽돌','#a9604c'],['바다','#26406f'],['흙','#b0683a'],['밤','#232a45'],['주홍','#cf4a30'],['자두','#5b3146'],['황토','#d6a23e']].map(([n,a])=>[n,CREAM,a]);
const crayVars=a=>'--nc-bg:'+mix(a,'#ffffff',.84)+';--nc-on:'+darker(a,mix(a,'#ffffff',.84),6);
const fontOf=k=>FONTS.find(f=>f[0]===k)||FONTS[0];
const vars=(t,f)=>['c','a','k','bg','on','deep','h','h2','w','l','ld'].map(k=>'--nc-'+k+':'+t[k]).join(';')+";--nc-f:'"+f[2]+"','Noto Sans KR',sans-serif;--nc-fw:"+f[3]+";--nc-f2:'"+(f[0]==='bold'?'Noto Sans KR':f[2])+"','Noto Sans KR',sans-serif;--nc-fs:"+f[5]+'px';
/* 글씨체 한 벌이 쓰는 글꼴 (v20261225-AD). 고른 공책을 펼칠 때만 받는다. 나머지 글꼴은 noah-cover.css 의 @font-face 가 쓰일 때 받는다. */
const PRET='https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css',GF=f=>'https://fonts.googleapis.com/css2?'+f+'&display=swap';
const SUITS={pretend:[PRET],maru:[PRET],hahm:[PRET,GF('family=Hahmlet:wght@500&family=Newsreader:opsz,wght@6..72,400')],mallang:[PRET],pov:[PRET,GF('family=Fraunces:opsz,wght@9..144,500&family=Inter:wght@400;500;600;700&family=Noto+Serif+KR:wght@500')],tajagi:[GF('family=Noto+Sans+KR:wght@300')],dambaek:[GF('family=Work+Sans:wght@400;500;700&family=Gothic+A1:wght@400;500;700')],mungu:[PRET,GF('family=Wix+Madefor+Text:wght@400;500;600;700')]};
function suitFonts(k){for(const u of SUITS[k]||[]){if([...document.querySelectorAll('link[data-nf-src]')].some(l=>l.href===new URL(u).href))continue;const l=document.createElement('link');l.rel='stylesheet';l.dataset.nfSrc='';l.href=u;document.head.append(l)}}
function loadFonts(list){for(const f of list){if(f==='Noto Sans KR')continue;const id='nc-font-'+f.replace(/ /g,'-');if(document.getElementById(id))continue;const l=document.createElement('link');l.id=id;l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+(f==='Gowun Batang'?':wght@400;700':'')+'&display=swap';document.head.append(l)}}
/* 표지 하나. o={c:custom, name, src, cls} */
function book(o){
  const c=o.c,t=theme(c.c,c.a),f=fontOf(c.font),m=c.mode,cls=c.kind==='s'?'nc-st':'nc-ph',name=String(o.name||'').trim();
  const im=st=>o.src?'<img alt="" draggable="false" class="'+cls+'" src="'+esc(o.src)+'" style="'+st+'">':'';let g='';
  if(m==='one')g=im(`left:${c.x}%;top:${c.y}%;width:${c.s}cqw`);
  else if(m==='pat'){const w=c.s*.3,gx=w*1.45,gy=w*1.35;for(let r=0,y=-w*.3;y<140;r++,y+=gy)for(let i=0,x=r%2?-gx/2:gx*.1;x<92;i++,x+=gx)g+=im(`left:${x}cqw;top:${y}cqw;width:${w}cqw;transform:rotate(${(r+i)%2?-9:9}deg)`)}
  else{const z=c.s/74;g=im(`object-position:${c.x}% ${c.y}%;transform:scale(${z>1||c.kind==='s'?z:1});transform-origin:${c.x}% ${c.y}%`);if(m==='win')g='<span class="nc-w">'+g+'</span>'}
  if(c.cray)return '<span class="na-book-custom nc-bk nc-cray '+(o.cls||'')+'" style="'+vars(t,f)+'"><span class="nc-tb">'+t.tabs.map((x,i)=>`<i style="background:${x};--n:${i}"></i>`).join('')+'</span><span class="nc-pg"></span><span class="nc-cv nc-full"><span class="nc-ar">'+(o.src?'<img alt="" draggable="false" class="nc-ph" src="'+esc(o.src)+'">':'')+'</span><span class="nc-sp"></span></span></span>';
  const lab=m==='pat'||m==='full',ns=Math.max(7.5,Math.min(19,76/Math.max([...name].length,1)))*f[4]*(lab?.72:1);
  loadFonts([f[2]]);
  return '<span class="na-book-custom nc-bk '+(o.cls||'')+'" style="'+vars(t,f)+';--nc-ns:'+ns+'cqw"><span class="nc-tb">'+t.tabs.map((x,i)=>`<i style="background:${x};--n:${i}"></i>`).join('')+'</span><span class="nc-pg"></span><span class="nc-cv nc-'+m+(lab?' nc-lab':'')+'"><span class="nc-ar">'+g+'</span><span class="nc-sp"></span>'+(name?'<span class="nc-nm">'+esc(name)+'</span>':'')+'</span></span>';
}
/* 그림 보관: 공책 이름 → 그림(data URL). 사파리의 비공개 창은 Blob 을 넣지 못해서 글자로 둔다. */
const pics=new Map();let dbp;
const db=()=>dbp||=new Promise((ok,no)=>{const r=indexedDB.open('noah-note-cover',1);r.onupgradeneeded=()=>r.result.createObjectStore('pic');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,run)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('pic',mode),r=run(t.objectStore('pic'));t.oncomplete=()=>ok(r?.result);t.onabort=t.onerror=()=>no(t.error)})};
async function putPic(name,src){pics.set(name,src);try{await tx('readwrite',s=>s.put(src,name));return true}catch{return false}}
async function dropPic(name){pics.delete(name);try{await tx('readwrite',s=>s.delete(name))}catch{}}
async function movePic(a,b){const src=pics.get(a);if(src){await putPic(b,src);await dropPic(a)}}
const ready=(async()=>{try{const d=await db();await new Promise((ok,no)=>{const r=d.transaction('pic').objectStore('pic').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return ok();if(!pics.has(c.key))pics.set(c.key,c.value);c.continue()};r.onerror=()=>no(r.error)})}catch{}})();
/* noah-atelier.js 가 부르는 곳 */
const cover=(v,subject)=>book({c:v.custom,name:v.name||subject,src:urlOf(srcOf(v,subject))});
/* 크레파스 다이어리 (v20261225-AE): 준비해 둔 그림을 이름으로 부른다. 그림을 따로 저장하지 않아서 직접 꾸민 표지는 그대로 남는다. */
let crays=[];
const srcOf=(v,subject)=>v.cray?crays.find(a=>a.name===v.cray)?.src:pics.get(subject);
const crayArt=async()=>{const l=await loadArt();return crays=Array.isArray(l)?l.filter(a=>a.cray):[]};
const asCray=(v,name)=>({...v,cray:name,custom:{mode:'full',x:50,y:50,s:74,p:'',c:CREAM,a:crays.find(a=>a.name===name)?.a||SPINES[0][2],font:'clean',kind:'p',art:name,cray:1}});
function paint(shell,v,subject){
  const c=v?.custom,btn=document.getElementById('switch-subject-btn');btn?.querySelector('.nc-mark')?.remove();
  suitFonts(v?.interior);const suit=document.documentElement;if(v&&(SUITS[v.interior]||v.interior==='batang'))suit.dataset.nf='';else delete suit.dataset.nf;
  for(const f of FONTS)if(f[6]===v?.interior&&f[6]!=='editorial')loadFonts([f[2]]);
  // 아래 값이 바뀌면 apply() 가 다시 불린다. 지웠다가 다시 쓰면 끝없이 돌아서, 바뀔 때만 손댄다.
  if(!c?.cray&&shell.dataset.ncCray){delete shell.dataset.ncCray;shell.style.removeProperty('--nc-pic')}
  if(!c){delete shell.dataset.nc;return}
  const t=theme(c.c,c.a),list=tones(t.hue,7);shell.dataset.nc='1';
  // 탭이 네 개로 줄어도 옅은 색에서 진한 색까지 이어지게 고르게 나눈다
  const n=document.querySelectorAll('#na-tabs button').length||7;tones(t.hue,Math.max(2,n)).forEach((x,i)=>{shell.style.setProperty('--nc-t'+(i+1),x);shell.style.setProperty('--nc-i'+(i+1),onc(x))});
  shell.style.setProperty('--nc-line',mix(t.hue,'#ffffff',.35));
  const src=urlOf(srcOf(v,subject));
  if(c.cray){shell.dataset.ncCray='1';shell.style.setProperty('--nc-soft',mix(c.a,'#ffffff',.76));shell.style.setProperty('--nc-a',c.a);shell.style.setProperty('--nc-ink',onc(c.a));const pic=src?'url("'+src+'")':'none';if(shell.style.getPropertyValue('--nc-pic')!==pic)shell.style.setProperty('--nc-pic',pic)}
  if(src&&btn){const i=document.createElement('img');i.alt='';i.className='nc-mark '+(c.kind==='s'?'nc-st':'nc-ph');i.src=src;btn.prepend(i)}
}
const urls=new Map();
function urlOf(d){if(!d||!d.startsWith('data:'))return d||'';if(urls.has(d))return urls.get(d);try{const[h,b]=d.split(','),u=Uint8Array.from(atob(b),c=>c.charCodeAt(0)),x=URL.createObjectURL(new Blob([u],{type:h.slice(5).split(';')[0]}));urls.set(d,x);return x}catch{return d}}

/* ── 꾸미기 화면 ── */
let ART=SAMPLE,dlg,S,A,pane='mine',auto=[],view='edit',subject='',mt,busy=false;const pts=new Map();let gap=0;
const q=s=>dlg.querySelector(s);
const art=()=>S.art<0?{name:'',kind:S.up.cut&&S.cut||S.up.alpha?'s':'p',src:S.up.cut&&S.cut?S.up.cut:S.up.src,cray:S.up.cray}:ART[S.art];
const custom=()=>({mode:S.mode,x:S.x,y:S.y,s:S.s,p:S.pal[0],c:S.pal[1],a:S.pal[2],font:S.font,kind:art().kind,art:art().name,...(art().cray?{cray:1}:{})});
const cur=cls=>book({c:custom(),name:S.name,src:urlOf(art().src),cls});
function inside(){const c=custom(),t=theme(c.c,c.a),f=fontOf(S.font),a=art(),P=S.paper;let b;
  if(P==='corn')b='<div class="nc-corn"><div><p><mark>언제?</mark></p><p>공식</p><p>예문</p></div><div><p>과거 사실과 반대로 말할 때</p><p><mark>If + had p.p.</mark><br>would have p.p.</p><p>If I had known, I would have called.</p></div></div><div class="nc-sum">이미 지난 일을 아쉬워하는 말</div>';
  else if(P==='voca')b='<div class="nc-voca">'+[['deadline','마감일'],['attend','참석하다'],['invoice','청구서'],['postpone','미루다'],['available','이용할 수 있는'],['refund','환불'],['require','요구하다']].map(([x,y],i)=>`<p>${i===1||i===4?`<mark>${x}</mark>`:x}</p><p>${y}</p>`).join('')+'</div>';
  else b='<p>과거 사실과 반대로 말할 때 써요.</p><p><mark>If + had p.p., would have p.p.</mark></p><p>&nbsp;</p><p>If I had known,</p><p>I would have called you.</p><p>알았더라면 전화했을 텐데.</p>';
  return `<div class="nc-in" style="${vars(t,f)}"><div class="nc-sheet nc-P-${P}"><h3>${P==='voca'?'오늘의 단어':'가정법 과거완료'}</h3>${b}${P==='voca'?'':`<img alt="" class="nc-mini ${a.cray?'nc-draw':a.kind==='s'?'nc-st':'nc-ph'}" src="${urlOf(a.src)}">`}</div><div class="nc-side">${t.tabs.map(x=>`<i style="background:${x}"></i>`).join('')}</div></div>`}
/* 그림에서 어울리는 색 뽑기 */
async function pick(){const a=art(),im=new Image;im.src=urlOf(a.src);try{await im.decode()}catch{return}if(!dlg?.open||art().src!==a.src)return;
  const c=document.createElement('canvas');c.width=c.height=72;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,72,72);const d=x.getImageData(0,0,72,72).data,bin=Array.from({length:18},()=>[0,0,0,0]);
  for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;const r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),s=mx-Math.min(r,g,b);if(s<34||mx<60)continue;let h=mx===r?(g-b)/s:mx===g?2+(b-r)/s:4+(r-g)/s;h=((h*3)%18+18)%18|0;const w=s/255,n=bin[h];n[0]+=r*w;n[1]+=g*w;n[2]+=b*w;n[3]+=w}
  const o=bin.map((n,i)=>({i,w:n[3],c:n[3]?hex(n.slice(0,3).map(v=>v/n[3])):0})).filter(n=>n.w>1).sort((p,r)=>r.w-p.w);
  const one=o[0]?.c||'#8a7f78',two=o.find(n=>{const g=Math.abs(n.i-o[0].i);return Math.min(g,18-g)>2})?.c||mix(one,'#2b2320',.55);
  auto=[['연하게',mix(one,'#ffffff',.62),darker(one,'#ffffff',3.6)],['진하게',darker(one,'#ffffff',6.5),mix(two,'#ffffff',.62)],['어울리게',mix(two,'#ffffff',.6),darker(one,'#ffffff',3.6)]];
  if(S.step===1&&view==='edit')tray()}
/* 배경이 한 가지 색인 그림은 가장자리부터 번져 가며 배경만 지운다 */
function cutout(c){const w=c.width,h=c.height,x=c.getContext('2d'),im=x.getImageData(0,0,w,h),d=im.data,e=[];for(let i=0;i<w;i+=4)e.push(i,(h-1)*w+i);for(let j=0;j<h;j+=4)e.push(j*w,j*w+w-1);
  const med=k=>e.map(p=>d[p*4+k]).sort((a,b)=>a-b)[e.length>>1],m=[med(0),med(1),med(2)],dist=p=>Math.hypot(d[p*4]-m[0],d[p*4+1]-m[1],d[p*4+2]-m[2]);
  if(e.some(p=>d[p*4+3]<200))return{alpha:true};if(e.filter(p=>dist(p)<34).length<e.length*.8)return{};
  const seen=new Uint8Array(w*h),st=[];for(const p of e)if(dist(p)<38&&!seen[p]){seen[p]=1;st.push(p)}
  while(st.length){const p=st.pop(),X=p%w;for(const n of[X?p-1:-1,X<w-1?p+1:-1,p-w,p+w])if(n>=0&&n<w*h&&!seen[n]&&dist(n)<38){seen[n]=1;st.push(n)}}
  let left=0,x0=w,y0=h,x1=0,y1=0;for(let p=0;p<w*h;p++){if(seen[p])d[p*4+3]=0;else{left++;const X=p%w,Y=p/w|0;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y);if((X&&seen[p-1])||(X<w-1&&seen[p+1])||seen[p-w]||seen[p+w])d[p*4+3]=130}}
  if(left<w*h*.03||left>w*h*.97)return{};x.putImageData(im,0,0);const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,-x0,-y0);return{cut:pack(o),cr:o.height/o.width}}
// webp 로 못 굽는 브라우저(사파리)는 toDataURL 이 알아서 png 를 준다
const pack=c=>c.toDataURL('image/webp',.86);
async function load(file){if(!file)return;const u=URL.createObjectURL(file);try{const im=new Image;im.src=u;await im.decode();const k=Math.min(1,720/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,im.naturalWidth*k|0);c.height=Math.max(1,im.naturalHeight*k|0);c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,c.width,c.height);
  const src=pack(c),r=cutout(c);if(!dlg.open)return;S.up={src,r:c.height/c.width,...r};S.cut=true;S.art=-1;fit();draw(1);pick();say(r.cut?'배경을 지우고 그림만 넣었어요.':'내 그림을 넣었어요.')}catch{say('이 그림은 열 수 없어요. JPG나 PNG 그림을 골라 주세요.')}finally{URL.revokeObjectURL(u)}}
const size=()=>{const u=S.up;return S.art<0&&S.mode==='one'&&u.r?Math.max(35,Math.min(74,80/(u.cut&&S.cut?u.cr:u.r))):74};
function fit(){const s=art().kind==='s';if(art().cray){S.mode='full';S.x=S.y=50;S.s=74;S.pal=SPINES.find(p=>p[2]===art().a)||S.pal;return}if(S.pal[1]===CREAM)S.pal=PALS[1];S.mode=s?'one':'win';S.x=50;S.y=s?41:50;S.s=size()}
function say(t){const m=q('.nc-msg');m.textContent=t;m.hidden=false;clearTimeout(mt);mt=setTimeout(()=>m.hidden=true,2600)}
/* 그리기 */
function stage(pop){const st=q('.nc-stage');st.className='nc-stage'+(S.step===2?'':(art().cray?'':' nc-drag'));st.innerHTML=S.step===2?inside():cur(pop?'nc-pop':'');dlg.style.cssText=vars(theme(S.pal[1],S.pal[2]),fontOf(S.font))+(art().cray?';'+crayVars(S.pal[2]):'')}
const thumb=(p,k,i,on)=>`<button type="button" class="nc-pal" data-${k}="${i}" aria-pressed="${on}">${book({c:{...custom(),mode:'one',x:50,y:50,s:66,c:p[1],a:p[2]},src:urlOf(art().src),cls:on?'nc-on':''})}${esc(p[0])}</button>`;
const samePal=p=>p[1]===S.pal[1]&&p[2]===S.pal[2];
function tray(){const t=theme(S.pal[1],S.pal[2]),body=q('.nc-body'),same=body.dataset.s===String(S.step),keep=same?[...body.querySelectorAll('.nc-row')].map(r=>r.scrollLeft):[],top=same?body.scrollTop:0;
  q('.nc-idx').innerHTML=['그림','색','속지','완성'].map((x,i)=>{const c=t.tabs[i+1];return`<button type="button" role="tab" data-step="${i}" aria-selected="${i===S.step}" style="background:${c};color:${onc(c)}">${x}</button>`}).join('');
  const pic=(a,i)=>`<button type="button" class="nc-pic ${S.art===i?'nc-on':''}" data-art="${i}" aria-pressed="${S.art===i}" aria-label="${esc(a.name||'내 그림')}"><img alt="" class="${a.kind==='s'?'nc-st':'nc-ph'}" src="${urlOf(a.src)}"></button>`;let h='';
  if(S.step===0){const own=pane==='mine',cray=ART.map((a,i)=>a.cray?pic(a,i):'').join('');h=(cray?`<div class="nc-seg">${[['mine','내 그림'],['cray','크레파스 그림']].map(([k,n])=>`<button type="button" data-pane="${k}" aria-pressed="${pane===k}">${n}</button>`).join('')}</div>`:'')+(cray&&!own?`<div class="nc-row nc-crays">${cray}</div>`:`<div class="nc-row"><label class="nc-pic nc-add"><input type="file" accept="image/*"><svg class="nc-i"><path d="M11 4v14M4 11h14"/></svg><span>내 그림<br>넣기</span></label>${S.up?pic({name:'',kind:'s',src:S.up.cut&&S.cut?S.up.cut:S.up.src},-1):''}${ART.map((a,i)=>a.cray?'':pic(a,i)).join('')}</div>`+(art().cray?'':`<div class="nc-modes">${MODES.map(([k,n,d])=>`<button type="button" data-mode="${k}" class="${S.mode===k?'nc-on':''}" aria-pressed="${S.mode===k}"><svg class="nc-i"><path d="${d}"${k==='pat'?' stroke-width="4"':''}/></svg>${n}</button>`).join('')}</div><div class="nc-siz"><label for="nc-size">크기</label><input id="nc-size" type="range" min="35" max="130" value="${S.s}">${S.art<0&&S.up.cut?`<button type="button" data-cut>${S.cut?'배경 살리기':'배경 지우기'}</button>`:''}</div>`))}
  if(S.step===1&&art().cray)h=`<p class="nc-lb">책등 색</p><div class="nc-row nc-pals">${SPINES.map((p,i)=>thumb(p,'spine',i,samePal(p))).join('')}</div>`;
  else if(S.step===1){const mine=PALS.some(samePal)||auto.some(samePal)?[]:[S.pal];h=(auto.length?`<p class="nc-lb">그림에서 뽑은 색</p><div class="nc-row">${auto.map((p,i)=>thumb(p,'auto',i,samePal(p))).join('')}${mine.map(p=>thumb([p[0]||'지금 색',p[1],p[2]],'mine',0,true)).join('')}</div>`:'')+`<p class="nc-lb">색 조합</p><div class="nc-row nc-pals">${PALS.map((p,i)=>thumb(p,'pal',i,samePal(p))).join('')}</div>`}
  if(S.step===2){const g={ruled:'repeating-linear-gradient(transparent 0 10px,var(--nc-ld) 10px 11px)',grid:'repeating-linear-gradient(transparent 0 9px,var(--nc-l) 9px 10px),repeating-linear-gradient(90deg,transparent 0 9px,var(--nc-l) 9px 10px)',dot:'radial-gradient(circle,var(--nc-deep) 1px,transparent 1.4px) 0 0/10px 10px',plain:'none',corn:'linear-gradient(var(--nc-deep),var(--nc-deep)) 0 46px/100% 2px no-repeat,linear-gradient(var(--nc-deep),var(--nc-deep)) 20px 0/2px 46px no-repeat',voca:'linear-gradient(var(--nc-deep),var(--nc-deep)) 50% 0/2px 100% no-repeat,repeating-linear-gradient(transparent 0 14px,var(--nc-ld) 14px 15px)'};
    h=`<p class="nc-lb">속지</p><div class="nc-row">${PAPERS.map(([k,n])=>`<button type="button" class="nc-pap" data-paper="${k}" aria-pressed="${S.paper===k}"><i class="${S.paper===k?'nc-on':''}" style="background:${g[k]}"></i>${n}</button>`).join('')}</div><p class="nc-lb">글씨체</p><div class="nc-row">${FONTS.map(f=>`<button type="button" class="nc-fon ${S.font===f[0]?'nc-on':''}" data-font="${f[0]}" aria-pressed="${S.font===f[0]}" style="font-family:'${f[2]}';font-weight:${f[3]};font-size:${20*Math.min(f[4],1.3)}px">${f[1]}</button>`).join('')}</div>`}
  if(S.step===3){const ex=A.exam();h=`<label class="nc-name"><span>공책 이름</span><input id="nc-name" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(S.name)}" placeholder="예: 토익"></label>${ex?`<label class="nc-exam${ex.value?' nc-set':''}"><span>시험 보는 날 (있으면)</span><input id="nc-exam" type="date" min="${esc(ex.min)}" value="${esc(ex.value)}"></label>`:''}<div class="nc-mix"><button type="button" data-step="0"><i><img alt="" src="${urlOf(art().src)}"></i>그림</button><button type="button" data-step="1"><i style="background:linear-gradient(90deg,${t.a} 32%,${t.c} 32%)"></i>${esc(S.pal[0]||'색')}</button><button type="button" data-step="2"><i>${PAPERS.find(p=>p[0]===S.paper)[1]}</i>속지</button><button type="button" data-step="2"><i style="font-family:var(--nc-f);font-weight:var(--nc-fw)">가나</i>글씨체</button></div>`}
  body.innerHTML=h;body.dataset.s=S.step;body.scrollTop=top;body.querySelectorAll('.nc-row').forEach((r,i)=>r.scrollLeft=keep[i]||0);
  q('[data-next]').textContent=['색 고르기','속지 고르기','이름 짓기',subject?'이대로 바꾸기':'이 조합으로 완성하기'][S.step];q('[data-back] span').textContent=S.step?'이전':'닫기'}
function draw(pop){view='edit';q('.nc-app').className='nc-app';q('.nc-fin').hidden=true;stage(pop);tray()}
async function done(){
  const name=S.name.trim();if(!name){say('공책 이름을 적어 주세요.');q('#nc-name').focus();return}
  if(!subject&&A.has(name)){say('같은 이름의 공책이 있어요.');q('#nc-name').focus();return}
  if(busy)return;busy=true;q('[data-next]').disabled=true;
  try{const key=subject||name,src=art().src,old=pics.get(key),kept=await putPic(key,src);
    const c=custom();if(!A.finish({name,custom:c,color:c.c,paper:S.paper,interior:S.touched||!subject?fontOf(S.font)[6]:S.interior})){old?await putPic(key,old):await dropPic(key);say(A.error()||'저장하지 못했어요. 다시 눌러 주세요.');return}
    const made=!subject;subject=key;view='done';q('.nc-app').className='nc-app nc-done';q('.nc-stage').className='nc-stage';q('.nc-stage').innerHTML=cur('nc-make');
    const f=q('.nc-fin');f.className='nc-fin nc-make';f.hidden=false;f.innerHTML=`<h2>${esc(name)} 공책 ${made?'완성':'새 단장'}</h2><div><button type="button" class="nc-alt" data-again>다시 꾸미기</button><button type="button" class="nc-go" data-open>공책 펼치기</button></div>`;
    if(!kept)say('그림을 이 기기에 저장하지 못했어요. 앱을 다시 열면 그림이 빠질 수 있어요.');
  }finally{busy=false;const n=q('[data-next]');if(n)n.disabled=false}}
function close(){if(!dlg?.open)return;pts.clear();dlg.close()}
function build(){dlg=document.createElement('dialog');dlg.className='nc';dlg.id='nc-dialog';dlg.setAttribute('aria-label','공책 꾸미기');
  dlg.innerHTML='<div class="nc-app"><div class="nc-top"><button type="button" data-back><svg class="nc-i"><path d="M14 5l-7 6 7 6"/></svg><span></span></button><button type="button" data-mixit><svg class="nc-i"><path d="M3 6h3c5 0 6 10 11 10h2M3 16h3c2 0 3-1 4-3M13 8c1-1 2-2 4-2h2M17 3l3 3-3 3M17 13l3 3-3 3"/></svg>섞어 보기</button></div><div class="nc-stage"></div><div class="nc-tray"><div class="nc-idx" role="tablist" aria-label="꾸미는 순서"></div><div class="nc-body"></div><div class="nc-foot"><button type="button" class="nc-go" data-next></button></div></div><div class="nc-fin" hidden></div><div class="nc-msg" role="status" hidden></div></div>';
  document.body.append(dlg);
  dlg.addEventListener('cancel',e=>{e.preventDefault();if(view==='edit'&&S.step){S.step--;draw()}else close()});
  dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.step){S.step=+d.step;draw()}else if('back'in d){if(S.step){S.step--;draw()}else close()}
    else if('next'in d){if(S.step<3){S.step++;draw()}else void done()}
    else if('mixit'in d){const R=n=>Math.random()*n|0;S.art=R(ART.length);fit();pane=art().cray?'cray':'mine';if(!art().cray)S.mode=(art().kind==='s'?['one','one','pat','win']:['win','win','full','one'])[R(4)];S.pal=art().cray?SPINES[R(SPINES.length)]:PALS[R(PALS.length)];S.paper=PAPERS[R(6)][0];S.font=FONTS[R(6)][0];S.touched=true;draw(1);pick()}
    else if(d.art){S.art=+d.art;fit();draw(1);pick()}else if(d.mode){S.mode=d.mode;S.x=50;S.y=d.mode==='one'?41:50;S.s=size();draw(1)}
    else if('cut'in d){S.cut=!S.cut;fit();draw(1);pick()}else if(d.pane){pane=d.pane;tray()}else if(d.spine){S.pal=SPINES[+d.spine];draw(1)}else if(d.pal){S.pal=PALS[+d.pal];draw(1)}else if(d.auto){S.pal=auto[+d.auto];draw(1)}
    else if(d.paper){S.paper=d.paper;draw()}else if(d.font){S.font=d.font;S.touched=true;draw()}
    else if('again'in d){A.reopen(subject);dlg.close();dlg.showModal();S.step=0;draw()}
    else if('open'in d){b.disabled=true;q('.nc-bk').className='nc-bk nc-turn';dlg.classList.add('nc-out');setTimeout(()=>{dlg.classList.remove('nc-out');close()},matchMedia('(prefers-reduced-motion:reduce)').matches?0:620)}});
  dlg.addEventListener('change',e=>{if(e.target.type==='file')void load(e.target.files[0])});
  dlg.addEventListener('input',e=>{const t=e.target;if(t.id==='nc-size'){S.s=+t.value;stage()}else if(t.id==='nc-name'){S.name=t.value;stage()}else if(t.id==='nc-exam'){A.exam(t.value);t.parentNode.classList.toggle('nc-set',!!t.value)}});
  dlg.addEventListener('keydown',e=>{if(e.target.id==='nc-name'&&e.key==='Enter'&&!e.isComposing)e.target.blur()});
  // 키보드가 올라오면 보이는 높이에 맞춘다
  const vv=window.visualViewport;vv?.addEventListener('resize',()=>{if(dlg.open)q('.nc-app').style.height=vv.height<innerHeight-80?vv.height+'px':''});
  /* 표지 위에서 끌어 옮기고 두 손가락으로 크기 바꾸기 */
  const st=q('.nc-stage'),z=v=>Math.max(0,Math.min(100,v));
  st.addEventListener('pointerdown',e=>{if(view!=='edit'||S.step===2||S.mode==='pat'||art().cray)return;pts.set(e.pointerId,[e.clientX,e.clientY]);try{st.setPointerCapture(e.pointerId)}catch{}gap=0});
  st.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const r=q('.nc-stage .nc-ar').getBoundingClientRect();
    if(pts.size===1){const k=S.mode==='one'?1:-1;S.x=z(S.x+k*(e.clientX-p[0])/r.width*100);S.y=z(S.y+k*(e.clientY-p[1])/r.height*100)}pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2){const[a,b]=[...pts.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)S.s=Math.max(35,Math.min(130,S.s*g/gap));gap=g;const i=q('#nc-size');if(i)i.value=S.s}stage()});
  for(const x of['pointerup','pointercancel'])st.addEventListener(x,e=>{pts.delete(e.pointerId);gap=0})}
let artJob;const loadArt=()=>artJob||=new Promise(ok=>{const s=document.createElement('script');s.src='noah-cover-art.js';s.onload=()=>ok(window.NOAH_COVER_ART);s.onerror=()=>{artJob=null;s.remove();ok(null)};document.head.append(s)});
/* bridge={has,finish,error,exam,reopen}, v=지금 디자인, name=고칠 공책(새로 만들 때는 빈 글자) */
async function open(bridge,v,name=''){
  A=bridge;subject=name;auto=[];if(!dlg)build();const c=v.custom;
  S={step:0,art:0,mode:'one',x:50,y:41,s:74,pal:PALS[1],font:'clean',paper:v.paper||'ruled',interior:v.interior,name:v.name||name,up:null,cut:true,touched:false};
  if(c){Object.assign(S,{mode:c.mode,x:c.x,y:c.y,s:c.s,pal:[c.p,c.c,c.a],font:c.font});const src=pics.get(name);if(src){S.art=ART.findIndex(a=>a.src===src);if(S.art<0)S.up={src,alpha:c.kind==='s',cray:c.cray}}}
  pane=c?.cray?'cray':'mine';
  loadFonts(FONTS.map(f=>f[2]));draw();dlg.showModal();void pick();
  const more=await loadArt();if(!Array.isArray(more)||ART===more)return;
  const now=S.art>=0?ART[S.art].name:'';ART=more;if(now)S.art=Math.max(0,ART.findIndex(a=>a.name===now));else{const i=ART.findIndex(a=>a.src===S.up?.src);if(i>=0){S.art=i;S.up=null}}if(dlg.open&&view==='edit')tray()}
/* 공책 만들기와 표지 설정 화면에 넣는 입구 */
function entry(host,v,name,start,plain){host.classList.toggle('nc-has',!!v.custom);
  const b=document.createElement(name?'div':'button');b.className='nc-entry'+(name?' nc-edit':'');if(!name)b.type='button';
  const mini=[['고양이','#fbe9a0','#3f74dd'],['곰','#ffc4d3','#e2335a']].map(([n,c,a])=>book({c:{mode:'one',x:50,y:50,s:74,c,a,font:'clean',kind:'s'},src:urlOf(SAMPLE.find(x=>x.name===n).src)})).join('');
  const CRAY='data:image/webp;base64,UklGRiwEAABXRUJQVlA4ICAEAADwEwCdASpgAJEAPpVInkulpCKhpXM56LASiWUA1HHJyZbcPnivQ9vEu8p5FiRn3xGeUQI4FcBKrMfHoQ561Q8gX5ymJMw2yw7y0QqzI/zJDWJJWShQx2VIUBMQnpVNQF8v0DcRf1Ez3M3IKcbvwe+BNtJKNX9vuTHUrBUOGlN2TCS0V0t2gIu1IlmPj13vd6rEyMaKNca/Wgqob0212yzeiI079rGKcjAA/vmzjo6Zqwb3Y5C1ege2nDBS7n4H3pEchUJNBr4bexXWhrn5R3tWf+U3aMqR/d+eWWTSacthx/GLkPYAuqMyF9Ib2fR0faEUV6wTouV3PRMP/1gPz4S1C54PkH8lcFaqNpVcVHTFc0KfEsfadgT/AVsWvz97plo51OdN8Zfi6BqacKfgLQ3v9tffsMNr1zUxghPnshgq/rcfs2xo5hsAbF3fggPwfQXQqBfBjQ9iBYjpbZzvA2bx87OMy6Dt1iYlwtZpUKuguEOT7aF5BhhL8VqaoUm8W1JGggirbKEWBaJ4t4aw6Q3YVlZ1v63ddy3/tC1/XjGh15dvMaXIHcVDnjFiEUCLsrhfACrj2+HULCikmK5lUzuCvjMKvadTo/Xn+PWz8jUcHuPMM06eAUUYAt13dkpoy03h2jzbl1IX/ngb02J8fXTlNdlLRQsJK9Bng1FnHCzg+aJ0mTw2l+4ogCsmjP3EiOnOzhNaIRuJh2PyU/ovYu09m3SPizcDhZ517ullUl5pgaCq1vH9Hz+D7/ZODkluyNDEGxkeNy6a7Eoce6w6+HuU2YX1NubyscvCe3JVXo4DPZH+TkjpwkSGwCm4xOgYcmSLgZsZ4qksXtyJNaXkga2exIoaCGqCDbuwwqJWWmv/zlfoQ8j6+3Y0UUAcuN9Fb53l5sjEa6UaaNiyzPq7vjUwxz8chWMk4z4UgaVgAZSTJ75QSnHS7Ymk+qdPWeOoROssvh7SOOb0vY9dh+e5dGIxTH/RJG78On979gqX/wbI0E5IZQai9qI2AWS7ZkVe43RRzGl68hwbXcVAMZQphu6CfphIOA+tgrFXuhHj+R9iaddOlNvHN2bl58ZPtnXQZ/ey6BObCbaGU4vsOf0bKLSeSSYA/rRtmSnJlTq+xYYc+wmPX9Yv4HcY76S6TIDZj4+xHCTWEnLZhTvfpt6A05ws+858zAgu/tegh/Mhp5Wwh6vqZyXCu1mWyd5vCwtRbyL1uLNfghjG+D4YDQr6cYDN6Mv1le6QIQhqxSdfifJiy3hyiy/pfP7ugX6i1Hd3/rFfOelGnHwtEs17NXlN9FKPVgLEUhCp6LOycz7qIsr4zmGhRsduuS8Mc7uxvYmhEj28qNKmK+rtoB6uIk/mXnV1mQuTTL2R8GskNEtEcMMB5HoGufdz+eIHKNpZeVpZAAA=';
  const go='<svg class="nc-i" aria-hidden="true"><path d="M8 5l7 6-7 6"/></svg>';
  if(!name){b.innerHTML='<span aria-hidden="true">'+mini+book({c:{mode:'full',x:50,y:50,s:74,c:CREAM,a:'#2f4f9e',font:'clean',kind:'p',cray:1},src:CRAY})+'</span><span><b>그림으로 꾸미기</b><small>내 그림 · 크레파스</small></span>'+go;b.addEventListener('click',start);host.querySelector('.nw-head').after(b);return}
  const s=document.createElement('button');s.type='button';s.className='nc-start';s.innerHTML='<b>'+(v.custom?'꾸민 표지 고치기':'그림으로 꾸미기')+'</b>';s.addEventListener('click',start);b.append(s);
  if(v.custom){const p=document.createElement('button');p.type='button';p.className='nc-plain';p.textContent='기본 표지로';p.addEventListener('click',plain);b.append(p)}
  host.querySelector('.na-dialog-head').after(b)}
window.NoahCover={clean,cover,paint,open,entry,ready,movePic,dropPic,theme,cutout,crayArt,asCray,crays:()=>crays};
})();
