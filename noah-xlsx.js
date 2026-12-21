/* Minimal first-worksheet XLSX import; bounded ZIP parsing, no macros/formula execution. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NoahXlsx=api;})(globalThis,()=>{
 'use strict';
 const MiB=1024*1024, decoder=()=>new TextDecoder('utf-8',{fatal:true});
 const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);return i>>>0;});
 function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=(c>>>8)^crcTable[(c^b)&255];return (c^0xffffffff)>>>0;}
 async function unzip(bytes,wanted){
  if(!(bytes instanceof Uint8Array)||bytes.length>15*MiB)throw Error('15MB 이하 XLSX를 사용하세요.');
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=o=>v.getUint16(o,true),u32=o=>v.getUint32(o,true);
  let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break;}
  if(end<0)throw Error('XLSX ZIP 형식을 읽지 못했어요.');
  const count=u16(end+10),dir=u32(end+16),dirSize=u32(end+12);
  if(count>10000||u16(end+4)||u16(end+6)||u16(end+8)!==count||dir+dirSize!==end)throw Error('지원하지 않는 XLSX 파일입니다.');
  let p=dir,total=0;const files=Object.create(null),seen=new Set(),ranges=[];
  for(let i=0;i<count;i++){
   if(p+46>end||u32(p)!==0x02014b50)throw Error('XLSX 목록 형식 오류');
   const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),packed=u32(p+20),plain=u32(p+24),nl=u16(p+28),xl=u16(p+30),cl=u16(p+32),disk=u16(p+34),off=u32(p+42);
   if(p+46+nl+xl+cl>end||!nl||disk)throw Error('XLSX 목록 형식 오류');
   const name=decoder().decode(bytes.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
   if(!wanted(name))continue;
   if(seen.has(name))throw Error('XLSX에 중복된 자료가 있어요.');seen.add(name);
   if(flags&0x2041||plain>12*MiB||total+plain>24*MiB||off+30>dir||u32(off)!==0x04034b50)throw Error('암호화 또는 큰 XLSX 자료는 지원하지 않습니다.');
   const localNameLen=u16(off+26),start=off+30+localNameLen+u16(off+28),dataEnd=start+packed;
   if(start>dir||dataEnd>dir||u16(off+6)!==flags||u16(off+8)!==method||decoder().decode(bytes.subarray(off+30,off+30+localNameLen))!==name)throw Error('XLSX 파일 헤더 불일치');
   let entryEnd=dataEnd;
   if(flags&8){ // ZIP data descriptor, with or without the optional signature.
    const matches=d=>d+12<=dir&&u32(d)===crc&&u32(d+4)===packed&&u32(d+8)===plain;
    if(matches(dataEnd))entryEnd+=12;
    else if(dataEnd+4<=dir&&u32(dataEnd)===0x08074b50&&matches(dataEnd+4))entryEnd+=16;
    else throw Error('XLSX 데이터 설명자 불일치');
   }else if(u32(off+14)!==crc||u32(off+18)!==packed||u32(off+22)!==plain)throw Error('XLSX 파일 헤더 불일치');
   if(ranges.some(([a,b])=>off<b&&entryEnd>a))throw Error('XLSX 데이터 영역 중복');ranges.push([off,entryEnd]);
   let a=bytes.slice(start,dataEnd);
   if(method===8){
    if(typeof DecompressionStream==='undefined')throw Error('이 브라우저는 XLSX 압축 해제를 지원하지 않아요. CSV로 사용하세요.');
    const reader=new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),chunks=[];let n=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>plain||n>12*MiB)throw Error('XLSX 압축 데이터 크기 오류');chunks.push(value);}}
    catch(e){try{await reader.cancel();}catch(_){}throw e;}finally{reader.releaseLock();}
    a=new Uint8Array(n);let at=0;for(const c of chunks){a.set(c,at);at+=c.length;}
   }else if(method!==0)throw Error('지원하지 않는 XLSX 압축 방식');
   if(a.length!==plain||crc32(a)!==crc)throw Error('XLSX 데이터 무결성 오류 (CRC32)');
   total+=plain;files[name]=decoder().decode(a);
  }
  if(p!==end)throw Error('XLSX 목록 길이 오류');return files;
 }
 const cell=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
 function xml(s){if(!s||/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('XLSX XML 형식 오류');const doc=new DOMParser().parseFromString(s,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('XLSX XML 형식 오류');return doc;}
 const nodes=(x,name)=>[...x.getElementsByTagNameNS('*',name)];
 function index(ref){const m=/^([A-Z]{1,3})([1-9]\d{0,6})$/i.exec(String(ref||''));if(!m||+m[2]>1048576)throw Error('XLSX 셀 주소 오류');let n=0;for(const c of m[1].toUpperCase())n=n*26+c.charCodeAt(0)-64;if(n>16384)throw Error('XLSX 셀 주소 오류');return n-1;}
 async function toCSV(buffer){
  const bytes=new Uint8Array(buffer);if(bytes.length>15*MiB)throw Error('15MB 이하 XLSX를 사용하세요.');
  const isSheet=n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n);
  const files=await unzip(bytes,n=>n==='xl/workbook.xml'||n==='xl/_rels/workbook.xml.rels'||n==='xl/sharedStrings.xml'||isSheet(n));
  const sheets=Object.keys(files).filter(isSheet);let sheet;
  if(files['xl/workbook.xml']||files['xl/_rels/workbook.xml.rels']){
   if(!files['xl/workbook.xml']||!files['xl/_rels/workbook.xml.rels'])throw Error('XLSX 첫 시트 연결 정보가 불완전해요.');
   const first=nodes(xml(files['xl/workbook.xml']),'sheet')[0],rid=first?.getAttribute('r:id')||first?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||first?.getAttributeNS('http://purl.oclc.org/ooxml/officeDocument/relationships','id');
   const matches=nodes(xml(files['xl/_rels/workbook.xml.rels']),'Relationship').filter(x=>x.getAttribute('Id')===rid),r=matches[0],target=r?.getAttribute('Target');
   const path=target&&(target.startsWith('/')?target.slice(1):'xl/'+target);
   if(!rid||matches.length!==1||r.getAttribute('TargetMode')?.toLowerCase()==='external'||!isSheet(path)||!Object.hasOwn(files,path))throw Error('XLSX 첫 시트를 확인하지 못했어요. 다른 시트로 대체하지 않습니다.');
   sheet=path;
  }else if(sheets.length===1)sheet=sheets[0];
  if(!sheet)throw Error('첫 워크시트를 확인하지 못했어요.');
  const strings=files['xl/sharedStrings.xml']?nodes(xml(files['xl/sharedStrings.xml']),'si').map(x=>nodes(x,'t').map(t=>t.textContent).join('')):[];
  const rows=[];let outputSize=0;
  for(const row of nodes(xml(files[sheet]),'row')){
   const out=[],used=new Set();let next=0,rowSize=0;
   for(const c of nodes(row,'c')){
    const ref=c.getAttribute('r'),col=ref?index(ref):next;next=col+1;
    if(used.has(col))throw Error('XLSX에 중복 셀 주소가 있어요.');used.add(col);
    const t=c.getAttribute('t'),value=nodes(c,'v')[0],v=value?.textContent||'';
    if(t==='e'||(nodes(c,'f').length&&!value))throw Error('XLSX에 오류 또는 계산되지 않은 수식이 있어요. 엑셀에서 확인 후 저장하세요.');
    let text=v;
    if(t==='s'){if(!/^\d+$/.test(v)||!Number.isSafeInteger(+v)||+v>=strings.length)throw Error('XLSX 공유 문자열 참조 오류');text=strings[+v];}
    else if(t==='inlineStr')text=nodes(c,'t').map(x=>x.textContent).join('');
    if(col>100){if(text.trim())throw Error('XLSX는 최대 101개 열까지 가져올 수 있어요.');continue;}
    rowSize+=text.length;if(outputSize+rowSize>12*MiB)throw Error('XLSX 변환 내용이 너무 커요. 파일을 나눠 주세요.');out[col]=text;
   }
   if(!out.some(x=>x?.trim()))continue;
   if(rows.length>=5001)throw Error('XLSX는 제목 행과 최대 5,000개 자료 행까지 가져올 수 있어요. 파일을 나눠 주세요.');
   // Count escaped quotes and delimiters before allocating the CSV row.
   let encodedSize=out.length*3+2;for(const s of out){if(s!==undefined){encodedSize+=s.length;for(const c of s)if(c==='"')encodedSize++;}}
   outputSize+=encodedSize;if(outputSize>12*MiB)throw Error('XLSX 변환 내용이 너무 커요. 파일을 나눠 주세요.');
   rows.push(Array.from({length:out.length},(_,i)=>cell(out[i])).join(','));
  }return rows.join('\r\n');
 }
 return {unzip,index,toCSV};
});
