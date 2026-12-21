import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import C from '../noah-pro-core.js';
import '../noah-review-priority.js';
const root=new URL('../',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),'utf8');
const html=read('index.html'),sw=read('sw.js');
test('all inline and linked app scripts parse, no merge markers remain',()=>{
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  const src=m[1].match(/\bsrc="([^"]+)"/);
  if(src&&!/^https?:/.test(src[1]))assert.doesNotThrow(()=>new vm.Script(read(src[1]),{filename:src[1]}));
  else if(!src&&!/type="(?:application\/json|application\/ld\+json)"/i.test(m[1]))assert.doesNotThrow(()=>new vm.Script(m[2]));
 }
});
test('every local linked script, stylesheet, icon and manifest exists in immutable shell',()=>{
 const entries=[...sw.match(/const SHELL = \[(.*?)\];/s)[1].matchAll(/'([^']+)'/g)].map(x=>x[1]);
 for(const m of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/gi)){
  const name=m[1];if(/^https?:/.test(name))continue;
  assert.ok(entries.includes(name),name+' missing from offline shell');
 }
 for(const name of entries.filter(x=>x!=='./'))assert.ok(fs.existsSync(new URL(name,root)),name+' absent');
 const build=/const BUILD = '([^']+)'/.exec(sw)[1];
 assert.match(build,/^\d{8}-INT\d+-[A-Z0-9-]+$/);
 assert.ok(html.includes('id="app-ver">'+build+'<'));
});
test('conflicting same-date recall never loses mistake evidence regardless of merge order',()=>{
 const d='2026-12-17',t='2026-12-18';
 for(const rows of [[[d,1,2,1],[d,0]],[[d,0],[d,1,2,1]]]){
  const q={recall:rows};
  assert.deepEqual(globalThis.NoahReviewPriority.log(q,t).map(a=>a.slice(0,2)),[[d,0]]);
  assert.equal(C.risk(q,t).misses,1);
  assert.equal(C.risk(q,t).attempts,1);
 }
});
test('merged error reporting retains AA taxonomy and V whitespace normalization',()=>{
 assert.deepEqual(C.errorTags({mistake:{tags:[' slip ','slip','bad',null,'time']}}),['slip','time']);
 assert.deepEqual(C.errors({questions:[{id:'q',wrongCount:1,mistake:{tags:[' slip ']}},{id:'q',wrongCount:2},{id:'b',scanWrong:true}]},'2026-12-18'),{total:2,rows:[['slip',1],['미분류',1]]});
});
