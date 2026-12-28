/* 노트 효과음 (v20261228-W): 책장, 카드, 형광펜, 블록, 정답·오답, 시계 종. 버튼마다 소리를 내지는 않는다.
   WebAudio 로만 틀어서 아이폰의 무음 스위치를 따르고, 듣던 음악이나 빗소리를 끊지 않는다. 앱이 뒤로 가면 쉰다.
   소리가 준비되지 않았거나 막혀 있으면 조용히 넘어간다. 소리 때문에 화면이 기다리는 일은 없다. */
(()=>{'use strict';
const KEY='noah-note-sfx',LAST=KEY+'-size',LEVEL={off:0,low:.5,mid:1,high:1.8},FILES=['page1','page2','card','pen','drop','paste','ok','no','bell'];
const TRY=window.NOAH_SFX_TRY||{};if(window.NOAH_SFX_TRY)FILES.push('page1b','page2b','penb');   // 시험판에서만: 책장과 형광펜의 두 번째 소리
const raw={},buf={},last={},live=new Map();let ctx=null,out=null,turn=0;
const level=()=>{try{const v=localStorage.getItem(KEY);return v in LEVEL?v:'mid';}catch(_){return 'mid';}};
const load=n=>raw[n]||=fetch('noah-sfx-'+n+'.mp3').then(r=>{if(!r.ok)throw Error(n);return r.arrayBuffer();}).catch(()=>{delete raw[n];return null;});
/* mp3 앞에 붙는 짧은 빈 소리를 건너뛴다. 브라우저마다 길이가 달라 직접 잰다 */
const ready=n=>buf[n]||=load(n).then(async a=>{if(!a)throw Error(n);const b=await new Promise((ok,no)=>ctx.decodeAudioData(a.slice(0),ok,no)),d=b.getChannelData(0);let i=0;while(i<d.length&&Math.abs(d[i])<.0015)i++;return {b,at:Math.max(0,i/b.sampleRate-.004)};}).catch(()=>{delete buf[n];return null;});
/* 브라우저는 손가락이 닿은 뒤에만 소리를 허락한다 */
function wake(){
 if(level()==='off'||document.hidden)return;
 if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ctx=new A();}catch(_){return;}out=ctx.createGain();out.gain.value=LEVEL[level()];out.connect(ctx.destination);FILES.forEach(ready);}
 if(ctx.state!=='running')ctx.resume().catch(()=>{});
}
for(const t of ['pointerdown','touchend','click','keydown'])document.addEventListener(t,wake,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{});});
function stop(k,s=.06){const x=live.get(k);if(!x)return;live.delete(k);const t=ctx.currentTime;try{x.g.gain.cancelScheduledValues(t);x.g.gain.setTargetAtTime(0,t,s/3);x.s.stop(t+s*2);}catch(_){}}
/* ms 를 주면 그 길이에 맞춰 끝난다(형광펜). 같은 소리는 0.09초 안에 두 번 나지 않는다 */
async function play(k,{ms=0}={}){
 if(!ctx||level()==='off'||document.hidden)return;const now=performance.now();if(now-(last[k]||-1e3)<90)return;last[k]=now;
 const x=await ready((k==='page'?'page'+(1+(turn++&1)):k)+(TRY[k]||''));if(!x||performance.now()-now>180||ctx.state!=='running')return;
 stop(k);const s=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime;s.buffer=x.b;s.playbackRate.value=/ok|no|bell/.test(k)?1:.97+Math.random()*.06;s.connect(g);g.connect(out);s.start(t,x.at);
 if(ms){const e=Math.min(ms/1000,x.b.duration-x.at-.2);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.04);g.gain.setValueAtTime(1,t+Math.max(.05,e-.09));g.gain.linearRampToValueAtTime(0,t+e);s.stop(t+e+.02);}
 live.set(k,{s,g});s.onended=()=>{if(live.get(k)?.s===s)live.delete(k);};
}
function set(v){if(!(v in LEVEL))return;try{localStorage.setItem(KEY,v);if(v!=='off')localStorage.setItem(LAST,v);}catch(_){}document.dispatchEvent(new Event('noah-sfx'));if(v==='off'){for(const k of [...live.keys()])stop(k);return;}wake();if(out)out.gain.value=LEVEL[v];}
/* 켜고 끄기: 다시 켜면 끄기 전 크기로 돌아온다 (v20261228-X) */
function on(v){let l='mid';try{l=localStorage.getItem(LAST)||l;}catch(_){}set(v?(l in LEVEL&&l!=='off'?l:'mid'):'off');}
/* 누르는 순간이 곧 그 동작인 것들 */
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||b.disabled)return;
 if(b.matches('.mn-turn,.subject-row')&&!e.target.closest('.subject-del-btn'))play('page');else if(b.matches('#nn-flip,#fl-next,#fl-prev,[data-flip]'))play('card');},true);
document.addEventListener('change',e=>{if(e.target.matches?.('input[type=checkbox][data-task]')&&e.target.checked)play('pen',{ms:320});},true);
window.NoahSfx={play,stop,set,on,level};
const warm=()=>{if(level()!=='off')FILES.forEach(load);};'requestIdleCallback' in window?requestIdleCallback(warm,{timeout:4000}):setTimeout(warm,1500);
})();
