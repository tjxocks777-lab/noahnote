(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahStudioCore=api;})(globalThis,()=>{
 'use strict';
 const arr=x=>Array.isArray(x)?x:[],norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(),words=x=>norm(x).split(' ').filter(x=>x.length>1),key=x=>norm(x).replace(/ /g,''),cut=(s,n)=>String(s??'').trim().slice(0,n),id=x=>String(x?.id??'');
 function bank(books){return Object.entries(books||{}).flatMap(([book,b])=>[['note',b.notes],['question',b.questions]].flatMap(([type,items])=>arr(items).filter(x=>x&&x.id!=null).map(x=>({book,type,id:id(x),title:cut(x.title||x.question,240),part:cut(x.part,120),text:cut([x.content,x.question,x.answer,typeof x.explanation==='string'?x.explanation:'',...Object.values(x.choices||{})].filter(Boolean).join('\n'),1600),tags:arr(x.studioTags)}))));}
 function similar(a,b){const x=key(a),y=key(b);if(!x||!y)return 0;if(x===y)return 1;if(x.length<5||y.length<5)return 0;const grams=s=>new Set(Array.from({length:s.length-2},(_,i)=>s.slice(i,i+3)));const A=grams(x),B=grams(y);return 2*[...A].filter(v=>B.has(v)).length/(A.size+B.size);}
 function duplicates(qs,limit=100){const list=arr(qs).filter(q=>q?.question),out=[],buckets=new Map(),exact=new Map();for(const q of list){const k=key(q.question);if(!k)continue;const old=exact.get(k);if(old&&out.length<limit)out.push({a:old,b:q,score:1});else exact.set(k,q);const tokens=[...new Set(words(q.question))].slice(0,6);const candidates=new Set(tokens.flatMap(t=>(buckets.get(t)||[]).slice(-40)));for(const p of candidates){if(out.length>=limit)break;if(key(p.question)===k)continue;const score=similar(q.question,p.question);if(score>=.78)out.push({a:p,b:q,score});}for(const t of tokens){const a=buckets.get(t)||[];a.push(q);if(a.length>80)a.shift();buckets.set(t,a);}if(out.length>=limit)break;}return out;}
 function tags(item){const fromPart=String(item.part||'').split(/[/>·:]/).map(x=>x.trim()).filter(Boolean);const ts=words([item.question,item.title,item.content,item.answer].join(' ')).filter(x=>x.length>=3&&!['the','and','for','with','that','this','에서','대한','입니다','한다','있는'].includes(x));const count=new Map();for(const t of ts)count.set(t,(count.get(t)||0)+1);return [...new Set([...fromPart,...[...count].sort((a,b)=>b[1]-a[1]).map(x=>x[0])])].slice(0,6);}
 function candidates(items,query,max=60){const ws=words(query);return arr(items).map((x,i)=>({x,i,score:ws.reduce((s,w)=>s+(norm(x.title+' '+x.part+' '+x.text+' '+x.tags.join(' ')).includes(w)?1:0),0)})).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,max).map(r=>r.x);}
 // Local retrieval over all live notebooks. No persisted index or external embeddings.
 // Keep full searchable text for stale-result checks, but only rank bounded text chunks.
 const semanticText=x=>typeof x==='string'?x:'';
 function semanticFields(x){return [semanticText(x.title||x.question),semanticText(x.part),semanticText(x.content),semanticText(x.question),semanticText(x.answer),semanticText(x.exp?.text),semanticText(x.explanation),...Object.values(x.choices&&typeof x.choices==='object'?x.choices:{}).map(semanticText),...arr(x.studioTags).map(semanticText)];}
 function semanticSnapshot(x){return JSON.stringify([semanticFields(x),Object.entries(x.choices&&typeof x.choices==='object'?x.choices:{}),x.type]);}
 function semanticIdentity(ref){return JSON.stringify([ref.book,ref.type,ref.id]);}
 function semanticCurrent(books,ref){
   if(!ref||!books||!Object.hasOwn(books,ref.book)||!['note','question'].includes(ref.type))return false;
   const matches=arr(books[ref.book]?.[ref.type==='note'?'notes':'questions']).filter(x=>x&&x.id!=null&&id(x)===ref.id);
   return matches.length===1&&semanticSnapshot(matches[0])===ref.snapshot;
 }
 function semanticMatch(hay,compact,term){
   if(!term)return false;
   if(/[가-힣]/u.test(term))return compact.includes(term.replace(/ /g,''));
   // Latin abbreviations are whole tokens, never substrings such as CT in actor.
   let pos=hay.indexOf(term);
   while(pos>=0){if(!/[a-z0-9]/i.test(hay[pos-1]||'')&&!/[a-z0-9]/i.test(hay[pos+term.length]||''))return true;pos=hay.indexOf(term,pos+1);}
   return false;
 }
 function semanticCandidates(books,input,pro,max=60){
   const query=norm(input);if(!query||!pro?.queryTerms||!pro?.termAliases)return [];
   const terms=pro.queryTerms(query).slice(0,12).map(t=>({exact:norm(t),aliases:[...new Set(pro.termAliases(t).map(norm))].filter(Boolean)}));
   if(!terms.length)return [];
   const evidence=(text)=>{const hay=norm(text),compact=hay.replace(/ /g,'');return terms.map(t=>semanticMatch(hay,compact,t.exact)?3:t.aliases.some(a=>semanticMatch(hay,compact,a))?2:0);};
   const score=a=>a.reduce((sum,n)=>sum+n,0),results=[];
   for(const [book,b] of Object.entries(books||{}))for(const [type,items] of [['note',b?.notes],['question',b?.questions]]){
     const counts=new Map();for(const x of arr(items))if(x&&x.id!=null)counts.set(id(x),(counts.get(id(x))||0)+1);
     for(const x of arr(items)){
       if(!x||x.id==null||counts.get(id(x))!==1)continue;
       const fields=semanticFields(x),head=evidence(fields[0]),unit=evidence(fields[1]+' '+book),all=head.map((n,i)=>Math.max(n,unit[i]));
       let best='',bestScore=0;
       for(const field of fields.slice(2)){
         const text=field.slice(0,100000); // existing note limit is 50,000; bound imported extremes
         for(let start=0;start<text.length;start+=400){
           const chunk=text.slice(start,start+500),hits=evidence(chunk),rank=score(hits);
           hits.forEach((n,i)=>all[i]=Math.max(all[i],n));
           if(rank>bestScore){bestScore=rank;best=chunk;}
         }
       }
       const coverage=all.filter(Boolean).length;if(!coverage)continue;
       const rank=coverage*100+score(all)*5+score(head)*4+score(unit)*2+bestScore;
       results.push({book,type,id:id(x),title:cut(fields[0],240),part:cut(fields[1],120),snippet:best||cut(fields.slice(2).filter(Boolean).join('\n'),500),source:x,rank});
     }
   }
   const limit=Number.isSafeInteger(max)?Math.max(0,Math.min(60,max)):60;
   return results.sort((a,b)=>b.rank-a.rank).slice(0,limit).map(({source,...ref})=>({...ref,snapshot:semanticSnapshot(source)}));
 }
 function semanticHits(response,rows,books,max=15){
   if(!Array.isArray(response?.matches))return null;
   const hits=[],seen=new Set();
   for(const match of response.matches){
     if(!match||!Number.isInteger(match.index)||match.index<0||match.index>=rows.length||typeof match.reason!=='string'||!match.reason.trim())continue;
     const ref=rows[match.index],k=semanticIdentity(ref);if(seen.has(k)||!semanticCurrent(books,ref))continue;
     seen.add(k);hits.push({ref,reason:cut(match.reason,600)});if(hits.length>=max)break;
   }
   return hits;
 }
 // Capture exact current source; duplicate IDs and missing/empty materials are excluded.
 function sourceCatalog(books){
   const result=[];
   for(const [book,b] of Object.entries(books||{}))for(const [type,items] of [['note',b?.notes],['question',b?.questions]]){
     const count=new Map();for(const x of arr(items))if(x&&x.id!=null)count.set(id(x),(count.get(id(x))||0)+1);
     for(const x of arr(items)){if(!x||x.id==null||count.get(id(x))!==1)continue;
       const title=cut(x.title||x.question,240),text=cut(type==='note'?x.content:[x.question,x.answer,x.exp?.text||x.explanation,...Object.values(x.choices||{})].filter(Boolean).join('\n'),12000);
       if(!title||!text)continue;
       result.push({book,type,id:id(x),title,part:cut(x.part,120),text,snapshot:semanticSnapshot(x)});
     }
   }return result;
 }
 function sourcePayload(ref,index){return {index,title:ref.title,book:ref.book,part:ref.part,text:ref.text};}
 const strictText=(x,n)=>typeof x==='string'&&x.trim()&&x.length<=n?x.trim():'';
 function textbookReport(raw,sources){
   if(!Array.isArray(raw?.sections)||!raw.sections.length||raw.sections.length>8)throw Error('교재 응답 형식을 확인해 주세요.');
   const title=strictText(raw.title,180);if(!title)throw Error('교재 제목이 없어요.');
   const sections=raw.sections.map(r=>{
     const heading=strictText(r?.heading,180),content=strictText(r?.content,4000),quiz=strictText(r?.question,500),answer=strictText(r?.answer,1000);
     if(!heading||!content||!quiz||!answer||!Array.isArray(r.sources)||!r.sources.length||r.sources.some(i=>!Number.isInteger(i)||i<0||i>=sources.length))throw Error('교재의 출처 또는 확인 문제를 검토할 수 없어요.');
     return {heading,content,question:quiz,answer,sources:[...new Set(r.sources)]};
   });return {title,sections};
 }
 // Send only selected text excerpts, with local exact-quotation verification.
 function qaSources(refs,query){
   if(!Array.isArray(refs)||refs.length<1||refs.length>8||typeof query!=='string'||!query.trim()||query.length>500)throw Error('질문과 자료를 확인해 주세요.');
   const terms=words(query).slice(0,16);
   return refs.map((ref,index)=>{
     const text=typeof ref.text==='string'?ref.text:'';
     if(!text.trim())throw Error('원문이 없어요.');
     let best=text.slice(0,3600),rank=-1;
     for(let start=0;start<text.length;start+=1800){
       const chunk=text.slice(start,start+3600),n=norm(chunk),score=terms.reduce((sum,t)=>sum+(n.includes(t)?1:0),0);
       if(score>rank){best=chunk;rank=score;}
     }
     return {index,title:ref.title,text:best};
   });
 }
 function qaReport(raw,sources){
   if(!raw||!['supported','insufficient'].includes(raw.status)||!Array.isArray(raw.citations))throw Error('질의응답 형식을 확인할 수 없어요.');
   if(raw.status==='insufficient')return {status:'insufficient',answer:'선택한 자료에서 충분한 근거를 찾지 못했어요.',citations:[]};
   const answer=strictText(raw.answer,4000);
   if(!answer||raw.citations.length<1||raw.citations.length>8)throw Error('답변의 원문 근거를 확인할 수 없어요.');
   const seen=new Set(),citations=raw.citations.map(c=>{
     const quote=strictText(c?.quote,500),index=c?.index;
     if(!Number.isInteger(index)||index<0||index>=sources.length||quote.length<3||!sources[index].text.includes(quote))throw Error('인용문이 전송된 원문과 일치하지 않아요.');
     const k=JSON.stringify([index,quote]);if(seen.has(k))throw Error('중복 인용문이에요.');seen.add(k);
     return {index,quote};
   });
   return {status:'supported',answer,citations};
 }
 function verifyReport(raw){
   const verdict=raw?.verdict,reason=strictText(raw?.reason,3000),proposal=strictText(raw?.proposal,4000);
   if(!['consistent','conflict','uncertain'].includes(verdict)||!reason)throw Error('해설 검토 결과를 읽지 못했어요.');
   return {verdict,reason,proposal};
 }
 function matchAnswer(input,q){
   const clean=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ');
   const answer=clean(q?.answer),given=clean(input);if(!given||!answer)return 'unknown';
   if(given===answer||q?.choices&&given===clean(q.choices[q.answer]))return 'match';
   return 'review';
 }
 function difficultyRecorded(q,t){
   const dates=new Map();for(const r of arr(q?.recall)){if(!Array.isArray(r)||typeof r[0]!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r[0])||!Number.isFinite(Date.parse(r[0]))||new Date(r[0]).toISOString().slice(0,10)!==r[0]||r[0]>t||![0,1,true,false].includes(r[1]))continue;dates.set(r[0],Math.min(dates.get(r[0])??1,Number(r[1])));}
   const last=[...dates].sort(([a],[b])=>a.localeCompare(b)).slice(-6);if(last.length<2)return 'unknown';
   const miss=last.filter(r=>!r[1]).length/last.length;return miss>=.5?'hard':miss===0?'easy':'medium';
 }
 function csv(text){
  text=String(text??'').replace(/^\ufeff/,'');if(text.length>12*1024*1024)throw Error('가져올 내용이 너무 커요. 파일을 나눠 주세요.');
  // Detect a separator only outside quoted header fields, including multiline headers.
  let quoted=false,atStart=true,tabs=0;
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"')i++;else if(c==='"')quoted=false;continue;}
   if(c==='"'&&atStart){quoted=true;atStart=false;continue;}if(c==='\n'||c==='\r')break;
   if(c==='\t'){tabs++;atStart=true;}else if(c===','){atStart=true;}else atStart=false;
  }
  const delim=tabs?'\t':',';let rows=[],row=[],v='',quote=false,closed=false;
  const finishField=()=>{row.push(v);v='';closed=false;};const finishRow=()=>{finishField();if(row.some(x=>x.trim()))rows.push(row);row=[];};
  for(let i=0;i<text.length;i++){const c=text[i];
   if(quote){if(c==='"'&&text[i+1]==='"'){v+='"';i++;}else if(c==='"'){quote=false;closed=true;}else v+=c;continue;}
   if(c===delim){finishField();continue;}if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;finishRow();continue;}
   if(closed){if(c===' ')continue;throw Error('CSV 따옴표 뒤 형식이 올바르지 않아요.');}
   if(c==='"'&&v===''){quote=true;continue;}v+=c;
  }
  if(quote)throw Error('따옴표가 닫히지 않은 CSV입니다.');if(v||closed||row.length)finishRow();return rows;
 }
 function importRows(text){const rows=csv(text);if(rows.length<2)throw Error('제목 행과 자료가 필요합니다.');const h=rows.shift().map(norm),aliases={question:['question','문제','단어','term','질문'],answer:['answer','정답','뜻','meaning','답'],part:['part','단원','분류','과목'],explanation:['explanation','해설','설명'],A:['a','보기 a','보기a'],B:['b','보기 b','보기b'],C:['c','보기 c','보기c'],D:['d','보기 d','보기d']};const ix=Object.fromEntries(Object.entries(aliases).map(([k,a])=>{const hits=h.map((s,i)=>a.includes(s)?i:-1).filter(i=>i>=0);if(hits.length>1)throw Error('같은 의미의 열이 중복돼요: '+k);return [k,hits[0]??-1];}));if(ix.question<0||ix.answer<0)throw Error('question/answer 또는 문제/정답 열이 필요합니다.');let errors=0;const items=[];for(const r of rows.slice(0,5000)){const g=k=>String(r[ix[k]]??'').trim();if(Object.keys(ix).some(k=>g(k).length>(k==='question'||k==='explanation'?4000:1000))){errors++;continue;}const q=g('question'),a=g('answer'),opts=Object.fromEntries([...'ABCD'].map(k=>[k,g(k)])),has=Object.values(opts).some(Boolean);if(!q||!a||(has&&(!Object.values(opts).every(Boolean)||!['A','B','C','D'].includes(a.toUpperCase())||new Set(Object.values(opts).map(norm)).size!==4))){errors++;continue;}items.push({question:q,answer:has?a.toUpperCase():a,choices:has?opts:null,part:g('part')||'가져온 자료',explanation:g('explanation'),type:has?'quiz':'memo'});}return {items,errors,skipped:Math.max(0,rows.length-5000)};}
 function difficulty(q){const l=arr(q.recall).slice(-6);if(!l.length)return 'unknown';const miss=l.filter(x=>!x[1]).length/l.length;return miss>=.5?'hard':miss===0&&l.length>=2?'easy':'medium';}
 function quizPool(qs,config,random=Math.random){const valid=arr(qs).filter(q=>q?.question&&q.choices&&[...'ABCD'].every(k=>String(q.choices[k]||'').trim())&&[...'ABCD'].includes(String(q.answer).toUpperCase()));const filtered=valid.filter(q=>config.level==='all'||difficulty(q)===config.level);const selected=[],used=new Set();for(const [part,count] of Object.entries(config.parts||{})){const pool=filtered.filter(q=>(q.part||'기타')===part&&!used.has(q.id));const sorted=pool.map(q=>[random(),q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);const n=Math.max(0,Math.min(200,Math.floor(Number(count)||0)));if(sorted.length<n)throw Error(part+' 단원에 '+n+'문제가 부족합니다. (가능 '+sorted.length+')');for(const q of sorted.slice(0,n)){selected.push(q);used.add(q.id);}}if(selected.length>200)throw Error('최대 200문제까지 가능합니다.');return selected.map(q=>[random(),q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);}
 function workload(minutes,energy,due,fresh,avgSeconds=60){const factor={low:.6,normal:1,high:1.2}[energy]||1;const slots=Math.max(0,Math.min(500,Math.floor(Math.max(0,Number(minutes)||0)*60/Math.max(15,Number(avgSeconds)||60)*factor)));const review=Math.min(Math.max(0,due),slots),newCount=Math.min(Math.max(0,fresh),Math.max(0,slots-review));return {slots,review,newCount};}
 function snapshotDiff(current,saved){const out=[];for(const [book,b] of Object.entries(saved||{})){const c=current?.[book];for(const type of ['questions','notes']){const by=new Map(arr(c?.[type]).map(x=>[id(x),x]));for(const x of arr(b?.[type])){if(!x||!id(x))continue;const old=by.get(id(x));if(!old||JSON.stringify(old)!==JSON.stringify(x))out.push({book,type,id:id(x),title:cut(x.title||x.question,160),status:old?'changed':'missing',item:x});}}}return out;}
 function formula(kind,a,b){a=cut(a,100);b=cut(b,100);if(!a||(['fraction','power','subscript'].includes(kind)&&!b))throw Error('수식 값을 입력하세요.');return {fraction:'('+a+') / ('+b+')',power:'('+a+')^('+b+')',sqrt:'√('+a+')',subscript:a+'_('+b+')'}[kind]||a;}
 function rect(x1,y1,x2,y2){const cl=v=>Math.max(0,Math.min(1,Number(v)||0));const a=cl(Math.min(x1,x2)),b=cl(Math.min(y1,y2)),w=cl(Math.max(x1,x2))-a,h=cl(Math.max(y1,y2))-b;return w>=.01&&h>=.01?{x:a,y:b,w,h}:null;}
 function documentBounds(rgba,width,height){let x0=width,y0=height,x1=-1,y1=-1,n=0,sx=0,sy=0,sxx=0,syy=0,sxy=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;if((rgba[i]+rgba[i+1]+rgba[i+2])/3<=200||rgba[i+3]<128)continue;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);n++;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;}if(n<width*height*.10||x1-x0<width*.25||y1-y0<height*.25)return null;const xx=sxx/n-(sx/n)**2,yy=syy/n-(sy/n)**2,xy=sxy/n-sx/n*sy/n;const magnitude=Math.hypot(xx-yy,2*xy)/Math.max(1,xx+yy);let angle=0;if(magnitude>.2&&n/(width*height)<.9){const theta=.5*Math.atan2(2*xy,xx-yy)*180/Math.PI;const delta=Math.round(theta/90)*90-theta;if(Math.abs(delta)<=20)angle=Math.round(delta);}return {x0,y0,x1,y1,angle};}

 // Conservative bright-paper quadrilateral detection. Return null instead of guessing.
 function documentQuad(rgba,w,h){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<16||h<16||w*h>1000000||rgba.length!==w*h*4)return null;
  const bright=new Uint8Array(w*h),seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
  for(let i=0;i<bright.length;i++)bright[i]=rgba[i*4+3]>=128&&(rgba[i*4]+rgba[i*4+1]+rgba[i*4+2])/3>200?1:0;
  let best=null;
  for(let i=0;i<bright.length;i++){if(!bright[i]||seen[i])continue;let end=1;queue[0]=i;seen[i]=1;const corners=[null,null,null,null],scores=[Infinity,-Infinity,-Infinity,Infinity];let border=false;
   for(let j=0;j<end;j++){const k=queue[j],x=k%w,y=Math.floor(k/w),v=[x+y,x-y,x+y,x-y];if(x===0||y===0||x===w-1||y===h-1)border=true;
    for(let a=0;a<4;a++)if((a===0||a===3)?v[a]<scores[a]:v[a]>scores[a]){scores[a]=v[a];corners[a]=[x,y];}
    for(const n of [x>0?k-1:-1,x<w-1?k+1:-1,y>0?k-w:-1,y<h-1?k+w:-1])if(n>=0&&bright[n]&&!seen[n]){seen[n]=1;queue[end++]=n;}
   }
   if(!best||end>best.n)best={n:end,corners,border};
  }
  if(!best||best.border||best.n<w*h*.15)return null;
  const q=best.corners, cross=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
  if(q.some((a,i)=>cross(a,q[(i+1)%4],q[(i+2)%4])<=0||Math.hypot(a[0]-q[(i+1)%4][0],a[1]-q[(i+1)%4][1])<Math.min(w,h)*.18))return null;
  const area=q.reduce((s,a,i)=>s+a[0]*q[(i+1)%4][1]-a[1]*q[(i+1)%4][0],0)/2;
  if(area<w*h*.15||area>w*h*.94||best.n/area<.72||best.n/area>1.12)return null;
  // Check that each proposed edge actually separates paper from background.
  for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),offset=Math.max(2,Math.min(w,h)*.018);let matches=0;
   for(let j=1;j<=9;j++){const t=j/10,x=a[0]+dx*t,y=a[1]+dy*t;const sample=(sign)=>{const xx=Math.round(x-sign*dy/len*offset),yy=Math.round(y+sign*dx/len*offset);return xx>=0&&xx<w&&yy>=0&&yy<h?bright[yy*w+xx]:0;};if(sample(1)&&!sample(-1))matches++;}
   if(matches<6)return null;
  }return q;
 }
 function quadProject(q){if(!Array.isArray(q)||q.length!==4||q.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))throw Error('잘못된 문서 모서리');
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,det=dx1*dy2-dx2*dy1;
  if(Math.abs(det)<1e-8)throw Error('문서 모서리가 겹쳐요');const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
  if([1,1+g,1+h,1+g+h].some(v=>v<.05||!Number.isFinite(v)))throw Error('문서 원근을 교정할 수 없어요');
  return (u,v)=>{const z=1+g*u+h*v;return [(x0+(x1-x0+g*x1)*u+(x3-x0+h*x3)*v)/z,(y0+(y1-y0+g*y1)*u+(y3-y0+h*y3)*v)/z];};
 }
 function warpDocument(rgba,w,h,q,maxSide=1800){if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w*h>16000000||rgba.length!==w*h*4||!Number.isFinite(maxSide)||maxSide<2||maxSide>1800)throw Error('이미지 크기를 확인하세요');
  const project=quadProject(q);if(q.some(([x,y])=>x<0||y<0||x>w-1||y>h-1))throw Error('문서 모서리가 이미지 밖에 있어요');
  const len=(a,b)=>Math.hypot(q[a][0]-q[b][0],q[a][1]-q[b][1]),ww=Math.max(len(0,1),len(2,3)),hh=Math.max(len(0,3),len(1,2)),s=Math.min(1,maxSide/Math.max(ww,hh)),width=Math.max(2,Math.round(ww*s)),height=Math.max(2,Math.round(hh*s)),data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const [sx,sy]=project(x/(width-1),y/(height-1)),xx=Math.max(0,Math.min(w-1,sx)),yy=Math.max(0,Math.min(h-1,sy)),a=Math.floor(xx),b=Math.floor(yy),c=Math.min(w-1,a+1),d=Math.min(h-1,b+1),fx=xx-a,fy=yy-b;
   for(let k=0;k<4;k++)data[(y*width+x)*4+k]=(rgba[(b*w+a)*4+k]*(1-fx)+rgba[(b*w+c)*4+k]*fx)*(1-fy)+(rgba[(d*w+a)*4+k]*(1-fx)+rgba[(d*w+c)*4+k]*fx)*fy;
  }return {width,height,data};
 }
 return {sourceCatalog,sourcePayload,textbookReport,qaSources,qaReport,verifyReport,matchAnswer,difficultyRecorded,documentQuad,quadProject,warpDocument,semanticCandidates,semanticCurrent,semanticHits,norm,key,bank,similar,duplicates,tags,candidates,csv,importRows,difficulty,quizPool,workload,snapshotDiff,formula,rect,documentBounds};
});
