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
   if(/[�□▯]|\[(?:판독불가|불명|\?)\]/u.test(s))out.push('판독 불확실 문자');
   if(/\d|[∑√∫±≤≥≠≈×÷∝∞ΔµμΩ°%]|\b(?:mGy|mSv|keV|MeV|kVp|mAs|Bq|MBq|Gy|Sv|mmHg|Hz)\b/i.test(s)||/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉]/u.test(raw))out.push('숫자·단위·수식 원본 대조');
   if(/\d[OIl](?=\d|[.,])|(?<=\d[.,])[OIl](?=\d)|(?:^|\s)[OIl](?=[.,]\d)|\d[.,]{2,}\d/u.test(s))out.push('혼동 문자·소수점 확인');
   return out;
 }
 function issues(row,original=''){return [...new Set([typeof original==='string'?original.trim():'',...warnings(row)].filter(Boolean))];}
 function pending(row,original,verified){return verified?'':issues(row,original).join(' · ');}
 return Object.freeze({warnings,issues,pending});
});
