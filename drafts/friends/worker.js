// 친구와 같이 공부하기 시험판 (v20261231-C). 쓰는 앱(noahnote)과 저장 공간, 동기화, 비밀 키를 함께 쓰지 않는다. 앱 파일은 정해진 커밋에서 처음 한 번만 받아 둔다.
// 같은 코드를 주소 둘(noahnote-try-friends, noahnote-try-friends-2)에 올린다. 뒤의 것은 '친구 폰'이라 브라우저 저장 공간이 다르고, 모임(STUDY_ROOM)은 앞의 것을 같이 쓴다.
import { DurableObject } from 'cloudflare:workers';
import { onRequest } from '../../functions/api/friends.js';
import { TrialRoom } from './trial.js';
const C='__COMMIT__',SRC=c=>['https://cdn.jsdelivr.net/gh/tjxocks777-lab/noahnote@'+c+'/','https://raw.githubusercontent.com/tjxocks777-lab/noahnote/'+c+'/'];
const NAME=/^[\w-][\w.-]*\.(js|mjs|css|png|jpg|webp|icc|webmanifest|html|mp3|json)$/,ADD=new Set(['seed.js']);
const TYPE={js:'text/javascript; charset=utf-8',mjs:'application/javascript',css:'text/css; charset=utf-8',png:'image/png',jpg:'image/jpeg',webp:'image/webp',icc:'application/octet-stream',webmanifest:'application/manifest+json',html:'text/html; charset=utf-8',mp3:'audio/mpeg',json:'application/json'};
export {TrialRoom};
export class Files extends DurableObject{
  constructor(c,e){super(c,e);this.sql=c.storage.sql;this.sql.exec('CREATE TABLE IF NOT EXISTS f(n TEXT,i INTEGER,b BLOB,PRIMARY KEY(n,i))');}
  async fetch(r){
    const u=new URL(r.url),n=u.pathname.slice(1),src=SRC(u.searchParams.get('c'));let p=this.sql.exec('SELECT b FROM f WHERE n=? ORDER BY i',n).toArray().map(x=>x.b);
    if(!p.length){
      let g;for(let k=0;k<6;k++){g=await fetch(src[k%2]+(ADD.has(n)?'drafts/friends/':'')+n);if(g.ok)break;await new Promise(r=>setTimeout(r,250*(k+1)));}
      if(!g.ok)return new Response(null,{status:g.status===404?404:502});
      const a=await g.arrayBuffer();for(let i=0;i*1e6<a.byteLength;i++)p.push(a.slice(i*1e6,(i+1)*1e6));
      this.ctx.storage.transactionSync(()=>p.forEach((b,i)=>this.sql.exec('INSERT OR REPLACE INTO f VALUES(?,?,?)',n,i,b)));
    }
    return new Response(new Blob(p));
  }
}
export default{async fetch(q,env){
  const p=new URL(q.url).pathname,get=k=>env.FILES.get(env.FILES.idFromName('1:'+C)).fetch('https://f/'+k+'?c='+C);
  if(p==='/again')return new Response(null,{status:302,headers:{Location:'/','Clear-Site-Data':'"storage"','Cache-Control':'no-store'}});
  if(p==='/api/friends')return onRequest({request:q,env});
  if(p.startsWith('/api'))return Response.json({error:'시험판에서는 쓸 수 없어요.'},{status:503});
  const key=p.slice(1)||'index.html';if(!NAME.test(key)||key==='sw.js')return new Response(null,{status:404});
  const f=await get(key);if(!f.ok)return new Response(null,{status:f.status});
  const h={'Content-Type':TYPE[key.split('.').pop()],'Cache-Control':'no-cache','X-Robots-Tag':'noindex','X-Files':C.slice(0,7)};
  if(key==='index.html'){const t=await f.text(),i=t.lastIndexOf('</body>');return new Response(t.slice(0,i)+'<script src="seed.js"></script>'+t.slice(i),{headers:h});}
  return new Response(f.body,{headers:h});
}};
