(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahVariantCore=api;})(globalThis,()=>{
 'use strict';
 const fields=['A','B','C','D'], levels=['easy','same','hard'];
 const clean=(x,n)=>typeof x==='string'&&x.trim().length<=n?x.trim():'';
 const key=x=>typeof x==='string'?x.normalize('NFKC').toLowerCase().replace(/\s+/gu,'').replace(/[?!。．.]+$/u,''):'';
 // Punctuation-only rewrites are not new problems. Preserve semantic operators.
 const questionKey=x=>key(x).replace(/(?<![0-9])[,.](?![0-9])|[?!？！'"“”‘’]/gu,'');
 function weakSources(book,day,E,part=null){
   if(!E?.profile)return [];
   const candidates=E.profile(book,day,90).queue.filter(r=>part===null||r.part===part).map(r=>r.q);
   const used=new Set(candidates.map(q=>String(q.id)));
   const legacy=E.uniqueQuestions(book).filter(q=>!used.has(String(q.id))&&(part===null||(q.part||'기타')===part)&&Number.isSafeInteger(q.wrongCount)&&q.wrongCount>0&&(!q.lastWrong||(typeof q.lastWrong==='string'&&q.lastWrong<=day))).sort((a,b)=>b.wrongCount-a.wrongCount);
   return [...candidates,...legacy].filter(q=>currentSource({_source:String(q.id),_sourceSig:signature(q)},book.questions));
 }
 const signature=q=>JSON.stringify([String(q?.id??''),q?.question,q?.answer,q?.explanation,q?.part,q?.type,fields.map(k=>q?.choices?.[k])]);
 function sources(items){
   const seen=new Set(),out=[];
   for(const q of Array.isArray(items)?items:[]){
     if(out.length>=8)break;
     if(!q||q.id==null||!clean(q.question,4000)||!clean(q.answer,1000)||seen.has(String(q.id)))continue;
     if(q.choices&&(!fields.includes(q.answer)||fields.some(k=>!clean(q.choices[k],1000))))continue;
     seen.add(String(q.id));out.push(q);
   }
   return out;
 }
 function validate(rows,pick,bank,level){
   const accepted=[],rejected={format:0,duplicate:0,source:0},used=new Set(),have=new Set((bank||[]).map(q=>questionKey(q?.question)).filter(Boolean));
   for(const x of Array.isArray(rows)?rows.slice(0,32):[]){
     if(!x||!Number.isInteger(x.from)||x.from<1||x.from>pick.length||used.has(x.from)){rejected.source++;continue;}
     const q=pick[x.from-1];
     if(!q||!currentSource({_source:String(q.id),_sourceSig:signature(q)},bank)){rejected.source++;continue;}
     const question=clean(x.question,2000),explanation=clean(x.explanation,2400),answer=clean(x.answer,1000),k=questionKey(question);
     if(!question||!k||!explanation||!answer){rejected.format++;continue;}
     if(have.has(k)||k===questionKey(q.question)){rejected.duplicate++;continue;}
     let row={from:x.from,question,answer,explanation,_part:q.part||'기타',_source:String(q.id),_sourceSig:signature(q),_level:levels.includes(level)?level:'same'};
     if(q.choices){
       if(!/^[A-D]$/i.test(answer)){rejected.format++;continue;}
       const choices=fields.map(f=>clean(x[f],1000));
       if(choices.some(v=>!key(v))||new Set(choices.map(key)).size!==4){rejected.format++;continue;}
       row={...row,answer:answer.toUpperCase(),...Object.fromEntries(fields.map((f,i)=>[f,choices[i]]))};
     }else if(fields.some(f=>x[f]!=null&&x[f]!=='')){rejected.format++;continue;}
     have.add(k);used.add(x.from);accepted.push(row);
   }
   return {accepted,rejected};
 }
 function verify(rows,results){
   const entries=new Map(),duplicate=new Set();
   for(const r of Array.isArray(results)?results:[]){
     if(!r||!Number.isInteger(r.from))continue;
     if(entries.has(r.from))duplicate.add(r.from);else entries.set(r.from,['pass','fail','uncertain'].includes(r.verdict)?r.verdict:'uncertain');
   }
   return rows.filter(r=>!duplicate.has(r.from)&&entries.get(r.from)==='pass').map(r=>({...r,_verified:true}));
 }
 // Independent answers are compared locally; the solver is not shown the proposed key.
 function verifyIndependent(rows,results){
   const entries=new Map(),duplicate=new Set();
   for(const r of Array.isArray(results)?results:[]){
     if(!r||!Number.isInteger(r.from))continue;
     if(entries.has(r.from))duplicate.add(r.from);else entries.set(r.from,r);
   }
   return rows.filter(row=>{
     const r=entries.get(row.from);
     if(!r||duplicate.has(row.from)||r.verdict!=='pass'||typeof r.answer!=='string'||!r.answer.trim())return false;
     return fields.some(k=>row[k])?r.answer.trim().toUpperCase()===row.answer:key(r.answer)===key(row.answer);
   }).map(row=>({...row,_verified:true}));
 }
 function currentSource(row,bank){
   const matches=(Array.isArray(bank)?bank:[]).filter(q=>q&&q.id!=null&&String(q.id)===String(row?._source));
   return matches.length===1&&signature(matches[0])===row?._sourceSig;
 }
 function canSave(row,bank){return currentSource(row,bank)&&!bank.some(q=>questionKey(q.question)===questionKey(row.question));}
 return Object.freeze({key,questionKey,weakSources,signature,sources,validate,verify,verifyIndependent,currentSource,canSave});
});
