import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import fs from 'node:fs';
const origin='https://example.workers.dev';
const env={ASSETS:{fetch:async req=>{const p=new URL(req.url).pathname;return new Response(p==='/'?'latest shell':p,{headers:{'Cache-Control':'public,max-age=3600'}})}}};
test('invite shell and assets bypass old root paths while rejecting private files',async()=>{
 const get=async p=>worker.fetch(new Request(origin+p),env,{});
 const root=await get('/start/');assert.equal(await root.text(),'latest shell');assert.match(root.headers.get('Cache-Control'),/no-store/);
 const asset=await get('/start/noah-atelier.js');assert.equal(await asset.text(),'/noah-atelier.js');assert.match(asset.headers.get('Cache-Control'),/no-store/);
 for(const name of ['pdf-engine-5.6.205.mjs','pdf-worker-5.6.205.mjs','pdf-resources-5.6.205-0.mjs','openjpeg_nowasm_fallback.js','CGATS001Compat-v2-micro.icc']){const result=await get('/start/'+name);assert.equal(await result.text(),'/'+name);assert.match(result.headers.get('Cache-Control'),/no-store/);}
 for(const p of ['/start/sw.js','/start/wrangler.jsonc','/start/functions/api/beta.js','/start/.github/noahnote-release-sha256.txt'])assert.equal((await get(p)).status,404);
 assert.equal((await get('/start')).headers.get('Location'),'/start/');
 assert.equal((await get('/start?quick=review')).headers.get('Location'),'/start/?quick=review');
 assert.match(root.headers.get('X-Noah-Build'),/INT[0-9]+/);
});
test('old app root cache explicitly ignores invite path and all relative asset paths',()=>{
 const code=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 assert.match(code,/if\(req.mode==='navigate'\|\|!shellPaths.has\(url.pathname\)\)return/);
});
