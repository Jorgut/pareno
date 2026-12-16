import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {openBilingualIndex} from '../website/public/lab/multilingual/bilingual-index-v010.mjs';
const dir=process.argv[2];assert.ok(dir);
const read=f=>readFile(join(dir,f)),pin=JSON.parse(await read('audit.json')),bytes=await read('manifest.json'),m=JSON.parse(bytes);
assert.equal(pin.forms,80969);assert.equal(pin.senseLinks,120459);
let opened=0;
const index=await openBilingualIndex(bytes,pin,async f=>{opened++;return read(f)});
assert.equal(opened,0,'opening index must not read dictionary shards');
let forms=0,links=0;const expected=[];
for(const s of m.shards){
 const rows=JSON.parse(await read(s.file));const keys=Object.keys(rows);forms+=keys.length;links+=Object.values(rows).reduce((n,v)=>n+v.length,0);
 for(const term of [keys[0],keys[Math.floor(keys.length/2)],keys.at(-1)])expected.push({term,rows:rows[term]});
}
assert.equal(forms,80969);assert.equal(links,120459);
const cold=[],warm=[];
for(const e of expected){
 index.clear();const t=performance.now();const got=await index.lookup(e.term);cold.push(performance.now()-t);
 assert.equal(got.length,e.rows.length);assert.deepEqual(got.map(r=>[r.source,r.id,r.definitions]),e.rows.map(r=>[m.sources[r.source].id,r.id,r.definitions]));
 const w=performance.now();assert.deepEqual(await index.lookup(e.term),got);warm.push(performance.now()-w);
}
assert.ok((await index.lookup('focus')).length);assert.deepEqual(await index.lookup('zzzzzz-not-a-real-word-zzzzzz'),[]);
assert.ok(index.stats().cachedShards<=3);
const bad=await openBilingualIndex(bytes,pin,async f=>new Uint8Array((await read(f)).length));await assert.rejects(()=>bad.lookup(expected[0].term),/checksum mismatch/);
await assert.rejects(()=>openBilingualIndex(bytes,{...pin,manifestSHA256:'0'.repeat(64)},read),/checksum mismatch/);
const p95=xs=>Math.round(xs.sort((a,b)=>a-b)[Math.ceil(xs.length*.95)-1]*1000)/1000;
console.log(JSON.stringify({status:'bilingual-range-index-passed',forms,links,shards:m.shards.length,probes:expected.length,coldLookupP95Ms:p95(cold),warmLookupP95Ms:p95(warm),initialShardReads:0,maxCachedShards:3,corruptionRejected:true,scope:'Node local file adapter; newly built manifest pin; no browser or production latency claim'}));
