// 아이디·비밀번호 계정 장부 (v20261229-C). AIQuotaLedger 의 SQLite 안에서 돈다. KV 와 달리 바로 일치해서 같은 아이디가 둘 생기지 않는다.
// 비밀번호는 오지 않는다. 기기에서 만든 확인값의 해시와, 기기에서만 풀 수 있는 암호문(box)만 둔다.
// 비밀번호 찾기 (v20261230-D): 되찾을 때 쓸 열쇠(keep)는 서버 비밀값으로 한 번 더 잠근 채로 account_rescue 에 둔다. 확인 코드는 해시만 둔다.
const WINDOW=15*60000, DAY=86400000;
const LIMITS={name:10, near:30, any:60, signup:10, accounts:5000};
const RESCUE=3*DAY;   // 관리자가 만든 확인 코드가 살아 있는 동안   // 15분에 한 사람이 한 아이디로 / 여러 아이디로 / 모두가 한 아이디로 틀린 횟수, 하루 가입 수
export function accountTables(sql){
  sql.exec('CREATE TABLE IF NOT EXISTS account (name TEXT PRIMARY KEY,proof TEXT NOT NULL,box TEXT NOT NULL,rev INTEGER NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL)');
  sql.exec('CREATE TABLE IF NOT EXISTS account_try (id TEXT PRIMARY KEY,n INTEGER NOT NULL,until INTEGER NOT NULL)');
  sql.exec('CREATE TABLE IF NOT EXISTS account_rescue (name TEXT PRIMARY KEY,keep TEXT NOT NULL,pass TEXT NOT NULL,code TEXT,until INTEGER NOT NULL DEFAULT 0,own TEXT)');
}
// p: {name, proof(해시), ip(해시), box, rev, next(해시)}  →  [상태, 본문]
export function accountOp(sql,op,p,now){
  const one=(q,...a)=>sql.exec(q,...a).toArray()[0];
  // 관리자만 부른다 (functions/api/beta.js 가 관리자 키를 확인한 뒤). 바깥 주소 /api/account 로는 올 수 없다
  if(op==='list')return [200,{ids:sql.exec('SELECT a.name,a.created,a.updated,r.name IS NOT NULL AS ready,CASE WHEN r.until>? THEN r.until ELSE 0 END AS until,t.label FROM account a LEFT JOIN account_rescue r ON r.name=a.name LEFT JOIN tester t ON t.id=r.pass ORDER BY a.updated DESC LIMIT 200',now).toArray()}];
  if(op==='peek'){const r=one('SELECT r.keep FROM account a JOIN account_rescue r ON r.name=a.name WHERE a.name=?',p.name);return r?[200,{keep:r.keep}]:[409,{error:'no_keep'}];}
  if(op==='issue'){sql.exec('UPDATE account_rescue SET code=?,until=? WHERE name=?',p.code,now+RESCUE,p.name);return [200,{until:now+RESCUE}];}
  const tries=id=>one('SELECT n FROM account_try WHERE id=? AND until>?',id,now)?.n||0;
  const count=(id,ms)=>sql.exec('INSERT INTO account_try VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET n=n+1',id,now+ms);
  sql.exec('DELETE FROM account_try WHERE until<=?',now);
  const mine='n:'+p.ip+':'+p.name, near='i:'+p.ip, any='a:'+p.name, joined='s:'+p.ip;
  if(tries(mine)>=LIMITS.name||tries(near)>=LIMITS.near||tries(any)>=LIMITS.any)return [429,{error:'slow',message:'여러 번 틀려서 잠시 멈췄어요. 15분 뒤에 다시 해 주세요.'}];
  const row=one('SELECT * FROM account WHERE name=?',p.name);
  const wrong=()=>{count(mine,WINDOW);count(near,WINDOW);count(any,WINDOW);};
  const keep=()=>{if(p.keep)sql.exec('INSERT INTO account_rescue(name,keep,pass) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET keep=excluded.keep,pass=excluded.pass',p.name,p.keep,p.pass);};
  // 비밀번호 대신 확인 코드로 온 경우. 아이디가 없는지, 코드가 틀렸는지, 끝났는지는 구별해 알려 주지 않는다
  if(op==='find'||op==='reset'){
    const r=row&&one('SELECT * FROM account_rescue WHERE name=?',p.name);
    if(!r||!p.code||!(r.code===p.code&&r.until>now||r.own===p.code)){wrong();return [403,{error:'code',message:'아이디나 코드가 달라요. 코드 기간이 끝났다면 새로 받아 주세요.'}];}
    if(op==='find')return [200,{keep:r.keep,rev:row.rev}];
    if(row.rev!==p.rev)return [409,{error:'changed'}];
    sql.exec('UPDATE account SET proof=?,box=?,rev=rev+1,updated=? WHERE name=?',p.next,p.box,now,p.name);
    keep();sql.exec('UPDATE account_rescue SET code=NULL,until=0,own=NULL WHERE name=?',p.name);   // 쓴 코드는 다시 못 쓴다
    return [200,{rev:row.rev+1}];
  }
  if(op==='signup'){
    if(row){
      // 응답만 못 받고 다시 누른 경우. 같은 비밀번호면 이미 만든 계정을 그대로 돌려준다
      if(row.proof===p.proof)return [200,{box:row.box,rev:row.rev,again:true}];
      wrong();return [409,{error:'taken',message:'이미 쓰고 있는 아이디예요. 내 아이디라면 로그인을 눌러 주세요.'}];
    }
    if(tries(joined)>=LIMITS.signup)return [429,{error:'slow',message:'오늘은 아이디를 더 만들 수 없어요. 내일 다시 해 주세요.'}];
    if(one('SELECT COUNT(*) AS n FROM account').n>=LIMITS.accounts)return [409,{error:'full',message:'지금은 아이디를 더 만들 수 없어요.'}];
    count(joined,DAY);
    sql.exec('INSERT INTO account(name,proof,box,rev,created,updated) VALUES(?,?,?,1,?,?)',p.name,p.proof,p.box,now,now);
    keep();return [200,{box:p.box,rev:1}];
  }
  if(!row||row.proof!==p.proof){wrong();return [403,{error:'login',message:'아이디나 비밀번호가 달라요.'}];}
  if(op==='login')return [200,{box:row.box,rev:row.rev}];
  if(op==='delete'){sql.exec('DELETE FROM account WHERE name=?',p.name);sql.exec('DELETE FROM account_rescue WHERE name=?',p.name);return [200,{ok:true}];}
  if(op==='own'){
    if(!one('SELECT name FROM account_rescue WHERE name=?',p.name))return [409,{error:'no_keep'}];
    sql.exec('UPDATE account_rescue SET own=? WHERE name=?',p.code,p.name);return [200,{ok:true}];
  }
  // save·password: 다른 기기가 먼저 바꿨으면 덮어쓰지 않고 지금 것을 돌려준다
  if(row.rev!==p.rev)return [409,{error:'changed',box:row.box,rev:row.rev}];
  if(op==='keep'){keep();return [200,{ok:true}];}
  keep();if(op==='password')sql.exec('UPDATE account_rescue SET code=NULL,until=0 WHERE name=?',p.name);
  sql.exec('UPDATE account SET proof=?,box=?,rev=rev+1,updated=? WHERE name=?',op==='password'?p.next:row.proof,p.box,now,p.name);
  return [200,{rev:row.rev+1}];
}
