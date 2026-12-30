// 비밀번호 찾기에 쓰는 열쇠를 서버 비밀값으로 잠그고 푼다 (v20261230-D).
// 장부만 새어 나가면 열 수 없다. 관리자 키가 바뀌면 옛 것은 안 열리고, 로그인된 기기가 일주일 안에 다시 맡긴다.
const enc=new TextEncoder(), HEX=/^[a-f0-9]{64}$/;
const key=async(env,use)=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('noah-keep-1:'+env.BETA_ADMIN_KEY)),'AES-GCM',false,[use]);
export const canKeep=env=>typeof env.BETA_ADMIN_KEY==='string'&&env.BETA_ADMIN_KEY.length>=16;
export const isKeep=k=>!!k&&typeof k==='object'&&typeof k.sync==='string'&&k.sync.length>=8&&k.sync.length<=400&&(k.beta===''||typeof k.beta==='string'&&HEX.test(k.beta));
export async function sealKeep(env,name,k){
  const iv=crypto.getRandomValues(new Uint8Array(12)),z=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(name)},await key(env,'encrypt'),enc.encode(JSON.stringify({sync:k.sync,beta:k.beta}))));
  return btoa(String.fromCharCode(...iv,...z));
}
export async function openKeep(env,name,text){
  try{
    const b=Uint8Array.from(atob(text),c=>c.charCodeAt(0));
    const k=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:enc.encode(name)},await key(env,'decrypt'),b.slice(12))));
    return isKeep(k)?k:null;
  }catch{return null;}
}
