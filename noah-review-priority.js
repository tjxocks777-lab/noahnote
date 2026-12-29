/* Pure review scoring; no writes, no inferred retention metrics. */
(function(root){
  'use strict';
  const DAY=86400000;
  // 같은 날짜를 카드 수만큼 되풀이해 묻는다. 한 번 센 답은 적어 둔다 (v20261229-G)
  const seen=new Map();
  function day(s){
    if(typeof s!=='string')return NaN;
    let n=seen.get(s);
    if(n===undefined){n=count(s);if(seen.size>4000)seen.clear();seen.set(s,n);}
    return n;
  }
  function count(s){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;
    const ms=Date.parse(s+'T00:00:00Z');
    return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===s?ms/DAY:NaN;
  }
  function log(q,t){
    const end=day(t), byDay=new Map();
    if(!Number.isFinite(end))return [];
    for(const a of Array.isArray(q?.recall)?q.recall:[]){
      if(!Array.isArray(a)||![0,1,false,true].includes(a[1]))continue;
      const when=day(a[0]);if(!Number.isFinite(when)||when>end)continue;
      const row=[a[0],Number(a[1]),a[2],a[3],a[4]],old=byDay.get(a[0]);
      // A duplicate from another device must not erase a failed recall.
      // Conflicting estimates must not invent a slow attempt or chosen answer.
      if(!old)byDay.set(a[0],row);
      else{
        const sameHit=old[1]===row[1],sameTime=old[2]===row[2];
        byDay.set(a[0],[a[0],Math.min(old[1],row[1]),sameHit&&sameTime?row[2]:undefined,sameHit&&sameTime&&old[3]===row[3]?row[3]:undefined,sameHit&&old[4]===row[4]?row[4]:undefined]);
      }
    }
    return [...byDay.values()].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).slice(-6);
  }
  function marker(s,now,last,success,limit){
    const m=day(s), age=now-m;
    return Number.isFinite(m)&&age>=0&&age<=limit&&(!Number.isFinite(last)||m>=last)&&(!Number.isFinite(success)||m>=success);
  }
  // Dated recall is evidence even if a legacy device omitted lastWrong/studyDay.
  function evidence(q,t,rows=log(q,t)){
    const end=day(t),valid=d=>Number.isFinite(day(d))&&day(d)<=end;
    const latest=rows.at(-1)?.[0]||'',miss=rows.filter(r=>r[1]===0).at(-1)?.[0]||'';
    const wrong=[miss,valid(q?.lastWrong)?q.lastWrong:''].sort().at(-1);
    const success=rows.filter(r=>r[1]===1).at(-1)?.[0]||'';
    return {latest,wrong,success,game:valid(q?.gameMissDay)?q.gameMissDay:''};
  }
  function risk(q,t,lastStudy,normalizedRows){
    const now=day(t), rows=(normalizedRows??log(q,t)).filter(a=>now-day(a[0])<=30).slice(-4);
    const last=rows.at(-1), success=rows.filter(a=>a[1]===1).at(-1)?.[0];
    const lastDay=day(lastStudy),successDay=day(success);
    const wrongDay=evidence(q,t,normalizedRows??log(q,t)).wrong;
    const failed=marker(wrongDay,now,lastDay,successDay,14);
    const game=marker(q.gameMissDay,now,lastDay,successDay,7);
    const guess=marker(q.guessDay,now,lastDay,successDay,30);
    const stuck=rows.filter(a=>a[1]===0).length>=2&&!rows.slice(-2).every(a=>a[1]===1);
    // The recorded slow flag already requires the app's valid timing baseline.
    const slow=last?.[1]===1&&last[3]===1&&Number.isFinite(last[2])&&last[2]>=0.4&&last[2]<=180&&last[0]===lastStudy;
    const paper=!!q.scanWrong&&!q.lastReviewed&&!q.studyDay;
    const old=!q.mastered&&Number(q.wrongCount)>1&&Number(q.correctCount||0)<2&&!rows.length;
    const reason=guess?'찍어서 맞힘':stuck?'반복 오답':failed?'최근 오답':game?'게임에서 실수':paper?'오답 표시':slow?'평소보다 오래 걸림':old?'이전 오답':'';
    return {reason,score:(guess?6:0)+(stuck?8:0)+(failed?5:0)+(game?3:0)+(paper?3:0)+(slow?2:0)+(old?1:0),failed,wrongDay};
  }
  function rank(q,t,r){
    const due=day(q.nextReviewDate), now=day(t);
    const overdue=Number.isFinite(due)&&Number.isFinite(now)?Math.max(0,Math.min(30,now-due)):0;
    const yesterday=r.failed===true&&now-day(r.wrongDay||q.lastWrong)===1;
    return {urgent:+yesterday, overdue, weight:Math.max(0,Number(r.score)||0)*3+overdue*2, due:Number.isFinite(due)?due:Infinity};
  }
  function reorder(ids, byId,t,get){
    return ids.map((id,i)=>({id,i,r:rank(byId.get(id)||{},t,get(id)||{})})).sort((a,b)=>b.r.urgent-a.r.urgent||b.r.weight-a.r.weight||a.r.due-b.r.due||a.i-b.i).map(e=>e.id);
  }
  root.NoahReviewPriority=Object.freeze({day,log,evidence,risk,rank,reorder});
})(globalThis);
