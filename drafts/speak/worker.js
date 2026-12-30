// 말하기 세 가지(설명하기, 따라 말하기, 노아와 대화하기)를 폰에서 써 보는 시험 주소. 쓰는 앱(noahnote)과 저장 공간, 동기화, 비밀 키를 함께 쓰지 않는다.
// 화면은 SHA 커밋의 파일을 처음 한 번만 받아 KV 에 담아 두고 그 뒤로는 KV 에서 내준다. GitHub 에서 늘 읽으면 폰에서 막히는 일이 있었다. 그리고, AI 는 GEMINI_API_KEY 가 있으면 Gemini, 없으면 Cloudflare AI(위스퍼 + 젬마)가 답한다.
const SHA='__SHA__';   // 올릴 때 그 커밋 번호로 바꾼다
const TYPE={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',png:'image/png',webp:'image/webp',webmanifest:'application/manifest+json',icc:'application/vnd.iccprofile'};
const FROM=['https://raw.githubusercontent.com/tjxocks777-lab/noahnote/'+SHA+'/','https://cdn.jsdelivr.net/gh/tjxocks777-lab/noahnote@'+SHA+'/'];
const J=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
// /noah(영어 대화), /history(한국사), /bio(생명과학): 누르면 노아가 바로 나오는 주소. 예시 공책과 바로 열기는 그 커밋의 drafts/speak/try.js 에 있다
const VEIL='<style>#noah-veil{position:fixed;inset:0;z-index:2147483000;display:grid;place-content:center;justify-items:center;gap:14px;background:#f5cebd;color:#23211e;font:700 18px/1.5 "Gothic A1","Noto Sans KR",sans-serif;text-align:center}#noah-veil i{width:220px;height:220px;background:url(noah-face.webp) 0 0/500% 100% no-repeat}#noah-veil button+button{background:#fffefb}#noah-veil button{min-width:220px;min-height:52px;padding:0 24px;border:0;border-radius:6px;background:#ffdc80;color:#23211e;font:inherit}</style><div id="noah-veil"><i></i><span>노아를 부르고 있어요</span></div>';
async function listen(body,env,ctx){
  const parts=body?.messages?.[0]?.content,wav=parts?.find?.(p=>p.type==='audio')?.source?.data||'',prompt=parts?.find?.(p=>p.type==='text')?.text||'';
  const kind=prompt.includes('학생에게 배우는 중입니다')?'teach':prompt.includes('요점과 비교하세요')?'say':prompt.includes('영어 문장을 소리 내어 읽은 녹음')?'echo':prompt.startsWith("당신은 '노아'입니다")?'talk':'';
  if(!kind||prompt.length>9000||parts.some(p=>p.type==='image'))return J({error:'시험 주소에서는 말하기만 써 볼 수 있어요.'},400);
  const done=(text,model)=>J({content:[{type:'text',text}],stop_reason:'end_turn',model});
  if(env.GEMINI_API_KEY){
    const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({contents:[{role:'user',parts:[...(wav?[{inline_data:{mime_type:'audio/wav',data:wav}}]:[]),{text:prompt}]}],generationConfig:{maxOutputTokens:2000,temperature:.1,responseMimeType:'application/json'}})});
    const d=await r.json().catch(()=>({})),text=(d.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');
    return r.ok&&text?done(text,'gemini'):J({error:'Gemini가 답하지 못했어요 ('+r.status+')'},502);
  }
  let heard='',ask=prompt;
  if(kind==='teach'&&wav){
    const note=JSON.parse(prompt.slice(prompt.lastIndexOf('\n')+1));
    const w=await env.AI.run('@cf/openai/whisper-large-v3-turbo',{audio:wav,language:'ko',vad_filter:true,initial_prompt:note.단원+', '+note.이름+' 설명.'});
    heard=String(w?.text||'').trim();if(!heard)return done('{"heard":"","points":[]}','whisper');
    ask=prompt.replace('녹음을 듣고','받아 적은 글을 읽고').replace(/^heard는 .*$/m,'heard는 빈 문자열입니다.')+'\n받아 적는 기계가 소리가 비슷한 다른 낱말로 잘못 적었을 수 있습니다. 소리가 비슷하면 맞게 말한 것으로 보고 wrong에 넣지 않습니다.\n학생이 말한 것을 받아 적은 글: '+JSON.stringify(heard);
  }
  if((kind==='talk'||kind==='echo')&&wav){
    const w=await env.AI.run('@cf/openai/whisper-large-v3-turbo',{audio:wav,language:'en',vad_filter:true});heard=String(w?.text||'').trim();
    if(kind==='echo'||!heard)return done(JSON.stringify({heard}),'whisper');
    ask=prompt.replace('녹음된 친구의 말을 듣고','받아 적은 친구의 말을 읽고').replace(/^heard는 .*$/m,'heard는 빈 문자열입니다.')+'\n받아 적은 친구의 말: '+JSON.stringify(heard);
  }
  if(kind==='say'&&wav){
    const note=JSON.parse(prompt.slice(prompt.lastIndexOf('\n')+1));
    const w=await env.AI.run('@cf/openai/whisper-large-v3-turbo',{audio:wav,language:'ko',vad_filter:true,initial_prompt:'영어 문법 '+note.이름+' 설명. '+[...new Set(JSON.stringify(note.요점).match(/[A-Za-z]{2,}/g)||[])].join(', ').slice(0,200)});
    heard=String(w?.text||'').trim();if(!heard)return done('{"heard":"","points":[]}','whisper');
    ask=prompt.replace('녹음을 듣고','받아 적은 글을 읽고').replace(/^heard는 .*$/m,'heard는 빈 문자열입니다.')+'\n받아 적은 글에는 who가 후, which가 위치, that이 댓처럼 한글 소리로 적혀 있을 수 있습니다. 이것은 틀린 말이 아니니 wrong에 넣지 않습니다.\n학생이 말한 것을 받아 적은 글: '+JSON.stringify(heard);
  }
  if(body.stream===true&&(kind==='talk'||kind==='teach')){   // 글이 만들어지는 대로 흘려보낸다: {heard} 한 번, {text} 여러 번, 끝에 {done} 이나 {error}
    const s=await env.AI.run('@cf/google/gemma-4-26b-a4b-it',{messages:[{role:'user',content:ask}],max_tokens:1500,temperature:kind==='talk'?.6:.1,stream:true,chat_template_kwargs:{enable_thinking:false}});
    const {readable,writable}=new TransformStream(),w=writable.getWriter(),enc=new TextEncoder(),send=o=>w.write(enc.encode('data: '+JSON.stringify(o)+'\n\n'));
    ctx.waitUntil((async()=>{
      let text='',buf='';const dec=new TextDecoder();
      try{
        if(wav)await send({heard});
        for await(const c of s){buf+=dec.decode(c,{stream:true});const rows=buf.split('\n');buf=rows.pop();for(const l of rows){if(!l.startsWith('data:')||l.includes('[DONE]'))continue;let e;try{e=JSON.parse(l.slice(5));}catch(_){continue;}const x=e.choices?.[0]?.delta?.content??e.response??'';if(x){text+=x;await send({text:String(x)});}}}
        const out=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));if(wav)out.heard=heard;
        await send({done:{content:[{type:'text',text:JSON.stringify(out)}],stop_reason:'end_turn',model:'whisper+gemma'}});
      }catch(_){await send({error:'AI가 답을 끝까지 쓰지 못했어요. 다시 보내 주세요.'}).catch(()=>{});}
      await w.close().catch(()=>{});
    })());
    return new Response(readable,{headers:{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store','Content-Encoding':'identity'}});
  }
  const r=await env.AI.run('@cf/google/gemma-4-26b-a4b-it',{messages:[{role:'user',content:ask}],max_tokens:1500,temperature:kind==='talk'?.6:.1,chat_template_kwargs:{enable_thinking:false}});
  const text=String(r?.choices?.[0]?.message?.content??r?.response??''),a=text.indexOf('{'),b=text.lastIndexOf('}');
  let out;try{out=JSON.parse(text.slice(a,b+1));}catch(_){return J({error:'AI가 답을 끝까지 쓰지 못했어요. 다시 보내 주세요.'},502);}
  if(wav)out.heard=heard;
  return done(JSON.stringify(out),'whisper+gemma');
}
// 노아의 목소리: 글을 ElevenLabs 에 보내 받은 소리를 그대로 돌려준다. 키(ELEVENLABS_API_KEY)는 이 Worker 의 비밀값, 목소리 번호(NOAH_VOICE)는 변수에 둔다. 없으면 404 를 주고 앱은 기기의 목소리로 읽는다.
// 주소를 아는 사람은 누구나 부를 수 있어서 하루에 읽는 글자 수를 막아 둔다.
const DAY_CHARS=20000;
async function speak(request,env,ctx){
  if(!env.ELEVENLABS_API_KEY||!env.NOAH_VOICE)return J({error:'노아의 목소리가 아직 없어요.'},404);
  if(new URL(request.headers.get('origin')||'http://x').host!==new URL(request.url).host)return J({error:'시험 화면에서만 써요.'},403);
  const b=await request.json().catch(()=>({})),text=typeof b.text==='string'?b.text.trim():'';
  if(!text||text.length>500||!['ko','en'].includes(b.lang))return J({error:'읽을 수 없는 글이에요.'},400);
  if(!(await env.RL.limit({key:'voice'})).success)return J({error:'잠시 뒤 다시 눌러 주세요.'},429);
  const day='voice/'+new Date().toISOString().slice(0,10),used=Number(await env.FILES.get(day))||0;
  if(used+text.length>DAY_CHARS)return J({error:'오늘 노아가 말할 수 있는 만큼 다 말했어요.'},429);
  const r=await fetch('https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(env.NOAH_VOICE)+'?output_format=mp3_44100_64',{method:'POST',headers:{'Content-Type':'application/json','xi-api-key':env.ELEVENLABS_API_KEY},body:JSON.stringify({text,model_id:env.NOAH_MODEL||'eleven_v4_turbo',language_code:b.lang})});
  if(!r.ok){console.log('elevenlabs',r.status,(await r.text()).slice(0,300));return J({error:'노아의 목소리를 받지 못했어요 ('+r.status+')'},502);}
  if(Math.random()<.25)ctx.waitUntil(env.FILES.put(day,String(used+text.length*4),{expirationTtl:172800}).catch(()=>{}));   // KV 쓰기를 아끼려고 네 번에 한 번만, 네 배로 센다
  return new Response(r.body,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store'}});
}
// 한국어를 쓰는 사람이 자주 바꿔 내는 소리. 낱말마다 바뀐 꼴을 만들어 어느 쪽으로 들리는지 묻는다
const SOUNDS=[['r',/^r|(?<=[^aeiou])r|(?<=[aeiou])r(?=[aeiou])/i,'l'],['l',/(?<![lL])l(?=[aeiouy])/i,'r'],['f',/ff?|ph/i,'p'],['v',/v/i,'b'],['th',/^th(?=ink|ree|ing|ank|ough|ir|ursday)|(?<=[aeiou])th$/i,'s'],['z',/z|(?<=u)s(?=[iy])/i,'j']];
function soundPairs(text){
  const out=[];for(const word of new Set(text.match(/[A-Za-z']+/g)||[]))for(const [sound,at,to] of SOUNDS){if(sound==='f'&&/^of$/i.test(word))continue;const m=at.exec(word);if(m)out.push({word,sound,as:word.slice(0,m.index)+(m[0]===m[0].toUpperCase()?to.toUpperCase():to)+word.slice(m.index+m[0].length)});}
  return out.slice(0,16);
}
const soundState=text=>'The audio is a Korean learner reading this English sentence aloud: "'+text+'" Some consonants may be mispronounced. Judge only the sounds that are actually heard, not the word that was expected.';
const soundAsk=p=>({type:'choice',instructions:'Listen closely to the word "'+p.word+'". Which consonant is actually heard?',criteria:{right:'It sounds like "'+p.word+'", with a clear '+p.sound.toUpperCase()+' sound.',other:'It sounds like "'+p.as+'", with a '+(p.sound==='z'?'J':p.sound==='th'?'S':p.as===p.word?'':({r:'L',l:'R',f:'P',v:'B'})[p.sound])+' sound instead.'}});
const CHECKS=[['The meeting was postponed until Friday.','Friday','Priday'],['Can you recommend a good restaurant?','restaurant','lestaurant'],['We anticipate a busy weekend.','busy','bijy'],['If I had more time, I would travel.','travel','trabel'],['This is the book that changed my life.','life','lipe'],['He was reluctant to speak in public.','reluctant','leluctant'],['I think this road is very long.','think','sink'],['I commute to work by subway.','work','walk'],['Tickets are available online.','available','abailable'],['This is the cafe where we first met.','first','pirst'],['I really like fresh fruit.','really','leally'],['She has a zoo ticket.','zoo','joo']];
export default {async fetch(request,env,ctx){
  const url=new URL(request.url),path=url.pathname;
  if(path==='/api/scan'&&request.method==='POST'){
    if(Number(request.headers.get('content-length')||0)>6000000)return J({error:'녹음이 너무 길어요.'},413);
    if(!(await env.RL.limit({key:'all'})).success)return J({error:'잠시 뒤 다시 보내 주세요.'},429);
    try{return await listen(await request.json(),env,ctx);}catch(e){return J({error:'시험용 AI가 답하지 못했어요. 다시 보내 주세요.',detail:String(e?.message||e).slice(0,200)},502);}
  }
  if(path==='/api/noah-voice'&&request.method==='POST')return speak(request,env,ctx).catch(()=>J({error:'노아의 목소리를 받지 못했어요.'},502));
  if(path.startsWith('/api')||path==='/sw.js'||!['GET','HEAD'].includes(request.method))return J({error:'시험 주소에서는 쓰지 않아요.'},404);
  if(path==='/speech-check'){   // 일부러 틀리게 만든 발음을 AI 가 알아채는지 본다. n 번째 문장의 바른 소리와 틀린 소리를 한 번씩
    const n=Number(url.searchParams.get('n'))||0,c=CHECKS[n];if(!c)return J({error:'없음'},404);
    const key='speech-check/3/'+n,old=await env.FILES.get(key);if(old)return J(JSON.parse(old));
    if(!(await env.RL.limit({key:'all'})).success)return J({error:'잠시 뒤'},429);
    const out={n,word:c[1],as:c[2]};
    for(const [name,text] of [['바르게',c[0]],['틀리게',c[0].replace(c[1],c[2])]]){
      const r=await speak(new Request(url.origin+'/api/noah-voice',{method:'POST',headers:{origin:url.origin},body:JSON.stringify({lang:'en',text})}),env,ctx);if(!r.ok){out[name]='voice '+r.status;continue;}
      const mp3=new Uint8Array(await r.arrayBuffer());let bin='';for(let i=0;i<mp3.length;i+=8192)bin+=String.fromCharCode(...mp3.subarray(i,i+8192));const b64=btoa(bin),t=async f=>{const t0=Date.now();try{return [await f(),Date.now()-t0];}catch(e){return [String(e?.message||e).slice(0,160),Date.now()-t0];}};
      const pairs=soundPairs(c[0]);
      out[name]={
        whisper:await t(async()=>(await env.AI.run('@cf/openai/whisper-large-v3-turbo',{audio:b64,language:'en',vad_filter:true})).text.trim()),
        nova:await t(async()=>{const a=(await env.AI.run('@cf/deepgram/nova-3',{audio:{body:new Blob([mp3]).stream(),contentType:'audio/mpeg'},language:'en'})).results.channels[0].alternatives[0];return a.words.map(w=>w.word+' '+w.confidence.toFixed(2)).join(' ');}),
        clef:await t(async()=>{const a=await env.AI.run('@cf/cloudflare/clef-omni',{model:'clef-omni',audio:['data:audio/mpeg;base64,'+b64],state:soundState(c[0]),questions:Object.fromEntries(pairs.map((p,i)=>['q'+i,soundAsk(p)]))});return pairs.map((p,i)=>p.word+'>'+p.as+' '+(a.answers['q'+i].probabilities?.other??-1).toFixed(2)).join(' ');})};
    }
    ctx.waitUntil(env.FILES.put(key,JSON.stringify(out),{expirationTtl:86400}));return J(out);
  }
  const direct=['/noah','/history','/bio'].includes(path),file=path==='/'||direct?'index.html':path.slice(1);
  const page=t=>direct?t.replace('<body>',()=>'<body>'+VEIL):t;
  if(!/^[\w.-]+\.(html|m?js|css|png|webp|webmanifest|icc)$/.test(file))return new Response(null,{status:404});
  const key=SHA+'/'+file,h={'Content-Type':TYPE[file.split('.').pop()],'X-Robots-Tag':'noindex','Cache-Control':/\.(html|css|m?js)$|^noah-face/.test(file)?'no-store':'public, max-age=600'};
  if(direct){const t=await env.FILES.get(key,{type:'text'});if(t)return new Response(page(t),{headers:h});}
  const saved=direct?null:await env.FILES.get(key,{type:'stream'});if(saved)return new Response(saved,{headers:h});
  let body=null;for(const from of FROM){const r=await fetch(from+(file==='try-seed.js'?'drafts/speak/try.js':file==='try-worker.js'?'drafts/speak/worker.js':file)).catch(()=>null);if(r?.ok){body=await r.arrayBuffer();break;}}
  if(!body)return new Response('시험 화면을 준비하고 있어요. 잠시 뒤 다시 열어 주세요.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
  if(file==='index.html'){const t=new TextDecoder().decode(body).replaceAll('목소리는 구글 AI가 듣고','목소리는 시험용 AI가 듣고'),at=t.lastIndexOf('</body>');body=t.slice(0,at)+'<script src="try-seed.js"></script>'+t.slice(at);}
  if(file==='manifest.webmanifest'){const m=JSON.parse(new TextDecoder().decode(body));m.name=m.short_name='노아노트 시험';body=JSON.stringify(m);}
  ctx.waitUntil(env.FILES.put(key,body).catch(()=>{}));
  return new Response(direct?page(body):body,{headers:h});
}};
