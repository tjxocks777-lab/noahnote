(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahProCore=api;})(globalThis,()=>{
 const arr=x=>Array.isArray(x)?x:[], norm=x=>String(x??'').normalize('NFKC').toLowerCase().trim();
 const days=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
 const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 function recall(q,t){const byDay=new Map();for(const x of arr(q?.recall)){if(!Array.isArray(x)||!validDay(x[0])||x[0]>t||![0,1,false,true].includes(x[1]))continue;const old=byDay.get(x[0]);byDay.set(x[0],[x[0],Boolean(x[1])&&(!old||old[1])]);}return [...byDay.values()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);}
 function risk(q,t){if(!q||!validDay(t))return {score:0,misses:0,attempts:0};const l=recall(q,t),m=l.filter(x=>!x[1]).length;const overdue=validDay(q.nextReviewDate)?Math.max(0,Math.min(30,days(t,q.nextReviewDate))):0;const fresh=!q.studyStart&&!q.lastReviewed&&!q.studyDay&&!q.lastWrong&&!q.wrongCount&&!q.correctCount&&!q.mastered&&!l.length;if(fresh)return {score:0,misses:0,attempts:0};const recent=l.filter(x=>days(t,x[0])<=30),miss=recent.filter(x=>!x[1]).length;const unresolved=recent.at(-1)?.[1]===false||(validDay(q.lastWrong)&&q.lastWrong<=t&&q.lastWrong>= (l.at(-1)?.[0]||'')&&q.retryOkOn!==q.lastWrong);const count=Number(q.wrongCount);const legacy=!l.length&&Number.isFinite(count)?Math.max(0,Math.min(10,count)):0;return {score:overdue+miss*4+(unresolved?4:0)+legacy,misses:m,attempts:l.length};}
 function ocrWarnings(r){const s=[r.question,r.term,r.meaning,r.A,r.B,r.C,r.D,r.answer,r.explanation].join(' ');return [/[�□▯]|\[판독불가\]|\[불명\]/.test(s)?'판독 불확실 문자':'',/\d\s*(?:mGy|mSv|keV|MeV|kVp|mAs|mm|cm|μ|µ|%|×|\^)|[∑√∫±≤≥]/i.test(s)?'수치·단위·수식 확인':''].filter(Boolean);}
 const validCount=n=>Number.isSafeInteger(n)&&n>=0;
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const validCell=p=>record(p)&&validCount(p.done)&&validCount(p.correct)&&p.correct<=p.done;
 const canAdd=(a,b)=>Number.isSafeInteger(a.done+b.done)&&Number.isSafeInteger(a.correct+b.correct);
 function dailyAudit(book,d,part){
   let done=0,correct=0,excluded=0;const rows=[];
   if(!validDay(d)||!record(book?.history)||!Object.hasOwn(book.history,d))return {done,correct,rows,excluded};
   const parts=book.history[d];
   if(!record(parts))return {done,correct,rows,excluded:1};
   const entries=part===undefined?Object.entries(parts):Object.hasOwn(parts,part)?[[part,parts[part]]]:[];
   for(const [name,p] of entries.sort(([a],[b])=>a<b?-1:a>b?1:0)){
     if(!validCell(p)||!canAdd({done,correct},p)){excluded++;continue;}
     done+=p.done;correct+=p.correct;rows.push({name,done:p.done,correct:p.correct});
   }
   return {done,correct,rows,excluded};
 }
 function historyDays(book,t){
   if(!validDay(t)||!record(book?.history))return [];
   return Object.keys(book.history).filter(d=>validDay(d)&&d<=t).sort();
 }
 function periodAudit(book,t,n,offset=0,part){
   let done=0,correct=0,active=0,excluded=0;
   if(!validDay(t)||!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(n+offset))return {done,correct,active,accuracy:null,excluded};
   for(const d of historyDays(book,t)){
     const delta=days(t,d);if(delta<offset||delta>=n+offset)continue;
     const daily=dailyAudit(book,d,part);excluded+=daily.excluded;
     if(!canAdd({done,correct},daily)){excluded+=daily.rows.length;continue;}
     done+=daily.done;correct+=daily.correct;if(daily.done)active++;
   }
   return {done,correct,active,accuracy:done?Math.round(correct/done*100):null,excluded};
 }
 function period(book,t,n,offset=0,part){const {excluded,...result}=periodAudit(book,t,n,offset,part);return result;}
 function streak(book,t){
   if(!validDay(t))return 0;
   let expected=Date.parse(t);const dates=historyDays(book,t).filter(d=>dailyAudit(book,d).done>0).reverse();
   if(dates[0]!==t)expected-=86400000;
   let count=0;for(const d of dates){if(Date.parse(d)!==expected)break;count++;expected-=86400000;}return count;
 }
 function reportRows(books,t){return Object.entries(books||{}).flatMap(([name,b])=>[7,28,90].map(n=>{const r=periodAudit(b,t,n),prior=periodAudit(b,t,n,n);return {name,n,...r,prior,delta:r.accuracy===null||prior.accuracy===null?null:r.accuracy-prior.accuracy};}));}
 function reportCsv(rows,t){
   const lines=[['공책','기준일','기간','풀이','정답','학습일','정답률','이전 풀이','이전 정답','이전 학습일','이전 정답률','정답률 변화(%p)','제외 집계','이전 제외 집계'],...rows.map(r=>[r.name,t,r.n,r.done,r.correct,r.active,r.accuracy,r.prior.done,r.prior.correct,r.prior.active,r.prior.accuracy,r.delta,r.excluded,r.prior.excluded])];
   return '\ufeff'+lines.map(x=>x.map(csvCell).join(',')).join('\r\n');
 }
 function capacity(book,t,limit){const exam=book?.goal?.examDate,d=days(exam,t),week=arr(book?.goal?.week);let sessions=0;if(d>0&&d<=3660)for(let i=0;i<d;i++){const date=new Date(Date.parse(t)+i*86400000);if(!week.length||week.includes(date.getUTCDay()))sessions++;}const fresh=arr(book?.questions).filter(q=>!q.mastered&&!q.studyStart&&!q.lastReviewed&&!q.studyDay&&!q.lastWrong&&!q.wrongCount&&!q.correctCount).length;return {fresh,sessions,need:sessions?Math.ceil(fresh/sessions):null,shortfall:Math.max(0,fresh-sessions*limit)};}
 const groups=[['ct','computed tomography','컴퓨터단층촬영','전산화단층촬영','전산화 단층 촬영','컴퓨터 단층 촬영'],['mri','magnetic resonance imaging','자기공명영상','자기공명촬영','자기 공명 영상'],['x선','x-ray','x ray','엑스선'],['접속사','conjunction'],['전치사','preposition'],['부사','adverb'],['형용사','adjective'],['동사','verb','verbs'],['명사','noun','nouns'],['현재완료','present perfect'],['과거완료','past perfect'],['수동태','passive voice'],['핵의학','nuclear medicine'],['초음파','ultrasound','sonography'],['방사선치료','radiation therapy','radiotherapy']];
 const normalized=s=>norm(s).replace(/[‐‑‒–—]/g,'-').replace(/\s+/gu,' ');
 function contains(hay,term){
   if(!term)return false;
   if(/[가-힣]/u.test(term))return hay.replace(/\s+/gu,'').includes(term.replace(/\s+/gu,''));
   if(/^[a-z0-9][a-z0-9\s-]*$/i.test(term)){
     let at=hay.indexOf(term);
     while(at!==-1){if(!/[a-z0-9]/i.test(hay[at-1]||'')&&!/[a-z0-9]/i.test(hay[at+term.length]||''))return true;at=hay.indexOf(term,at+1);}
     return false;
   }
   return hay.includes(term);
 }
 function queryTerms(input){
   const ws=normalized(input).split(' ').filter(Boolean),out=[];
   const aliases=groups.flat().map(normalized).sort((a,b)=>b.length-a.length);
   for(let i=0;i<ws.length;){let matched='';
     for(const a of aliases){const n=a.split(' ').length;if(n>1&&ws.slice(i,i+n).join(' ')===a){matched=a;break;}}
     if(matched){out.push(matched);i+=matched.split(' ').length;}else{out.push(ws[i]);i++;}
   }
   return [...new Set(out)].slice(0,20);
 }
 // Shared bilingual aliases for local and AI candidate retrieval.
 function termAliases(input){
   const term=normalized(input),compact=term.replace(/\s+/gu,'');
   const g=groups.find(group=>group.some(a=>normalized(a).replace(/\s+/gu,'')===compact));
   return [...new Set([term,...(g||[]).map(normalized)])].filter(Boolean);
 }
 // Search references are in-memory only. A same-ID replacement or edited source
 // must be searched again, not silently opened as a different item.
 const searchRefs=new WeakMap();
 const searchId=x=>typeof x==='string'&&x.length>0||Number.isSafeInteger(x);
 function searchUnique(items){const counts=new Map(),list=arr(items).filter(x=>record(x)&&searchId(x.id));for(const x of list){const k=String(x.id);counts.set(k,(counts.get(k)||0)+1);}return list.filter(x=>counts.get(String(x.id))===1);}
 function searchSource(books,ref){
   const name=ref?.book??ref?.name;if(typeof name!=='string'||!books||!Object.hasOwn(books,name)||!searchId(ref?.id))return null;
   const b=books[name];if(!record(b))return null;
   if(ref.type==='note'||ref.type==='question'){
     const matches=arr(b[ref.type==='note'?'notes':'questions']).filter(x=>record(x)&&searchId(x.id)&&String(x.id)===String(ref.id));
     return matches.length===1&&matches[0].id===ref.id?matches[0]:null;
   }
   const map=ref.type==='journal'?b.journal:ref.type==='concept'?b.arkConcepts:null;
   return record(map)&&Object.hasOwn(map,ref.id)&&record(map[ref.id])?map[ref.id]:null;
 }
 function searchSnapshot(x){return JSON.stringify([x.title,x.question,x.part,x.content,x.text,x.answer,x.choices,x.exp,x.explanation,x.type,x.topic,x.detail,x.quote,x.sourceId,x.srcNote,x.studioTags,x.pins,x.att,x.strokes,x.drawing,x.drawingW,x.drawingH,x.src,x.sourceQuote,x.freeH]);}
 function captureSearchRef(books,ref,source){
   const x=source===undefined?searchSource(books,ref):source;if(!x)return null;
   try{searchRefs.set(ref,{owner:books[ref.book??ref.name],source:x,snapshot:searchSnapshot(x)});return ref;}catch(_){return null;}
 }
 function searchCurrent(books,ref){
   const old=ref&&searchRefs.get(ref),x=searchSource(books,ref);
   try{return old&&books[ref.book??ref.name]===old.owner&&x===old.source&&searchSnapshot(x)===old.snapshot?x:null;}catch(_){return null;}
 }
 function searchTerms(input){return queryTerms(input).map(term=>({term,aliases:termAliases(term).filter(a=>a!==term)}));}
 function searchMatch(hay,t){return contains(hay,t.term)?2:t.aliases.some(a=>contains(hay,a))?1:0;}
 function search(books,input){
   const terms=searchTerms(input);if(!terms.length)return [];
   const results=[];
   for(const [name,book] of Object.entries(books||{}))for(const [type,items] of [['note',book?.notes],['question',book?.questions]]){
     for(const x of searchUnique(items)){
       const title=x.title||x.question||'',head=normalized([title,x.part,name].join(' '));
       let hay;
       const body=()=>hay??(hay=normalized([head,x.content,x.answer,x.exp?.text,x.explanation,...Object.values(x.choices||{}),...arr(x.studioTags)].join(' ')));
       let score=0,related=false,matched=true;
       for(const {term,aliases} of terms){
         const rank=contains(head,term)?4:contains(body(),term)?3:aliases.some(a=>contains(head,a))?2:aliases.some(a=>contains(body(),a))?1:0;
         if(!rank){matched=false;break;}score+=rank;if(rank<=2)related=true;
       }
       if(matched)results.push({ref:{name,type,id:x.id,title,related,score},source:x});
     }
   }
   return results.sort((a,b)=>b.ref.score-a.ref.score).slice(0,100).map(x=>captureSearchRef(books,x.ref,x.source)).filter(Boolean);
 }
 function csvCell(v){const s=String(v??'');if(typeof v==='number'&&Number.isFinite(v))return '"'+s+'"';return '"'+(/^[\s]*[=+@\-\t\r]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"';}
 const causesMap={vocab:'단어 부족',concept:'개념 부족',choice:'선지 이해 못함',text:'문제·지문 이해 못함',trap:'헷갈림',slip:'실수',time:'시간 부족'};
 function errorTags(q){
   const tags=q?.mistake?.tags;
   if(Array.isArray(tags))return [...new Set(tags.filter(t=>typeof t==='string').map(t=>t.trim()).filter(t=>Object.hasOwn(causesMap,t)))];
   const text=typeof q?.exp?.text==='string'?q.exp.text:typeof q?.explanation==='string'?q.explanation:'';
   const labels=text.match(/^틀린 이유[:：]\s*([^\n]+)/)?.[1]?.split('·').map(x=>x.trim())||[];
   return Object.entries(causesMap).filter(([k,l])=>labels.includes(l)).map(([k])=>k);
 }
 function errorBank(book,t){
   const seen=new Set(),list=[],valid=d=>validDay(d)&&(!validDay(t)||d<=t);
   for(const q of arr(book?.questions)){
     if(!q||typeof q!=='object')continue;
     const id=q.id==null?null:String(q.id);if(id!==null&&seen.has(id))continue;if(id!==null)seen.add(id);
     const wrong=Number.isSafeInteger(q.wrongCount)&&q.wrongCount>0||valid(q.lastWrong)||q.scanWrong===true||errorTags(q).length||typeof q.mistake?.note==='string'&&q.mistake.note.trim()||arr(q.recall).some(r=>Array.isArray(r)&&valid(r[0])&&(r[1]===0||r[1]===false));
     if(wrong)list.push(q);
   }
   return list;
 }
 function errors(book,t){
   const map=new Map(),bank=errorBank(book,t);
   for(const q of bank){const tags=errorTags(q);for(const tag of tags.length?tags:['미분류'])map.set(tag,(map.get(tag)||0)+1);}
   return {total:bank.length,rows:[...map].sort((a,b)=>b[1]-a[1])};
 }
 return {risk,ocrWarnings,period,periodAudit,dailyAudit,historyDays,streak,reportRows,reportCsv,capacity,search,searchUnique,searchSource,captureSearchRef,searchCurrent,searchTerms,searchMatch,normalized,queryTerms,termAliases,csvCell,errors,errorTags,errorBank};
});
