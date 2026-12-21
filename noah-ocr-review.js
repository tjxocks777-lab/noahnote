(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahOCRReview=api;})(globalThis,()=>{
 'use strict';
 const fields=['question','term','meaning','A','B','C','D','answer','explanation','note','pos','title','content'];
 const scalar=v=>typeof v==='string'?v:typeof v==='number'?String(v):'';
 const text=r=>{
   const choices=r?.choices,extra=Array.isArray(choices)?choices:choices&&typeof choices==='object'?Object.values(choices):[];
   return [...fields.map(k=>scalar(r?.[k])),...extra.map(scalar)].join('\n');
 };
 function warnings(r){
   const raw=text(r),s=raw.normalize('NFKC'),out=[];
   if(/[�□▯]|\[(?:판독불가|불명|\?)\]|\b(?:illegible|unreadable)\b/iu.test(s))out.push('판독 불확실 문자');
   if(/\d|[∑√∫±≤≥≠≈×÷∝∞ΔµμΩ°%]|\b(?:mGy|mSv|keV|MeV|kVp|mAs|Bq|MBq|Gy|Sv|mmHg|Hz)\b/i.test(s)||/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉]/u.test(raw))out.push('숫자·단위·수식 원본 대조');
   if(/\d[OIl](?=\d|[.,])|(?<=\d[.,])[OIl](?=\d)|(?:^|\s)[OIl](?=[.,]\d)|\d[.,]{2,}\d/u.test(s))out.push('혼동 문자·소수점 확인');
   if(/(?:\d\s*[eE][+−-]?\s*\d|\d\s*[:：/]\s*\d|[−–—]\s*\d|\d\s*(?:mm|cm|mg|mL|kV|mA|ms|s|kg|μm|µm)\b)/iu.test(s))out.push('부호·지수·비율·단위 대조');
   // Structured table delimiters, uncertain OCR confusables and formula layout
   // must be checked against the image, not auto-corrected or silently trusted.
   if(/(?:^|\n)\s*(?:\|[^\n]+\||[^\n]*\t[^\n]*)/u.test(raw)||/(?:^|\n)\s*[^\n]+(?: {2,}[^\n]+){2,}/u.test(raw))out.push('표의 행·열 및 대응 값 확인');
   if(/(?:\b[OIl][0-9]|[0-9][OIl]\b|[0-9]\s*[.,]\s*[OIl]|[OIl]\s*[.,]\s*[0-9])/u.test(s)&&!out.includes('혼동 문자·소수점 확인'))out.push('혼동 문자·소수점 확인');
   if(/(?:\d\s*(?:\^|\*\*|[×x])\s*[-−+]?\s*\d|[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]|\b(?:10|e)\s*[-−+]\s*\d)/u.test(raw))out.push('수식의 위첨자·아래첨자·지수 확인');
   return out;
 }
 function issues(row,original=''){return [...new Set([typeof original==='string'?original.trim():'',...warnings(row)].filter(Boolean))];}
 function pending(row,original,verified){return verified?'':issues(row,original).join(' · ');}
 // Projective map from normalized rectangle to four detected paper corners.
 function project(quad){
   if(!Array.isArray(quad)||quad.length!==4||quad.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)))return null;
   const [a,b,c,d]=quad,cross=(p,q,r)=>(q.x-p.x)*(r.y-q.y)-(q.y-p.y)*(r.x-q.x);
   const signs=quad.map((p,i)=>cross(p,quad[(i+1)%4],quad[(i+2)%4]));
   if(signs.some(x=>!Number.isFinite(x)||x<=1e-6))return null;
   const dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;
   const den=dx1*dy2-dx2*dy1;if(Math.abs(den)<1e-8)return null;
   const g=(dx3*dy2-dx2*dy3)/den,h=(dx1*dy3-dx3*dy1)/den;
   if([1,1+g,1+h,1+g+h].some(x=>!Number.isFinite(x)||x<=0.02))return null;
   return (u,v)=>{const z=1+g*u+h*v;return {x:((b.x-a.x+g*b.x)*u+(d.x-a.x+h*d.x)*v+a.x)/z,y:((b.y-a.y+g*b.y)*u+(d.y-a.y+h*d.y)*v+a.y)/z};};
 }
 function rectify(src,w,h,quad,max=2000){
   if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||src.length!==w*h*4||quad?.some(p=>p.x<0||p.y<0||p.x>w||p.y>h))throw Error('image');
   const map=project(quad);if(!map)throw Error('corners');
   const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),width=Math.max(distance(quad[0],quad[1]),distance(quad[2],quad[3])),height=Math.max(distance(quad[0],quad[3]),distance(quad[1],quad[2]));
   if(width<16||height<16||width/height>10||height/width>10)throw Error('corners');
   const k=Math.min(1,Math.min(2000,max)/Math.max(width,height)),W=Math.max(2,Math.round(width*k)),H=Math.max(2,Math.round(height*k)),pixels=new Uint8ClampedArray(W*H*4);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     const p=map(x/(W-1),y/(H-1)),sx=Math.max(0,Math.min(w-1,p.x)),sy=Math.max(0,Math.min(h-1,p.y)),x0=Math.floor(sx),y0=Math.floor(sy),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),fx=sx-x0,fy=sy-y0;
     for(let c=0;c<4;c++)pixels[(y*W+x)*4+c]=(src[(y0*w+x0)*4+c]*(1-fx)+src[(y0*w+x1)*4+c]*fx)*(1-fy)+(src[(y1*w+x0)*4+c]*(1-fx)+src[(y1*w+x1)*4+c]*fx)*fy;
   }
   return {width:W,height:H,pixels};
 }
 return Object.freeze({warnings,issues,pending,project,rectify});
});
