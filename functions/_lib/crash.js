// 앱 오류 알림 (v20261229-H). 공부 내용이 섞이지 않게, 정해진 칸에 정해진 꼴만 받는다. 누가 보냈는지는 받지도 남기지도 않는다.
const KEEP=60*86400000,KINDS=['error','reject','save','boot','sync'],SCREENS=['picker','review','course','test','game','exam','memo','journal','input','settings','other'];
export const CRASH_MAX=300,CRASH_DAILY=500;
export function crashRow(d){
  if(!d||typeof d!=='object')return null;
  const ok=(v,re)=>typeof v==='string'&&re.test(v);
  return KINDS.includes(d.kind)&&SCREENS.includes(d.screen)&&ok(d.name,/^[A-Za-z]{0,40}$/)&&ok(d.msg,/^[\x20-\x7e]{0,120}$/)&&ok(d.at,/^(?:[\w.-]{1,40}:\d{1,7}:\d{1,7})?$/)&&ok(d.build,/^202[0-9]{5}-INT[0-9]{1,5}-[A-Z0-9-]{1,40}$/)
    ?{kind:d.kind,screen:d.screen,name:d.name,msg:d.msg,at:d.at,build:d.build}:null;
}
export function crashTables(sql){
  sql.exec('CREATE TABLE IF NOT EXISTS crash (sig TEXT PRIMARY KEY,kind TEXT NOT NULL,screen TEXT NOT NULL,name TEXT NOT NULL,msg TEXT NOT NULL,at TEXT NOT NULL,build TEXT NOT NULL,first INTEGER NOT NULL,last INTEGER NOT NULL,n INTEGER NOT NULL)');
  sql.exec('CREATE TABLE IF NOT EXISTS crash_day (day TEXT PRIMARY KEY,n INTEGER NOT NULL)');
}
// 같은 오류는 한 줄에 횟수만 더한다. 하루에 받는 수와 줄 수를 막아 누가 마구 보내도 장부가 불어나지 않는다.
export function crashAdd(sql,p,day,now){
  const one=(q,...a)=>sql.exec(q,...a).toArray()[0];
  if((one('SELECT n FROM crash_day WHERE day=?',day)?.n||0)>=CRASH_DAILY)return [429,{error:'crash_limit'}];
  sql.exec('DELETE FROM crash_day WHERE day<>?',day);
  sql.exec('INSERT INTO crash_day VALUES(?,1) ON CONFLICT(day) DO UPDATE SET n=n+1',day);
  sql.exec('DELETE FROM crash WHERE last<?',now-KEEP);
  const sig=[p.kind,p.name,p.msg,p.at,p.build].join('|');
  if(!one('SELECT sig FROM crash WHERE sig=?',sig)&&one('SELECT COUNT(*) AS n FROM crash').n>=CRASH_MAX)return [429,{error:'crash_limit'}];
  sql.exec('INSERT INTO crash VALUES(?,?,?,?,?,?,?,?,?,1) ON CONFLICT(sig) DO UPDATE SET n=n+1,last=excluded.last,screen=excluded.screen',sig,p.kind,p.screen,p.name,p.msg,p.at,p.build,now,now);
  return [200,{ok:true}];
}
export const crashList=sql=>sql.exec('SELECT kind,screen,name,msg,at,build,first,last,n FROM crash ORDER BY last DESC LIMIT 100').toArray();
