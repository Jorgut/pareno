import {FULL_PACKS,FULL_PACK_REVISIONS} from './full-pack-registry-v04e.mjs';
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const parse=b=>JSON.parse(decoder.decode(b));
const digest=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const locales=new Set(['en','zh-Hans','zh-Hant','ja','es','fr','de','ru','ko','ar','he']);
export const fullPackCatalog=()=>structuredClone(FULL_PACKS);
export const fullPackRevisions=locale=>structuredClone([...FULL_PACKS,...FULL_PACK_REVISIONS].filter(p=>p.locale===locale));
async function identify(locale,bytes){const h=await hash(bytes),p=[...FULL_PACKS,...FULL_PACK_REVISIONS].find(p=>p.locale===locale&&p.manifestSHA256===h);if(!p)throw Error('Manifest checksum mismatch');return {p,m:await verifyManifest(bytes,p)}}
const record=locale=>{const p=FULL_PACKS.find(x=>x.locale===locale);if(!p)throw Error('No pinned full dictionary for this language');return p};
// SQLite BINARY collation on UTF-8 is byte ordering, not JavaScript UTF-16 ordering.
export function compareUTF8(a,b){const x=encoder.encode(a),y=encoder.encode(b);for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]-y[i];return x.length-y.length}
export function findShard(shards,term){
 let low=0,high=shards.length-1;
 while(low<=high){const mid=(low+high)>>1,s=shards[mid];if(compareUTF8(term,s.first)<0)high=mid-1;else if(compareUTF8(term,s.last)>0)low=mid+1;else return s}
 return null;
}
export async function verifyManifest(bytes,pin){
 if(!pin||!digest(pin.manifestSHA256)||bytes.byteLength>2_000_000||await hash(bytes)!==pin.manifestSHA256)throw Error('Manifest checksum mismatch');
 const m=parse(bytes);
 if(m.schemaVersion!==2||m.locale!==pin.locale||!locales.has(m.locale)||m.source!=='pareno-full-'+m.locale||m.version!==(pin.version||'v04e-1')||m.algorithm!=='nfc-utf8-ordered-ranges'||!Array.isArray(m.shards)||!m.shards.length||m.shards.length>2500||!Array.isArray(m.sources)||!m.sources.length||m.sources.length>8)throw Error('Invalid full pack manifest');
 if(m.sources.some(s=>!digest(s.digest)||!['id','version','license','attribution'].every(k=>typeof s[k]==='string'&&s[k].trim())))throw Error('Invalid source identity');
 let forms=0,links=0,total=0,last=null;
 for(const [i,s] of m.shards.entries()){
  if(s.file!=='shard-'+String(i).padStart(5,'0')+'.json'||!digest(s.sha256)||!Number.isInteger(s.bytes)||s.bytes<1||s.bytes>4_000_000||!Number.isInteger(s.forms)||s.forms<1||!Number.isInteger(s.senseLinks)||s.senseLinks<s.forms||typeof s.first!=='string'||typeof s.last!=='string'||compareUTF8(s.first,s.last)>0||(last!==null&&compareUTF8(last,s.first)>=0))throw Error('Invalid shard range');
  last=s.last;forms+=s.forms;links+=s.senseLinks;total+=s.bytes;
 }
 if(forms!==m.forms||forms!==pin.forms||links!==m.senseLinks||links!==pin.senseLinks||total!==pin.totalShardBytes||total>1_500_000_000)throw Error('Invalid inventory totals');
 return m;
}
const GENERATION='\u0000generation';
function open(locale){if(!locales.has(locale))throw Error('Invalid locale');return new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-full-v04e-'+locale,1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function tx(locale,mode,fn){const db=await open(locale);try{return await new Promise((resolve,reject)=>{const t=db.transaction('files',mode),s=t.objectStore('files');let value,failure;t.oncomplete=()=>resolve(value);t.onabort=t.onerror=()=>reject(failure||t.error||Error('Storage transaction failed'));const abort=e=>{failure=e;t.abort()};try{fn(s,v=>{value=v},abort)}catch(e){abort(e)}})}finally{db.close()}}
async function get(locale,key){return tx(locale,'readonly',(s,done)=>{const r=s.get(key);r.onsuccess=()=>done(r.result)})}
async function generation(locale){return (await get(locale,GENERATION))??null}
// Compare and replace inside the same read/write transaction. Every successful mutation,
// including removal, gets a new token. Legacy stores without a token are handled as null.
async function replaceFiles(locale,entries,expected){
 const token=crypto.randomUUID();
 await tx(locale,'readwrite',(s,done,abort)=>{
  const r=s.get(GENERATION);
  r.onsuccess=()=>{
   if((r.result??null)!==expected){abort(Error('Dictionary changed in another tab; refresh and retry'));return}
   s.clear();for(const [name,blob] of entries)s.put(blob,name);s.put(token,GENERATION);
  };
 });
}
async function snapshot(locale,key){
 return tx(locale,'readonly',(s,done)=>{
  const a=s.get(GENERATION),b=s.get(key);
  b.onsuccess=()=>done({generation:a.result??null,file:b.result});
 });
}
export async function fullLanguageStatus(locale){record(locale);const f=await get(locale,'manifest.json');if(!f)return {state:'missing'};const {p,m}=await identify(locale,await f.arrayBuffer());return {state:'manifest installed',version:m.version,forms:m.forms,senseLinks:m.senseLinks,bytes:p.totalShardBytes,shards:m.shards.length}}
export async function importFullLanguage(locale,files,consent){
 if(consent!==true)throw Error('Explicit import required');
 record(locale);const expected=await generation(locale),all=Array.from(files||[]),byName=new Map(all.map(f=>[f.name,f])),mf=byName.get('manifest.json');
 if(!mf||byName.size!==all.length||mf.size>2_000_000)throw Error('Select exactly the matching manifest and all shards');
 const {p,m}=await identify(locale,await mf.arrayBuffer());if(all.length!==p.shards+1)throw Error('Select exactly the matching manifest and all shards');
 for(const s of m.shards){const f=byName.get(s.file);if(!f||f.size!==s.bytes||await hash(await f.arrayBuffer())!==s.sha256)throw Error('Shard checksum mismatch: '+s.file)}
 await replaceFiles(locale,all.map(f=>[f.name,f]),expected);
 return fullLanguageStatus(locale);
}
export async function removeFullLanguage(locale,consent){if(consent!==true)throw Error('Explicit removal required');record(locale);await replaceFiles(locale,[],await generation(locale))}
export async function lookupFullLanguage(locale,term){
 if(!FULL_PACKS.some(p=>p.locale===locale))return [];
 if(typeof term!=='string'||!term.trim()||term.length>256)throw Error('Invalid term');
 const key=term.normalize('NFC');
 for(let attempt=0;attempt<3;attempt++){
 const start=await snapshot(locale,'manifest.json'),mf=start.file;
 if(!mf)return [];
 const {p,m}=await identify(locale,await mf.arrayBuffer()),s=findShard(m.shards,key);
 if(!s)return [];
 const current=await snapshot(locale,s.file);
 if(current.generation!==start.generation)continue;
 const f=current.file;
 if(!f||f.size!==s.bytes)throw Error('Missing dictionary shard');
 const bytes=await f.arrayBuffer();if(await hash(bytes)!==s.sha256)throw Error('Dictionary shard checksum mismatch');
 const index=parse(bytes);if(!Object.hasOwn(index,key))return [];
 const rows=index[key];
 if(!Array.isArray(rows)||rows.some(r=>!Number.isInteger(r.source)||!m.sources[r.source]||typeof r.id!=='string'||!Array.isArray(r.definitions)||!r.definitions.length||!r.definitions.every(d=>typeof d==='string')))throw Error('Invalid dictionary rows');
 return rows.map(r=>{const source=m.sources[r.source];return {...r,term:key,locale,source:source.id,version:source.version,digest:source.digest,license:source.license,attribution:source.attribution,packDigest:p.manifestSHA256,feedbackDigest:p.feedbackBaseDigest||p.manifestSHA256}})
 }
 throw Error('Dictionary changed during lookup; refresh and retry');
}

async function verifiedBlob(blob,shard){
 return !!blob&&blob.size===shard.bytes&&await hash(await blob.arrayBuffer())===shard.sha256;
}
// Reuse renamed files by verified content, using only a recognized installed manifest.
async function reusableShards(locale){
 const mf=await get(locale,'manifest.json'),index=new Map();
 if(mf){try{const {m}=await identify(locale,await mf.arrayBuffer());for(const s of m.shards)index.set(s.sha256,s.file)}catch{}}
 return async s=>{const name=index.get(s.sha256)||s.file;return get(locale,name)};
}
// Exact approved manifest only. Reuse previously stored bytes by content hash; never trust filenames alone.
export async function planFullLanguageRepair(locale,manifestFile){
 record(locale);
 if(!manifestFile||manifestFile.size>2_000_000)throw Error('Select the approved target manifest');
 const {p,m}=await identify(locale,await manifestFile.arrayBuffer());
 const reusable=await reusableShards(locale);
 const required=[];let reusableBytes=0;
 for(const shard of m.shards){
  const old=await reusable(shard);
  if(await verifiedBlob(old,shard))reusableBytes+=shard.bytes;
  else required.push({file:shard.file,bytes:shard.bytes});
 }
 return {locale,manifestSHA256:p.manifestSHA256,required,reusableBytes,requiredBytes:required.reduce((n,s)=>n+s.bytes,0),totalBytes:p.totalShardBytes};
}
export async function repairFullLanguage(locale,files,consent){
 if(consent!==true)throw Error('Explicit repair required');
 record(locale);const expected=await generation(locale),all=Array.from(files||[]),provided=new Map(all.map(f=>[f.name,f])),mf=provided.get('manifest.json');
 if(!mf||all.length!==provided.size||mf.size>2_000_000)throw Error('Select the approved target manifest and required shards');
 const {m}=await identify(locale,await mf.arrayBuffer());
 const reusable=await reusableShards(locale);
 const names=new Set(['manifest.json',...m.shards.map(s=>s.file)]);
 if(all.some(f=>!names.has(f.name)))throw Error('Unexpected repair file');
 const verified=[['manifest.json',mf]];
 for(const shard of m.shards){
  const fresh=provided.get(shard.file);
  const blob=fresh||await reusable(shard);
  if(!await verifiedBlob(blob,shard))throw Error('Missing or invalid repair shard: '+shard.file);
  verified.push([shard.file,blob]);
 }
 // Keep the prior inventory on any verification or quota failure.
 await replaceFiles(locale,verified,expected);
 return fullLanguageStatus(locale);
}
