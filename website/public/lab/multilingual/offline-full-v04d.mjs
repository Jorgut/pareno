// Local research only. Manifest pin is populated only from actual deterministic export evidence.
export const FULL_PACK_PIN='03de3e91eb64ed3fbb4158341e01b9f4ae4defa9dba93697720a7c022c74d09e';
const DB='pareno-offline-full-en-v04d',STORE='files',META='manifest.json';
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const parse=b=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
const validHash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export async function verifyFullManifest(bytes,pin=FULL_PACK_PIN){
 if(!validHash(pin)||bytes.byteLength>64000||await hash(bytes)!==pin)throw Error('Unrecognized full pack manifest');
 const m=parse(bytes);
 if(m.schemaVersion!==1||m.source!=='oewn-full-v1'||m.locale!=='en'||m.version!=='2025-1'||m.license!=='CC-BY-4.0'||m.algorithm!=='sha256-first-byte-mod-64-nfc'||m.sourceArchiveSHA256!=='9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe'||!Array.isArray(m.shards)||m.shards.length!==64)throw Error('Invalid full pack manifest');
 let forms=0,links=0,total=0;
 for(const [i,s] of m.shards.entries()){
  if(s.file!=='shard-'+String(i).padStart(2,'0')+'.json'||!validHash(s.sha256)||!Number.isInteger(s.bytes)||s.bytes<1||s.bytes>4_000_000||!Number.isInteger(s.forms)||s.forms<1||!Number.isInteger(s.senseLinks)||s.senseLinks<s.forms)throw Error('Invalid shard manifest');
  forms+=s.forms;links+=s.senseLinks;total+=s.bytes;
 }
 if(forms!==m.forms||links!==m.senseLinks||total>150_000_000)throw Error('Invalid full pack totals');
 return m;
}
export async function shardIndex(term){
 if(typeof term!=='string'||!term.trim()||term.length>256)throw Error('Invalid query');
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(term.normalize('NFC'))));
 return digest[0]%64;
}
function open(){
 return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
}
async function transaction(mode,fn){
 const db=await open();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let result;
  tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Offline storage transaction failed'));
  try{fn(store,v=>{result=v})}catch(e){tx.abort();reject(e)}
 })}finally{db.close()}
}
async function readFile(key){
 return transaction('readonly',(s,done)=>{const r=s.get(key);r.onsuccess=()=>done(r.result)});
}
export async function fullPackStatus(){
 if(!FULL_PACK_PIN)return {state:'unavailable'};
 const file=await readFile(META);if(!file)return {state:'missing'};
 const manifest=await verifyFullManifest(await file.arrayBuffer());return {state:'ready',forms:manifest.forms,senseLinks:manifest.senseLinks,bytes:manifest.shards.reduce((n,s)=>n+s.bytes,0)};
}
export async function importFullPack(files,consent){
 if(consent!==true||!FULL_PACK_PIN)throw Error('Explicit approved full pack import required');
 const all=Array.from(files||[]);if(all.length!==65||new Set(all.map(f=>f.name)).size!==65)throw Error('Select exactly manifest.json and 64 shard JSON files');
 const byName=new Map(all.map(f=>[f.name,f])),meta=byName.get(META);
 if(!meta||meta.size>64000)throw Error('Missing or invalid manifest file');
 const m=await verifyFullManifest(await meta.arrayBuffer());
 for(const s of m.shards){
  const file=byName.get(s.file);if(!file||file.size!==s.bytes||await hash(await file.arrayBuffer())!==s.sha256)throw Error('Shard digest mismatch: '+s.file);
 }
 // Each Blob stays in IndexedDB, not one giant parsed in-memory index. One transaction replaces all files or none.
 await transaction('readwrite',(store)=>{store.clear();for(const file of all)store.put(file,file.name)});
 return fullPackStatus();
}
export async function removeFullPack(consent){
 if(consent!==true)throw Error('Explicit removal required');
 await transaction('readwrite',s=>s.clear());
}
export async function lookupFullPack(term){
 if(!FULL_PACK_PIN)return [];
 const key=term.normalize('NFC'),idx=await shardIndex(key),name='shard-'+String(idx).padStart(2,'0')+'.json';
 const pair=await transaction('readonly',(store,done)=>{
  const a=store.get(META),b=store.get(name);b.onsuccess=()=>done([a.result,b.result]);
 });
 if(!pair[0])return [];
 const m=await verifyFullManifest(await pair[0].arrayBuffer()),shard=m.shards[idx],file=pair[1];
 if(!file||file.size!==shard.bytes)throw Error('Missing full dictionary shard');
 const bytes=await file.arrayBuffer();if(await hash(bytes)!==shard.sha256)throw Error('Full dictionary shard integrity failure');
 const index=parse(bytes);
 if(!Object.hasOwn(index,key))return [];
 const rows=index[key];if(!Array.isArray(rows)||rows.some(r=>typeof r.id!=='string'||!Array.isArray(r.definitions)||!r.definitions.length||!r.definitions.every(d=>typeof d==='string')))throw Error('Invalid full dictionary row');
 return rows.map(r=>({...r,term:key,locale:m.locale,source:m.source,version:m.version,digest:FULL_PACK_PIN,license:m.license,attribution:m.attribution}));
}
