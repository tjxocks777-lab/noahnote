import { DurableObject } from 'cloudflare:workers';
// 이어 듣기 시험판. 쓰는 앱(noahnote)과 저장 공간, 동기화, 비밀 키를 함께 쓰지 않는다. 앱 파일은 정해진 커밋에서 처음 한 번만 받아 둔다.
// 노아의 목소리는 말하기 시험판(noahnote-try-db3233cda5, 묶음 VOICE)에 부탁해 만들고, 한 번 만든 소리는 여기에 담아 두고 다시 쓴다.
const C='__SHA__',SRC=c=>['https://cdn.jsdelivr.net/gh/tjxocks777-lab/noahnote@'+c+'/','https://raw.githubusercontent.com/tjxocks777-lab/noahnote/'+c+'/'];
const NAME=/^[\w-][\w.-]*\.(js|mjs|css|png|jpg|webp|icc|webmanifest|html|mp3)$/,ADD=new Set(['seed.js','listen.js','listen.css','noah-listen.jpg','clips.json']),DAY_CHARS=6000;
const TYPE={js:'text/javascript; charset=utf-8',mjs:'application/javascript',css:'text/css; charset=utf-8',png:'image/png',jpg:'image/jpeg',webp:'image/webp',icc:'application/octet-stream',webmanifest:'application/manifest+json',html:'text/html; charset=utf-8',mp3:'audio/mpeg'};
export class Files extends DurableObject{
  constructor(c,e){super(c,e);this.sql=c.storage.sql;this.busy=new Map();
    this.sql.exec('CREATE TABLE IF NOT EXISTS f(n TEXT,i INTEGER,b BLOB,PRIMARY KEY(n,i))');this.sql.exec('CREATE TABLE IF NOT EXISTS say(k TEXT PRIMARY KEY,b BLOB)');this.sql.exec('CREATE TABLE IF NOT EXISTS used(d TEXT PRIMARY KEY,n INTEGER)');}
  async file(n){
    let p=this.sql.exec('SELECT b FROM f WHERE n=? ORDER BY i',C+'/'+n).toArray().map(x=>x.b);
    if(!p.length){
      const src=SRC(C);let g;for(let k=0;k<6;k++){g=await fetch(src[k%2]+(ADD.has(n)?'drafts/listen/':'')+n);if(g.ok)break;await new Promise(r=>setTimeout(r,250*(k+1)));}
      if(!g.ok)return {status:g.status===404?404:502};
      const a=await g.arrayBuffer();for(let i=0;i*1e6<a.byteLength;i++)p.push(a.slice(i*1e6,(i+1)*1e6));
      this.ctx.storage.transactionSync(()=>p.forEach((b,i)=>this.sql.exec('INSERT OR REPLACE INTO f VALUES(?,?,?)',C+'/'+n,i,b)));
    }
    return {status:200,body:await new Blob(p).arrayBuffer()};
  }
  sound(k){return this.sql.exec('SELECT b FROM say WHERE k=?',k).toArray()[0]?.b;}
  async make({text,lang}){   // 하루에 새로 만드는 글자 수를 막아 둔다
    const k=lang+'|'+text;if(this.busy.has(k))return this.busy.get(k);
    const day=new Date().toISOString().slice(0,10),used=this.sql.exec('SELECT n FROM used WHERE d=?',day).toArray()[0]?.n||0;if(used+text.length>DAY_CHARS)return 429;
    this.sql.exec('INSERT INTO used VALUES(?,?) ON CONFLICT(d) DO UPDATE SET n=n+excluded.n',day,text.length);
    const p=(async()=>{try{const r=await this.env.VOICE.fetch('https://voice/api/noah-voice',{method:'POST',headers:{origin:'https://voice','Content-Type':'application/json'},body:JSON.stringify({text,lang})});
      if(!r.ok||!/^audio\//.test(r.headers.get('content-type')||'')){this.sql.exec('UPDATE used SET n=n-? WHERE d=?',text.length,day);return r.status;}
      const b=await r.arrayBuffer();if(b.byteLength<400)return 502;this.sql.exec('INSERT OR REPLACE INTO say VALUES(?,?)',k,b);return 200;}catch(_){return 502;}})();
    this.busy.set(k,p);try{return await p;}finally{this.busy.delete(k);}
  }
  async listen(items,most=8){
    const miss=items.filter(x=>!this.sound(x.lang+'|'+x.text)).slice(0,most),codes=[];
    for(let i=0;i<miss.length;i+=4){const got=await Promise.all(miss.slice(i,i+4).map(x=>this.make(x)));codes.push(...got);if(got.includes(429))break;}
    const out=[];for(const x of items){const b=this.sound(x.lang+'|'+x.text),n=new Uint8Array(4);new DataView(n.buffer).setUint32(0,b?.byteLength||0,true);out.push(n);if(b)out.push(b);}
    return {pack:await new Blob(out).arrayBuffer(),codes};
  }
  /* 예시 공책의 소리를 미리 만들어 두고, 만든 소리가 읽을 글과 맞는지 받아 적어 본다 */
  async warm(){
    const list=JSON.parse(new TextDecoder().decode((await this.file('clips.json')).body)),{codes}=await this.listen(list,24),have=list.filter(x=>this.sound(x.lang+'|'+x.text));
    const row=have.map(x=>{const b=new Uint8Array(this.sound(x.lang+'|'+x.text));return [x.text,b.length,[...b.slice(0,4)].map(v=>v.toString(16)).join(' ')];});
    return {want:list.length,have:have.length,codes,used:this.sql.exec('SELECT * FROM used').toArray(),row};
  }
  async hear(keys){
    const out=[];for(const k of keys){const b=this.sound(k);if(!b){out.push([k,null]);continue;}const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));
      try{out.push([k,(await this.env.AI.run('@cf/openai/whisper-large-v3-turbo',{audio:btoa(s),language:k.slice(0,2)})).text.trim()]);}catch(e){out.push([k,String(e).slice(0,80)]);}}
    return out;
  }
}
const J=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export default{
  async fetch(q,env){
    const u=new URL(q.url),p=u.pathname,box=env.FILES.get(env.FILES.idFromName('1'));
    if(p==='/again')return new Response(null,{status:302,headers:{Location:'/','Clear-Site-Data':'"storage"','Cache-Control':'no-store'}});
    if(p==='/api/listen'&&q.method==='POST'){
      if(q.headers.get('origin')!==u.origin||Number(q.headers.get('content-length')||0)>120000)return J({error:'시험 화면에서만 써요.'},403);
      const b=await q.json().catch(()=>null),items=b?.items;
      if(!Array.isArray(items)||!items.length||items.length>400||items.some(x=>typeof x?.text!=='string'||!x.text||x.text.length>200||!['ko','en'].includes(x.lang)))return J({error:'읽을 수 없는 글이에요.'},400);
      return new Response((await box.listen(items.map(x=>({text:x.text,lang:x.lang})))).pack,{headers:{'Content-Type':'application/octet-stream','Cache-Control':'no-store'}});
    }
    if(p.startsWith('/api'))return J({error:'시험판에서는 쓸 수 없어요.'},503);
    const key=p.slice(1)||'index.html';if(!NAME.test(key)||key==='sw.js')return new Response(null,{status:404});
    const f=await box.file(key);if(f.status!==200)return new Response(null,{status:f.status});
    const h={'Content-Type':TYPE[key.split('.').pop()],'Cache-Control':'no-cache','X-Robots-Tag':'noindex','X-Files':C.slice(0,7)};
    if(key==='index.html'){const t=new TextDecoder().decode(f.body),i=t.lastIndexOf('</body>');return new Response(t.slice(0,i)+'<link rel="stylesheet" href="listen.css"><script src="listen.js"></script><script src="seed.js"></script>'+t.slice(i),{headers:h});}
    return new Response(f.body,{headers:h});
  },
  async scheduled(_,env){   // 올린 뒤 몇 분만 켜 둔다. 결과는 KV 의 report 에 적는다
    const box=env.FILES.get(env.FILES.idFromName('1')),r=await box.warm();
    if(r.have===r.want&&env.AI&&!(await env.REPORT.get('hear')))await env.REPORT.put('hear',JSON.stringify(await box.hear(r.row.map(x=>(/[가-힣]/.test(x[0])?'ko|':'en|')+x[0]).filter((_,i)=>i%4===0))));
    r.page=[];for(const n of ['','listen.js','listen.css','seed.js','noah-listen.jpg','noah-face.webp','noah-simple.js'])try{const x=await this.fetch(new Request('https://t/'+n),env),b=await x.arrayBuffer();r.page.push([n,x.status,b.byteLength,x.headers.get('x-files')]);}catch(e){r.page.push([n,String(e)]);}
    await env.REPORT.put('report',JSON.stringify(r));
  }
};
