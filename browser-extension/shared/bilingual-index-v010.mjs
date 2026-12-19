// Research reader: reuse V0.4e verifier and UTF-8 range lookup.
// The caller supplies a reviewed manifest pin and trusted local read adapter.
import {verifyManifest,findShard} from './range-manifest-v010.mjs';
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
const decoder=new TextDecoder('utf-8',{fatal:true});
export async function openBilingualIndex(manifestBytes,pin,readShard,{cacheSize=3}={}){
 if(pin?.version!=='v010-bilingual-1'||pin.locale!=='en'||typeof readShard!=='function'||!Number.isInteger(cacheSize)||cacheSize<1||cacheSize>8)throw Error('Invalid bilingual index configuration');
 const m=await verifyManifest(manifestBytes,pin);
 if(m.definitionLocale!=='zh'||m.distributionApproved!==false||m.sources.map(s=>s.id).join(',')!=='pareno-editorial,freedict-eng-zho,kaikki-zhwiktionary')throw Error('Unexpected bilingual inventory');
 const cache=new Map();let reads=0;
 async function shard(s){
  if(cache.has(s.file)){const index=cache.get(s.file);cache.delete(s.file);cache.set(s.file,index);return index}
  const bytes=await readShard(s.file);reads++;
  if(!(bytes instanceof Uint8Array)||bytes.length!==s.bytes||await hash(bytes)!==s.sha256)throw Error('Shard checksum mismatch');
  const index=JSON.parse(decoder.decode(bytes));if(!index||Array.isArray(index)||Object.keys(index).length!==s.forms)throw Error('Invalid shard');
  cache.set(s.file,index);while(cache.size>cacheSize)cache.delete(cache.keys().next().value);return index;
 }
 async function lookup(term){
  if(typeof term!=='string'||!term.trim()||term.length>256)throw Error('Invalid term');
  const key=term.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase(),s=findShard(m.shards,key);if(!s)return [];
  const index=await shard(s);if(!Object.hasOwn(index,key))return [];
  const rows=index[key];if(!Array.isArray(rows)||rows.some(r=>!Number.isInteger(r.source)||!m.sources[r.source]||typeof r.id!=='string'||!Array.isArray(r.definitions)||!r.definitions.length||!r.definitions.every(d=>typeof d==='string')||!['zh','zh-Hans'].includes(r.definitionLocale)))throw Error('Invalid dictionary rows');
  return rows.map(r=>{const source=m.sources[r.source];return {...structuredClone(r),term:key,source:source.id,version:source.version,digest:source.digest,license:source.license,attribution:source.attribution}})
 }
 return {lookup,clear:()=>cache.clear(),stats:()=>({forms:m.forms,shards:m.shards.length,cachedShards:cache.size,shardReads:reads})};
}
