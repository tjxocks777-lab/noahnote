/* 화면 디자인 규칙 (v20261229-F): 글씨 크기와 모서리를 정해진 단계로 맞춘다.
   검사: noah-design-rule.test.mjs · 맞추기: node test/design-rule.mjs --fix
   종이에 그린 것(일지 속지의 손글씨, 표지 그림, 다이어리 종류의 그림, 항해 지도)은 그림이라서 뺀다. */
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
export const SIZES=[12,14,16,18,22,28],RADIUS=6;
export const FILES=['index.html','noah-atelier.css','noah-simple.css','noah-tools.css','noah-studio.css','noah-pro.css','noah-viewport.css','noah-rule.css','noah-visit.css','noah-atelier.js','noah-simple.js','noah-studio.js','noah-pro.js'];
const ART=/#pg|#pg-shelf|\.dp-|#dp-|\.sd-|\.dw-|\.pp-|na-cover|\.nc-|#nc-|\.na-book|\.na-mini|na-spine|\.nf-p|\.nf-mini|#nf-view|\.ark|#ark|\.v-boat|\.voy|\.tm-|\.stk-|@page|\bcanvas\b/;
export const size=n=>n<10||n>33?n:n<13?12:n<15?14:n<17?16:n<20?18:n<25?22:28;
export const radius=n=>n<4||n>20?n:RADIUS;
const root=fileURLToPath(new URL('../',import.meta.url));
export function fixBody(sel,body){
 if(ART.test(sel))return body;
 return body
  .replace(/(^|[;\s"'])(font-size\s*:\s*)(\d+(?:\.\d+)?)px/g,(m,a,b,n)=>a+b+size(+n)+'px')
  .replace(/(^|[;\s"'])(font\s*:\s*(?:[^;}(]*?\s)?)(\d+(?:\.\d+)?)px/g,(m,a,b,n)=>a+b+size(+n)+'px')
  .replace(/(^|[;\s"'])(border-radius\s*:\s*)(\d+(?:\.\d+)?)px(?=\s*(?:!important)?\s*(?:[;}"']|$))/g,(m,a,b,n)=>a+b+radius(+n)+'px');
}
const css=s=>s.replace(/([^{}]*)\{([^{}]*)\}/g,(m,sel,body)=>sel+'{'+fixBody(sel.replace(/\/\*[\s\S]*?\*\//g,''),body)+'}');
export const fix=(name,text)=>name.endsWith('.css')?css(text):text.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g,(m,a,b,c)=>a+css(b)+c)
 .replace(/(<(?!svg|text)[a-z][^<>]*?\sstyle=")([^"$]*)(")/g,(m,a,b,c)=>a+fixBody('',b)+c);
export const read=name=>readFileSync(root+name,'utf8');
if(process.argv[2]==='--fix')for(const f of FILES){let a;try{a=read(f);}catch(_){continue;}const b=fix(f,a);if(a!==b){writeFileSync(root+f,b);console.log('맞춤',f);}}
