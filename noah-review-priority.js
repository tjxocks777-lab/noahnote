/* Pure review scoring and spacing; no writes. */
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
  /* 단어마다 다른 복습 간격 (FSRS-6 식과 기본값, 목표 기억률 90%. 출처 open-spaced-repetition/ts-fsrs, MIT).
     q.mem = [기억이 버티는 날수, 어려움 1~10, 마지막으로 맞힌 날, 그때까지 틀린 횟수].
     맞혔을 때만 다시 적고, 그 사이의 오답은 lastWrong 과 wrongCount 로 되짚는다. 그래서 시험이나 게임, 옛 버전 기기에서 틀린 것도 빠지지 않는다. */
  const W=[0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542];
  const LADDER=[1,1,3,7,14,30,60,120],GROW=2.5,LONGEST=120;
  const FACTOR=0.9**(-1/W[20])-1,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const firstHard=g=>W[4]-Math.exp(W[5]*(g-1))+1;
  function memStep(m,g,gap){
    if(!m)return [W[g-1],clamp(firstHard(g),1,10)];
    const [s,d]=m,r=(1+FACTOR*Math.max(0,gap)/s)**-W[20];
    const hard=clamp(W[7]*firstHard(4)+(1-W[7])*(d-W[6]*(g-3)*(10-d)/9),1,10);
    const next=g>1?s*(1+Math.exp(W[8])*(11-d)*s**-W[9]*(Math.exp(W[10]*(1-r))-1)*(g===2?W[15]:1))
      :Math.min(s/Math.exp(W[17]*W[18]),W[11]*d**-W[12]*((s+1)**W[13]-1)*Math.exp(W[14]*(1-r)));
    return [clamp(next,0.1,36500),hard];
  }
  // 오늘 맞힌 q(채점이 끝난 뒤)의 새 기억 상태와 다음 복습까지의 날수. q 는 고치지 않는다.
  function memory(q,t,slow){
    const now=day(t);if(!Number.isFinite(now))return null;
    const misses=Math.max(0,Math.floor(Number(q?.wrongCount)||0)),wrong=day(q?.lastWrong);
    const missed=Number.isFinite(wrong)&&wrong<now?wrong:NaN;
    let m=null,last=NaN,lapses=0;
    const a=q?.mem;
    if(Array.isArray(a)&&a.length===4&&a[0]>0&&a[1]>=1&&a[1]<=10&&day(a[2])<now&&a[3]>=0){
      m=[Math.min(LONGEST,Number(a[0])),Number(a[1])];last=day(a[2]);
      lapses=missed>last?Math.max(1,misses-a[3]):0;
    }else{
      // 기록이 아직 없는 단어는 지금까지의 연속 정답 횟수와 틀린 횟수에서 시작한다.
      const run=Math.max(0,Math.floor(Number(q?.correctCount)||0)-1);
      for(let i=0;i<Math.min(misses,5);i++)m=memStep(m,1,1);
      if(run>0){
        const gap=LADDER[Math.min(run,LADDER.length)-1],before=log(q,t).filter(r=>day(r[0])<now).at(-1);
        m=[gap,m?m[1]:clamp(firstHard(3),1,10)];last=before?day(before[0]):now-gap;
      }else if(m)last=Number.isFinite(missed)?missed:now-1;
    }
    for(let i=Math.min(lapses,5);i>0;i--)m=memStep(m,1,i===Math.min(lapses,5)?Math.max(1,missed-last-(i-1)):1);
    if(lapses)last=missed;
    const hit=day(log(q,t).filter(r=>r[1]===1&&day(r[0])<now).at(-1)?.[0]);   // 옛 버전 기기에서 맞힌 날
    if(m&&hit>last)last=hit;
    // 찍어서 맞힌 날은 기억한 것으로 치지 않는다.
    const guess=day(q?.guessDay);
    if(m&&guess<now&&guess>=last){m[0]=Math.min(m[0],1);last=guess;}
    const gap=m?Math.max(1,now-last):0,from=m?m[0]:0;
    m=memStep(m,slow?2:3,gap);
    // 넷 중 고르기는 찍어서도 맞으므로 한 번에 2.5배보다 멀리 미루지 않는다.
    m[0]=Math.min(m[0],Math.max(2,GROW*gap,from),LONGEST);
    const round=x=>Math.round(x*100)/100;
    return {mem:[round(m[0]),round(m[1]),t,misses],days:clamp(Math.round(m[0]),1,LONGEST)};
  }
  root.NoahReviewPriority=Object.freeze({day,log,evidence,risk,rank,reorder,memStep,memory});
})(globalThis);
