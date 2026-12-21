// Cloudflare Pages Function — 기기 간 자동 동기화. 암호의 해시를 키로 데이터를 KV에 저장한다.
//  GET  ?k=KEY            → 데이터 JSON      GET ?k=KEY&meta=1 → {savedAt}
//  PUT  ?k=KEY            → 데이터 저장       PUT/GET ?k=KEY&att=ID → 첨부 사진(dataURL 텍스트)
//  PUT  ?k=KEY&expect=V   → 서버의 저장본이 V 일 때만 저장(아니면 409). 다른 기기가 그 사이 올린 내용을 덮어쓰지 않게 함. V='' 는 '서버가 비어 있을 때만'
// 빈 공책만 남은 기기에서 기존 동기화 자료를 덮어쓰지 않게 한다.
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
// Validate the entire envelope, not a prefix or a truthy length on malformed data.
function inspectSnapshot(raw) {
  try {
    const doc = JSON.parse(raw);
    if (!record(doc) || doc.app !== 'noah-note' || !record(doc.subjects)) return null;
    if (doc.version !== undefined && doc.version !== 1) return null;
    if (doc.lineage != null && (!Array.isArray(doc.lineage) || doc.lineage.length > 40 || doc.lineage.some(v => typeof v !== 'string' || !v || v.length > 64))) return null;
    const stamp = doc.savedAt;
    if (!((typeof stamp === 'string' && stamp.length > 0 && stamp.length <= 64) || (typeof stamp === 'number' && Number.isFinite(stamp)))) return null;
    let populated = false;
    for (const [name,book] of Object.entries(doc.subjects)) {
      if (!name || ['__proto__','constructor','prototype'].includes(name) || !record(book)) return null;
      for (const key of ['questions','notes','drafts','exams','trash']) {
        if (book[key] === undefined) continue;
        if (!Array.isArray(book[key]) || !book[key].every(record)) return null;
        if (book[key].length) populated = true;
      }
      for (const key of ['journal','history','arkFocus','arkConcepts','settings']) {
        if (book[key] === undefined) continue;
        if (!record(book[key])) return null;
        if (key!=='settings' && Object.keys(book[key]).length) populated = true;
      }
    }
    return { populated, savedAt: String(stamp) };
  } catch { return null; }
}
function contentState(raw) { return inspectSnapshot(raw)?.populated ?? null; }
import { store, j, H } from '../_lib/kv.js';

const validStamp = stamp => (typeof stamp === 'string' && stamp.length > 0 && stamp.length <= 64) || (typeof stamp === 'number' && Number.isFinite(stamp));
const isStream = value => value instanceof ReadableStream;
const cancelStream = value => { if (isStream(value)) { try { void value.cancel().catch(() => {}); } catch (_) {} } };

// A storage exception or stale replica is not proof that a write failed.
const readUnavailable = () => j({ error: 'snapshot read unavailable' }, 503);
const writeUnconfirmed = () => j({ error: 'write verification pending' }, 503);
const TEXT_H = { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' };

// The application limits are much smaller than the platform's HTTP limit.
// Count wire bytes before retaining decoded text; never write an incomplete body.
export async function readSyncBody(request, limit, timeoutMs = 30000) {
  const declared = request.headers.get('content-length');
  const cancel = reader => { try { Promise.resolve(reader.cancel()).catch(() => {}); } catch (_) {} };
  if (declared !== null && (!/^\d+$/.test(declared) || !Number.isSafeInteger(Number(declared)))) {
    if (request.body) cancel(request.body);
    return { status: 400, error: 'invalid content length' };
  }
  if (declared !== null && Number(declared) > limit) {
    if (request.body) cancel(request.body);
    return { status: 413, error: 'too large' };
  }
  if (!request.body) return { text: '' };
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let timer, expired = false;
  try {
    const deadline = new Promise(resolve => {
      timer = setTimeout(() => { expired = true; resolve({ timeout: true }); cancel(reader); }, timeoutMs);
    });
    const read = async () => {
      const parts = [];
      let batch = [], size = 0, chunks = 0;
      while (!expired) {
        const result = await reader.read();
        if (expired) break;
        if (result.done) {
          if (declared !== null && size !== Number(declared)) return { status: 400, error: 'incomplete request body' };
          batch.push(decoder.decode());
          parts.push(batch.join(''));
          return { text: parts.join('') };
        }
        if (!(result.value instanceof Uint8Array) || ++chunks > 65536) { cancel(reader); return { status: 400, error: 'invalid request body' }; }
        size += result.value.byteLength;
        if (size > limit) { cancel(reader); return { status: 413, error: 'too large' }; }
        const decoded = decoder.decode(result.value, { stream: true });
        if (decoded) batch.push(decoded);
        if (batch.length >= 128) { parts.push(batch.join('')); batch = []; }
      }
      return { status: 408, error: 'request body timeout' };
    };
    const result = await Promise.race([read(), deadline]);
    return expired || result.timeout ? { status: 408, error: 'request body timeout' } : result;
  } catch (_) {
    cancel(reader);
    return { status: expired ? 408 : 400, error: expired ? 'request body timeout' : 'invalid request body' };
  } finally {
    clearTimeout(timer);
    try { reader.releaseLock(); } catch (_) {}
  }
}

export async function onRequest({ request, env }) {
  const u = new URL(request.url);
  const k = u.searchParams.get('k') || '';
  if (!/^[a-f0-9]{64}$/.test(k)) return j({ error: 'bad key' }, 400);
  const att = u.searchParams.get('att');
  if (att !== null && !/^[\w-]{1,80}$/.test(att)) return j({ error: 'bad att id' }, 400);
  const s = store(env, 'sync');
  const key = att ? `${k}:a:${att}` : k;

  if (request.method === 'GET') {
    if (!att && u.searchParams.get('meta')) {
      // Distinguish an absent key from an invalid/unknown storage response.
      let pair; try { pair = await s.getWithMetadata(k, 'stream'); } catch (_) { return readUnavailable(); }
      if (!record(pair) || !Object.hasOwn(pair, 'value') || !Object.hasOwn(pair, 'metadata')) {
        cancelStream(pair?.value);
        return j({ error: 'snapshot read unavailable' }, 503);
      }
      if (pair.value === null && pair.metadata === null) return j({ error: 'not found' }, 404);
      cancelStream(pair.value);
      if (!isStream(pair.value) || !record(pair.metadata) || !validStamp(pair.metadata.savedAt))
        return j({ error: 'snapshot metadata unavailable' }, 503);
      return j({ savedAt: String(pair.metadata.savedAt) });
    }
    let v; try { v = await s.get(key, 'stream'); } catch (_) { return readUnavailable(); }
    if (v === null) return j({ error: 'not found' }, 404);
    if (!isStream(v)) return j({ error: 'snapshot read unavailable' }, 503);
    return new Response(v, { status: 200, headers: att ? TEXT_H : H });
  }
  if (request.method === 'PUT') {
    const input = await readSyncBody(request, att ? 5400000 : 5600000);
    if (input.status) return j({ error: input.error }, input.status);
    const { text } = input;
    if (att) {
      // Match the existing client envelope. Do not reinterpret or delete old stored bytes.
      if (text.length > 5400000) return j({ error: 'too large' }, 413);
      if (!/^data:image\/(png|jpeg|webp|gif|jpg);base64,[A-Za-z0-9+/]+={0,2}$/i.test(text) || text.split(',')[1].length % 4 !== 0) return j({ error: 'invalid attachment' }, 400);
      // IDs identify immutable attachments. Identical retry is a no-op; a visible
      // different value is a conflict. KV read + write is NOT a distributed CAS.
      let prior; try { prior = await s.get(key); } catch (_) { return j({error:'attachment read unavailable'},503); }
      if (prior !== null && typeof prior !== 'string') return j({error:'attachment read unavailable'},503);
      if (prior !== null) {
        if (prior === text) return j({ ok: true });
        return j({ error: 'attachment conflict' }, 409);
      }
      // Verify the exact attachment after writing; never roll back on uncertainty
      // (a concurrent device might already have published the same immutable ID).
      try {
        await s.set(key, text);
        if (await s.get(key) !== text) return writeUnconfirmed();
      } catch (_) { return writeUnconfirmed(); }
      return j({ ok: true });
    }
    const snapshot = inspectSnapshot(text);
    if (!snapshot) return j({ error: 'invalid snapshot' }, 400);
    const { savedAt, populated } = snapshot;
    const expect = u.searchParams.get('expect');
    if(expect!==null&&expect.length>64)return j({error:'invalid expect'},400);
    // One KV read for the body + metadata avoids comparing two independently
    // cached reads. This is still NOT a distributed compare-and-swap.
    let pair; try { pair=expect!==null?await s.getWithMetadata(k):null; } catch (_) { return readUnavailable(); }
    if(expect!==null&&(!pair||!Object.hasOwn(pair,'value')||!Object.hasOwn(pair,'metadata')||!(pair.value===null||typeof pair.value==='string')))
      return j({error:'snapshot read unavailable'},503);
    let old; try { old=expect!==null?pair.value:await s.get(k); } catch (_) { return readUnavailable(); }
    if(old!==null&&typeof old!=='string')return j({error:'snapshot read unavailable'},503);
    const oldDoc=old===null?null:inspectSnapshot(old);
    if(old!==null&&!oldDoc)return j({error:'existing snapshot needs recovery'},422);
    if(expect!==null){
      const m=pair.metadata,cur=oldDoc?.savedAt||'';
      const stamp=m?.savedAt;
      if(cur!==expect||(oldDoc?(!record(m)||!validStamp(stamp)||String(stamp)!==cur):m!==null))return j({error:'conflict',savedAt:cur},409);
    }
    if(oldDoc?.savedAt===savedAt){
      if(old!==text)return j({error:'version content conflict',savedAt},409);
      return j({ok:true});
    }
    if(!populated&&oldDoc?.populated)return j({error:'empty overwrite blocked'},422);
    // Best-effort guard: distributed KV is not atomic CAS.
    // A failed PUT or mismatched readback is uncertain. Preserve the client
    // journal and never overwrite or delete on behalf of a failed verification.
    // This remains best-effort KV, not a distributed compare-and-swap.
    try {
      await s.set(key, text, { savedAt: String(savedAt).slice(0, 64) });
      const verified = await s.getWithMetadata(key);
      if (!record(verified) || verified.value !== text || !record(verified.metadata) ||
          !validStamp(verified.metadata.savedAt) || String(verified.metadata.savedAt) !== savedAt)
        return writeUnconfirmed();
    } catch (_) { return writeUnconfirmed(); }
    return j({ ok: true });
  }
  return j({ error: 'method' }, 405);
}
