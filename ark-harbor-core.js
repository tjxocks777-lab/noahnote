/* ARK H — local-only planning, search, analysis and backup audit. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArkHarborCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const arr=x=>Array.isArray(x)?x:[], obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{}, str=x=>typeof x==='string'?x:'', norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const num=x=>Number.isFinite(+x)?Math.max(0,+x):0, int=(x,def,min,max)=>Number.isFinite(+x)?Math.max(min,Math.min(max,Math.floor(+x))):def;
 const invalidKey=k=>['__proto__','constructor','prototype'].includes(k);
 function validDate(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const n=Date.parse(d+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===d;}
 function datePlus(d,n){return validDate(d)?new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10):'';}
 function last(q){const study=validDate(q?.studyDay)?q.studyDay:'';const d=new Date(q?.lastReviewed??NaN),reviewed=Number.isFinite(+d)?[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'):'';return study>reviewed?study:reviewed;}
 function isNew(q){return !q.studyStart&&!q.lastReviewed&&!q.studyDay&&!q.lastWrong&&!q.wrongCount&&!q.correctCount&&!q.mastered;}
 function gradeable(q){return q&&typeof q==='object'&&(typeof q.id==='string'||typeof q.id==='number')&&str(q.question).trim()&&str(q.answer).trim();}
 function todayDone(book,d){return Object.values(obj(book?.history?.[d])).reduce((s,r)=>s+num(r?.done),0);}
 function due(q,d){return gradeable(q)&&last(q)<d&&(!validDate(q.nextReviewDate)||q.nextReviewDate<=d);}
 function dailyLimit(book,d){
   const base=int(book?.settings?.dailyLimit,15,1,1000);
   if(!book?.goal?.auto||!validDate(book.goal.examDate)||!validDate(d)||book.goal.examDate<d)return base;
   // Same target calculation as the existing effective daily limit (3 correct answers to mastery).
   const fixed=book.harborDaily;
   if(fixed?.day===d&&fixed.examDate===book.goal.examDate&&Number.isInteger(fixed.target)&&fixed.target>=5&&fixed.target<=300)return fixed.target;
   const gap=Math.round((Date.parse(book.goal.examDate)-Date.parse(d))/86400000);
   const need=arr(book.questions).filter(q=>q&&!q.mastered).reduce((n,q)=>n+Math.max(1,3-num(q.correctCount)),0);
   return Math.max(5,Math.min(300,Math.ceil(need/Math.max(1,gap)*1.3)));
 }
 function freezeDaily(book,d){
   if(book?.goal?.auto&&validDate(book.goal.examDate)&&validDate(d)&&book.goal.examDate>=d){
     book.harborDaily={day:d,examDate:book.goal.examDate,target:dailyLimit(book,d)};
   }
 }
 function canGrade(book,q,d){
   if(!book||!due(q,d))return false;
   const done=Math.max(todayDone(book,d),book.todayProgress?.date===d?num(book.todayProgress.done):0);
   if(done>=dailyLimit(book,d))return false;
   if(q.mastered&&arr(book.questions).filter(x=>x?.mastered&&last(x)===d).length>=int(book.settings?.masteredLimit,5,0,1000))return false;
   return true;
 }
 function queue(books,d,limit=15,scope=null){
   if(!validDate(d))return {items:[],rows:[],available:0,deferred:0};
   const names=Array.isArray(scope)?new Set(scope):null,cap=int(limit,15,1,60),pools=[],rows=[];
   for(const [name,b] of Object.entries(obj(books))){
     if(invalidKey(name)||!b||typeof b!=='object'||(names&&!names.has(name)))continue;
     const history=todayDone(b,d),prior=b.todayProgress?.date===d?num(b.todayProgress.done):0,done=Math.max(history,prior);
     const daily=dailyLimit(b,d),room=Math.max(0,daily-done);
     const qs=arr(b.questions),masteredToday=qs.filter(q=>q?.mastered&&last(q)===d).length;
     const masteredRoom=Math.max(0,int(b.settings?.masteredLimit,5,0,1000)-masteredToday),seen=new Set();
     const exam=validDate(b.goal?.examDate)?(Date.parse(b.goal.examDate)-Date.parse(d))/86400000:null;
     const candidates=[];
     for(const q of qs){
       if(!due(q,d)||seen.has(String(q.id)))continue;seen.add(String(q.id));
       const overdue=validDate(q.nextReviewDate)?Math.max(0,(Date.parse(d)-Date.parse(q.nextReviewDate))/86400000):0;
       const fresh=isNew(q),weak=!q.mastered&&!!(q.lastWrong||num(q.wrongCount)||q.scanWrong||q.gameMissDay);
       const risk=weak?25:0,urgent=exam!==null&&exam>=0&&exam<=30?Math.round((30-exam)/3):0;
       const priority=(fresh?8:40)+risk+Math.min(21,overdue)+urgent-(q.mastered?5:0);
       const reason=weak?'오답 보강':fresh?'새 학습':overdue?'복습 '+overdue+'일 지남':'복습 예정';
       candidates.push({book:name,id:q.id,part:str(q.part)||'기타',reason,priority,mastered:!!q.mastered,fresh});
     }
     candidates.sort((a,b)=>b.priority-a.priority||String(a.id).localeCompare(String(b.id)));
     let masters=masteredRoom;
     const pool=candidates.filter(c=>!c.mastered||masters-->0).slice(0,room);
     rows.push({name,done,daily,room,due:candidates.length,eligible:pool.length,skipped:candidates.length-pool.length,auto:!!(b.goal?.auto&&exam!==null&&exam>=0),exam});
     if(pool.length)pools.push({name,items:pool,allocated:0});
   }
   const items=[];
   while(items.length<cap&&pools.some(p=>p.items.length)){
     const ranked=pools.filter(p=>p.items.length).sort((a,b)=>(b.items[0].priority-8*b.allocated)-(a.items[0].priority-8*a.allocated)||a.allocated-b.allocated||a.name.localeCompare(b.name,'ko'));
     const p=ranked[0];items.push(p.items.shift());p.allocated++;
   }
   const available=rows.reduce((a,r)=>a+r.eligible,0),total=rows.reduce((a,r)=>a+r.due,0);
   return {items,rows,available,deferred:Math.max(0,total-items.length)};
 }
 function record(book,q,good,d){
   const category=str(q.part).trim()&&!invalidKey(q.part)?q.part:'기타';
   const h={...obj(book.history)},day={...obj(h[d])},row={...obj(day[category])};
   row.done=num(row.done)+1;row.correct=Math.min(row.done,num(row.correct)+Number(!!good));day[category]=row;h[d]=day;book.history=h;
   const old=book.todayProgress?.date===d?book.todayProgress:{};
   book.todayProgress={...old,date:d,done:Math.max(num(old.done)+1,todayDone(book,d)),correct:Math.max(num(old.correct)+Number(!!good),Object.values(day).reduce((s,x)=>s+num(x.correct),0))};
   book.todayProgress.correct=Math.min(book.todayProgress.done,book.todayProgress.correct);
 }
 function search(books,input,kind='all',scope='',limit=50){
   const P=typeof module==='object'&&module.exports?require('./noah-pro-core.js'):globalThis.NoahProCore;
   const terms=P.searchTerms(String(input??'').slice(0,160));if(!terms.length)return {total:0,items:[]};
   const result=[];let total=0;
   function consider(book,type,id,title,part,value,alt,meta,source){
     if(kind!=='all'&&type!==kind)return;
     const fields=[title,part,book,value,alt].map(P.normalized);
     const matches=terms.map(t=>fields.map(h=>P.searchMatch(h,t)));
     if(!matches.every(row=>row.some(Boolean)))return;
     const weights=[10,5,4,3,2],score=matches.reduce((n,row)=>n+row.reduce((v,m,i)=>v+m*weights[i],0),0);
     // Prefer the field containing actual evidence, including choices/explanation.
     const evidence=fields.slice(3).map(h=>terms.reduce((n,t)=>n+P.searchMatch(h,t),0));const raw=str(evidence[1]>evidence[0]?alt:value)||str(alt);
     const low=norm(raw),hit=terms.flatMap(t=>[t.term,...t.aliases]).map(t=>low.indexOf(t)).filter(n=>n>=0).sort((a,b)=>a-b)[0]||0;
     const start=Math.max(0,hit-30),snippet=(start?'…':'')+raw.slice(start,start+160)+(raw.length>start+160?'…':'');
     total++;result.push({ref:{book,type,id,title:str(title)||'제목 없음',part:str(part)||'기타',snippet,score,meta},source});
   }
   for(const [book,b] of Object.entries(obj(books))){
     if(invalidKey(book)||(scope&&book!==scope))continue;
     for(const n of P.searchUnique(b?.notes))consider(book,'note',n.id,n.title,n.part,n.content,arr(n.studioTags).join(' '),null,n);
     for(const x of P.searchUnique(b?.questions))if(gradeable(x))consider(book,'question',x.id,x.question,x.part,x.answer,[...Object.values(obj(x.choices)),str(x.exp?.text)||str(x.explanation),...arr(x.studioTags)].join(' '),{wrong:!!(x.wrongCount||x.lastWrong),mastered:!!x.mastered},x);
     for(const [date,j] of Object.entries(obj(b?.journal)))if(j&&validDate(date))consider(book,'journal',date,date+' 학습 일지','일지',j.text||j.content,'',null,j);
     for(const [id,c] of Object.entries(obj(b?.arkConcepts)))if(c&&typeof c.topic==='string')consider(book,'concept',id,c.topic,c.part,c.detail,c.quote,null,c);
   }
   result.sort((a,b)=>b.ref.score-a.ref.score||a.ref.title.localeCompare(b.ref.title,'ko')||a.ref.book.localeCompare(b.ref.book,'ko'));
   return {total,items:result.slice(0,int(limit,50,1,100)).map(x=>P.captureSearchRef(books,x.ref,x.source)).filter(Boolean)};
 }
 // Stable selection and read-only guard for detail/action navigation.
 function detailSource(books,ref){
   if(!ref||typeof ref.book!=='string'||invalidKey(ref.book)||!Object.hasOwn(obj(books),ref.book))return null;
   const book=books[ref.book],id=ref.id;
   if(!book||typeof book!=='object'||!(typeof id==='string'&&id.length>0||Number.isSafeInteger(id))||invalidKey(String(id)))return null;
   let item;
   if(ref.type==='note'||ref.type==='question'){
     const matches=arr(book[ref.type==='note'?'notes':'questions']).filter(n=>n&&n.id!=null&&String(n.id)===String(id));
     if(matches.length!==1)return null;
     item=matches[0];
     if(!(typeof item.id==='string'&&item.id.length>0||Number.isSafeInteger(item.id))||ref.type==='question'&&!gradeable(item))return null;
   }else if(ref.type==='journal'||ref.type==='concept'){
     if(ref.type==='journal'&&!validDate(id))return null;
     const table=obj(book[ref.type==='journal'?'journal':'arkConcepts']);
     if(!Object.hasOwn(table,id))return null;item=table[id];
   }else return null;
   if(!item||typeof item!=='object'||Array.isArray(item))return null;
   return {book,item};
 }
 function detailSignature(type,item){
   try{
     // Ignore review counters/timing only; a changed prompt, choices, explanation or visual still invalidates.
     const value=type==='question'?[item.id,item.type,item.part,item.question,item.answer,item.choices,item.exp,item.explanation,item.att,item.drawing,item.drawingW,item.drawingH,item.strokes,item.pins,item.studioTags,item.src,item.srcNote,item.sourceId,item.sourceQuote]:item;
     return JSON.stringify(value);
   }catch(_){return null;}
 }
 function captureDetail(books,ref){
   const current=detailSource(books,ref);if(!current)return null;
   const signature=detailSignature(ref.type,current.item);if(signature===null)return null;
   return Object.freeze({book:ref.book,type:ref.type,id:ref.type==='note'||ref.type==='question'?current.item.id:ref.id,owner:current.book,source:current.item,signature});
 }
 function currentDetail(books,ref){
   const current=detailSource(books,ref);
   return current&&current.book===ref.owner&&current.item===ref.source&&detailSignature(ref.type,current.item)===ref.signature?current:null;
 }
 function conceptSource(books,ref){
   const current=currentDetail(books,ref);if(!current||ref.type!=='concept')return null;
   const c=current.item;if(typeof c.quote!=='string'||!c.quote.trim()||!['string','number'].includes(typeof c.sourceId))return null;
   const target=captureDetail(books,{book:ref.book,type:'note',id:c.sourceId});
   return target&&typeof target.source.content==='string'&&norm(c.quote).length>0&&norm(target.source.content).includes(norm(c.quote))?target:null;
 }
 function calendar(books,d,span=28){
   if(!validDate(d))return [];
   const length=int(span,28,7,90),days=Array.from({length},(_,i)=>({date:datePlus(d,i-length+1),done:0,correct:0,focus:0})),map=new Map(days.map(x=>[x.date,x]));
   const report=typeof module==='object'&&module.exports?require('./noah-pro-core.js'):globalThis.NoahProCore;
   let total=0;
   for(const b of Object.values(obj(books))){
     for(const x of days){
       const r=report.dailyAudit(b,x.date);
       if(!Number.isSafeInteger(total+r.done))continue;
       x.done+=r.done;x.correct+=r.correct;total+=r.done;
     }
     for(const s of Object.values(obj(b?.arkFocus))){if(!s||!Number.isFinite(s.minutes)||s.minutes<1||s.minutes>1440)continue;const x=map.get(s.day);if(x)x.focus+=s.minutes;}
   }
   return days;
 }
 function forecast(books,d,span=14){
   if(!validDate(d))return {backlog:0,days:[],later:0,undated:0};
   const length=int(span,14,3,30),days=Array.from({length},(_,i)=>({date:datePlus(d,i+1),due:0})),map=new Map(days.map(x=>[x.date,x]));let backlog=0,later=0,undated=0;
   for(const b of Object.values(obj(books)))for(const q of arr(b?.questions)){
     if(!gradeable(q))continue;
     if(!validDate(q.nextReviewDate)){if(last(q)<d)undated++;continue;}
     if(q.nextReviewDate<=d){if(last(q)<d)backlog++;continue;}
     const x=map.get(q.nextReviewDate);if(x)x.due++;else later++;
   }
   return {backlog,days,later,undated};
 }
 function cloze(note,quote,term){
   const source=str(note?.content),q=str(quote).trim(),t=str(term).trim();
   if(!note||note.id==null||q.length<5||q.length>1000||t.length<1||t.length>80||!source.includes(q)||!q.includes(t)||q===t)return null;
   // Match the exact, user-selected string without regex interpretation.
   const masked=q.split(t).join('［빈칸］');
   return {question:masked,answer:t,part:str(note.part)||'기타',type:'memo',explanation:q,src:'ark-cloze',srcNote:note.id,sourceQuote:q};
 }
 function clozeCurrent(book,q){return q?.src!=='ark-cloze'||arr(book?.notes).some(n=>n&&String(n.id)===String(q.srcNote)&&str(n.content).includes(str(q.sourceQuote))&&str(q.sourceQuote).includes(str(q.answer)));}
 function visitAttachments(books,visit){
   const walk=x=>{if(!x||typeof x!=='object')return;for(const y of arr(x.att))if(y&&typeof y.id==='string'&&y.id&&!invalidKey(y.id))visit(y);};
   for(const b of Object.values(obj(books))){
     for(const n of [...arr(b?.notes),...arr(b?.questions),...arr(b?.drafts),...Object.values(obj(b?.journal)),...Object.values(obj(b?.arkFocus)),...arr(b?.trash).map(t=>t?.item)]){walk(n);walk(n?.exp);walk(n?.explanation);}
   }
 }
 function attachmentRefs(books){const ids=new Set();visitAttachments(books,a=>ids.add(a.id));return [...ids].sort();}
 function unusedAttachmentIds(books,oldAtt,newAtt){const keep=new Set([...attachmentRefs(books),...arr(newAtt).map(a=>a?.id)]);return [...new Set(arr(oldAtt).map(a=>a?.id).filter(id=>typeof id==='string'&&!keep.has(id)&&!invalidKey(id)))];}
 function remapAttachmentIds(books,mapping){visitAttachments(books,a=>{if(mapping.has(a.id))a.id=mapping.get(a.id);});}
 // Prepare attachments for new notebook copies. The adapter reads local data and writes only new IDs.
 async function copyFileAttachments(existingBooks,newBooks,backup,missingIds,io){
   const oldIds=new Set(attachmentRefs(existingBooks)),newIds=attachmentRefs(newBooks),reserved=new Set([...oldIds,...newIds]),missingSet=new Set(missingIds),mapping=new Map();let missing=0;
   async function fresh(){let id;do{id=io.newId();}while(!id||invalidKey(id)||reserved.has(id)||await io.read(id)!=null);reserved.add(id);return id;}
   for(const id of newIds){
     const local=await io.read(id);
     if(missingSet.has(id)){missing++;if(local!=null||oldIds.has(id))mapping.set(id,await fresh());continue;}
     const data=backup[id];
     if(local!=null&&local===data)continue;
     const dest=local!=null||oldIds.has(id)?await fresh():id;
     if(dest!==id)mapping.set(id,dest);
     if(!await io.write(dest,data))throw Error('attachment');
   }
   remapAttachmentIds(newBooks,mapping);
   return {missing,mapping};
 }
 const imageData=x=>typeof x==='string'&&/^data:image\/(png|jpeg|webp|gif|jpg);base64,[A-Za-z0-9+/]+={0,2}$/i.test(x)&&x.split(',')[1].length%4===0;
 function canonical(x){
   if(x===null||typeof x!=='object')return JSON.stringify(x);
   if(Array.isArray(x))return '['+x.map(v=>canonical(v)??'null').join(',')+']';
   return '{'+Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
 }
 function fingerprintPayload(o){const copy={};for(const [k,v] of Object.entries(obj(o)))if(k!=='integrity'&&!invalidKey(k))copy[k]=v;return canonical(copy);}
 async function digest(o,subtle=globalThis.crypto?.subtle){
   if(!subtle)return null;
   const hash=await subtle.digest('SHA-256',new TextEncoder().encode(fingerprintPayload(o)));
   return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
 }
 async function verifyIntegrity(o,subtle=globalThis.crypto?.subtle){
   if(!o||!Object.hasOwn(o,'integrity'))return 'legacy';
   const info=o.integrity;
   if(!info||typeof info!=='object'||info.algorithm!=='SHA-256'||info.format!=='ARK-canonical-v1'||typeof info.digest!=='string'||!/^([a-f0-9]{64})$/.test(info.digest))return 'invalid';
   if(!subtle)return 'unavailable';
   try{return await digest(o,subtle)===info.digest?'verified':'mismatch';}catch{return 'unavailable';}
 }
 function audit(o){
   const errors=[],warnings=[],rows=[];const isObject=x=>x&&typeof x==='object'&&!Array.isArray(x);
   if(!isObject(o)||o.app!=='noah-note'||o.version!==1||!isObject(o.subjects)){return {valid:false,complete:false,errors:['방주/NoahNote v1 백업 형식이 아니에요.'],warnings,rows,missing:[],attachmentCount:0};}
   for(const [name,b] of Object.entries(o.subjects)){
     if(!name||invalidKey(name)||!isObject(b)){errors.push('잘못된 공책 이름 또는 자료 구조');continue;}
     let count={name,questions:0,notes:0,drafts:0,focus:0,concepts:0};
     for(const k of ['trash','exams'])if(b[k]!=null&&(!Array.isArray(b[k])||b[k].some(v=>!isObject(v))))errors.push(name+' · '+k+' 자료 구조 오류');
     for(const k of ['settings','goal','history','journal','arkFocus','arkConcepts','studyDiary','todayProgress'])if(b[k]!=null&&!isObject(b[k]))errors.push(name+' · '+k+' 자료 구조 오류');
     for(const k of ['questions','notes','drafts']){
       const items=b[k];if(items==null)continue;
       if(!Array.isArray(items)||items.some(x=>!isObject(x))){errors.push(name+' · '+k+' 자료 구조 오류');continue;}
       count[k]=items.length;const ids=new Set();
       for(const item of items){
         if(item.id==null||!['string','number'].includes(typeof item.id)||invalidKey(String(item.id))){warnings.push(name+' · '+k+' 식별자 누락 또는 잘못됨');break;}
         if(ids.has(String(item.id))){warnings.push(name+' · '+k+' 중복 식별자');break;}ids.add(String(item.id));
       }
     }
     count.focus=Object.keys(obj(b.arkFocus)).length;count.concepts=Object.keys(obj(b.arkConcepts)).length;rows.push(count);
   }
   const refs=attachmentRefs(o.subjects),att=obj(o.att),missing=refs.filter(id=>!Object.hasOwn(att,id)||!imageData(att[id]));
   if(missing.length)warnings.push('첨부 '+missing.length+'개가 없거나 이미지 데이터 형식이 잘못됐어요.');
   if(!rows.length)warnings.push('공책이 없는 빈 백업이에요.');
   return {valid:!errors.length,complete:!errors.length&&!warnings.length,errors,warnings:[...new Set(warnings)],rows,missing,attachmentCount:refs.length};
 }
 async function inspectFile(raw,subtle=globalThis.crypto?.subtle){
   if(!raw||typeof raw!=='object'||Array.isArray(raw))return {ok:false,message:'백업 파일 형식이 올바르지 않아요.'};
   let o=raw;
   if(!Object.hasOwn(raw,'integrity')&&(!Object.hasOwn(raw,'app')||raw.app==='noah-note')&&!Object.hasOwn(raw,'version')){
     if(!raw.subjects&&(Array.isArray(raw.questions)||Array.isArray(raw.notes)||Array.isArray(raw.drafts)))o={app:'noah-note',version:1,subjects:{TOEIC:raw},savedAt:raw.savedAt};
     else if(raw.subjects)o={...raw,app:'noah-note',version:1};
   }
   const a=audit(o),integrity=await verifyIntegrity(o,subtle);
   if(!a.valid||!a.rows.length)return {ok:false,message:a.errors.join(' · ')||'복원할 공책이 없어요.',audit:a,integrity};
   if(['mismatch','invalid','unavailable'].includes(integrity))return {ok:false,message:integrity==='unavailable'?'이 브라우저에서 검증값을 확인하지 못했어요. Chrome 또는 Safari에서 다시 열어 주세요.':'백업 검증값이 다르거나 형식이 잘못됐어요. 원본 파일을 확인해 주세요.',audit:a,integrity};
   return {ok:true,object:o,audit:a,integrity,message:[integrity==='legacy'?'이전 백업 (내용 검증값 없음)':'SHA-256 검증값 일치',...a.warnings].join(' · ')};
 }
 return {validDate,datePlus,last,isNew,gradeable,due,dailyLimit,freezeDaily,canGrade,queue,record,search,captureDetail,currentDetail,conceptSource,calendar,forecast,cloze,clozeCurrent,attachmentRefs,unusedAttachmentIds,remapAttachmentIds,copyFileAttachments,inspectFile,fingerprintPayload,digest,verifyIntegrity,audit};
});
