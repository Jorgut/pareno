// Separate bilingual research store. No corpus network requests or new permissions.
import {verifyManifest} from './shared/range-manifest-v010.mjs';
import {openBilingualIndex} from './shared/bilingual-index-v010.mjs';
export const BILINGUAL_PIN=Object.freeze({"locale":"en","version":"v010-bilingual-1","forms":80969,"senseLinks":120459,"manifestSHA256":"b9c8d003d59fbd4afb1f54499539e2c7006cb523cf35c59f5cf708e26dfc3b32","manifestBytes":6141,"totalShardBytes":26452623,"largestShardBytes":994233,"shards":27}),BILINGUAL_ID='pareno-bilingual-en-zh-v010';
const DB='pareno-bilingual-v010',GEN='generation',MANIFEST='manifest.json';
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function tx(mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction('files',mode),s=t.objectStore('files');let value,error;t.oncomplete=()=>resolve(value);t.onabort=t.onerror=()=>reject(error||t.error||Error('Dictionary storage failed'));const abort=e=>{error=e;t.abort()};try{fn(s,v=>{value=v},abort)}catch(e){abort(e)}})}finally{db.close()}}
function snapshot(key){return tx('readonly',(s,done)=>{const a=s.get(GEN),b=s.get(key);b.onsuccess=()=>done({generation:a.result??null,file:b.result})})}
async function replace(files,expected){await tx('readwrite',(s,done,abort)=>{const r=s.get(GEN);r.onsuccess=()=>{if((r.result??null)!==expected){abort(Error('Dictionary changed in another panel. Retry.'));return}s.clear();for(const [k,v] of files)s.put(v,k);s.put(crypto.randomUUID(),GEN)}})}
async function verifiedManifest(bytes){const m=await verifyManifest(bytes,BILINGUAL_PIN);if(m.definitionLocale!=='zh'||m.distributionApproved!==false||m.shards.length!==BILINGUAL_PIN.shards||m.shards.some(s=>s.bytes>1000000))throw Error('Unexpected bilingual inventory');return m}
// Optional full local build: read extension-owned immutable shards directly, never
// duplicate the corpus into IndexedDB. A missing packaged manifest is normal for Lite.
let embeddedPromise;
function embeddedResource(){
 if(!embeddedPromise)embeddedPromise=(async()=>{
  if(!globalThis.chrome?.runtime?.getURL)return null;
  const root=chrome.runtime.getURL('embedded-dictionary-v010/');
  let response;try{response=await fetch(root+'manifest.json')}catch{return null}
  if(!response.ok)return null;
  const bytes=new Uint8Array(await response.arrayBuffer()),m=await verifiedManifest(bytes);
  return {bytes,m,readShard:async name=>{
   const shard=m.shards.find(s=>s.file===name);if(!shard)throw Error('Unknown embedded shard');
   const response=await fetch(root+name);if(!response.ok)throw Error('Embedded shard unavailable');
   return new Uint8Array(await response.arrayBuffer());
  }};
 })();
 return embeddedPromise;
}
export async function bilingualStatus(){
 const s=await snapshot(MANIFEST);
 if(s.file){const m=await verifiedManifest(new Uint8Array(await s.file.arrayBuffer()));return {digest:BILINGUAL_PIN.manifestSHA256,count:m.forms,generation:s.generation}}
 const embedded=await embeddedResource();return embedded?{digest:BILINGUAL_PIN.manifestSHA256,count:embedded.m.forms,generation:'embedded:'+BILINGUAL_PIN.manifestSHA256,embedded:true}:null;
}
export async function installBilingual(bytes,readShard,consent,progress=()=>{}){
 if(consent!==true||typeof readShard!=='function')throw Error('Explicit local import required');
 const start=await snapshot(MANIFEST),m=await verifiedManifest(bytes),files=[[MANIFEST,new Blob([bytes])]];let count=0;
 for(const s of m.shards){const raw=await readShard(s.file);if(!(raw instanceof Uint8Array)||raw.length!==s.bytes||await hash(raw)!==s.sha256)throw Error('Shard checksum mismatch: '+s.file);files.push([s.file,new Blob([raw])]);count+=s.forms;progress(count,m.forms)}
 await replace(files,start.generation);return m.forms;
}
// Single-file container; retain exact manifest and shard checks and atomic replacement.
export async function openLocalBilingualPack(file){
 if(!(file instanceof Blob)||file.size!==12+BILINGUAL_PIN.manifestBytes+BILINGUAL_PIN.totalShardBytes)throw Error('Dictionary resource size mismatch.');
 const head=new Uint8Array(await file.slice(0,12).arrayBuffer());
 if(new TextDecoder().decode(head.slice(0,8))!=='PRENO010'||new DataView(head.buffer).getUint32(8)!==BILINGUAL_PIN.manifestBytes)throw Error('Invalid dictionary resource header.');
 const bytes=new Uint8Array(await file.slice(12,12+BILINGUAL_PIN.manifestBytes).arrayBuffer()),m=await verifiedManifest(bytes);
 const ranges=new Map();let offset=12+bytes.length;
 for(const shard of m.shards){ranges.set(shard.file,[offset,offset+shard.bytes]);offset+=shard.bytes}
 if(offset!==file.size)throw Error('Dictionary resource length mismatch.');
 return {bytes,readShard:async name=>{const range=ranges.get(name);if(!range)throw Error('Missing shard');return new Uint8Array(await file.slice(...range).arrayBuffer())}};
}
export async function removeBilingual(consent){if(consent!==true)throw Error('Explicit removal required');await replace([],(await snapshot(MANIFEST)).generation)}
export function createBilingualReader(){
 let current=null;
 return {async lookup(term){return (await this.lookupMany([term]))[0]||[]},async lookupMany(terms){
 if(!Array.isArray(terms)||terms.length>256||terms.some(t=>typeof t!=='string'||!t.trim()||t.length>256))throw Error('Invalid batch');
 for(let i=0;i<3;i++){
 const start=await snapshot(MANIFEST);if(!start.file){
 const embedded=await embeddedResource();if(!embedded){current=null;return terms.map(()=>[])}
 const generation='embedded:'+BILINGUAL_PIN.manifestSHA256;
 if(!current||current.generation!==generation)current={generation,index:await openBilingualIndex(embedded.bytes,BILINGUAL_PIN,embedded.readShard)};
 const active=current.index,rows=new Array(terms.length);
 for(const [term,i] of terms.map((term,i)=>[term,i]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0))rows[i]=await active.lookup(term);
 if((await snapshot(MANIFEST)).generation===start.generation)return rows;
 current=null;continue;
 }
 try{
 if(!current||current.generation!==start.generation){
 const generation=start.generation;
 const index=await openBilingualIndex(new Uint8Array(await start.file.arrayBuffer()),BILINGUAL_PIN,async name=>{
 const s=await snapshot(name);if(s.generation!==generation)throw Error('Dictionary generation changed');if(!s.file)throw Error('Missing dictionary shard');return new Uint8Array(await s.file.arrayBuffer());
 });
 current={generation,index};
 }
 const active=current.index,rows=new Array(terms.length);for(const [term,i] of terms.map((term,i)=>[term,i]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0))rows[i]=await active.lookup(term);if((await snapshot(MANIFEST)).generation===start.generation)return rows;
 }catch(e){if((await snapshot(MANIFEST)).generation===start.generation)throw e}
 current=null;
 }throw Error('Dictionary changed during lookup; retry.');
 },stats:()=>current?.index.stats()??{cachedShards:0,shardReads:0}}
}
export function registerBilingual(registry){
 const reader=createBilingualReader();
 registry.register({id:BILINGUAL_ID,version:BILINGUAL_PIN.version,locales:['en'],format:'sharded-v1',count:BILINGUAL_PIN.forms,bytes:BILINGUAL_PIN.totalShardBytes,digest:BILINGUAL_PIN.manifestSHA256,definitionLocale:'zh',license:'Source-specific; local research only',attribution:'PARENO editorial; Wiktionary contributors; WikDict / FreeDict; Kaikki / Wiktextract',scope:'Unified bilingual research index'},{
 status:bilingualStatus,install:async()=>{throw Error('Select manifest and shards')},
 installSharded:installBilingual,remove:removeBilingual,
 query:async(locale,term)=>locale==='en'?(await reader.lookup(term)).map(r=>({...r,id:r.source+':'+r.id,upstream:{source:r.source,id:r.id,version:r.version,digest:r.digest,license:r.license,attribution:r.attribution,definitionLocale:r.definitionLocale},definitions:r.definitions})):[]});
 return registry;
}
export function bindBilingual(doc,registry,serial,onChange){
 const el=id=>doc.getElementById(id),file=el('bilingual-files'),status=el('bilingual-status'),install=el('bilingual-install'),remove=el('bilingual-remove');
 const refresh=async()=>{const s=await registry.status(BILINGUAL_ID),built=!!(await embeddedResource());status.textContent=built?'80,969 bilingual headwords built in. Offline reading ready; no import required.':s?'80,969 bilingual headwords installed locally. Lookup and bounded English–Chinese research reading.':'Unified bilingual dictionary not installed.';file.disabled=install.disabled=remove.disabled=built};
 const run=fn=>serial(async()=>{file.disabled=install.disabled=remove.disabled=true;try{await fn();await refresh();await chrome.storage.local.set({parenoBilingualGenerationV010:crypto.randomUUID()});onChange?.()}catch(e){status.textContent=e.message}finally{file.disabled=install.disabled=remove.disabled=false;try{file.disabled=install.disabled=remove.disabled=!!(await embeddedResource())}catch{}}});
 install.onclick=()=>run(async()=>{if(await embeddedResource())throw Error('Built-in dictionary is already available.');const selected=Array.from(file.files||[]);if(selected.length===1&&selected[0].name.toLowerCase().endsWith('.pareno-dict')){
 const pack=await openLocalBilingualPack(selected[0]);
 await registry.installSharded(BILINGUAL_ID,pack.bytes,pack.readShard,true,(done,total)=>{status.textContent='Verifying '+done.toLocaleString('en-US')+' / '+total.toLocaleString('en-US')+' headwords'});file.value='';return;
 }const map=new Map(selected.map(f=>[f.name,f])),mf=map.get(MANIFEST);if(selected.length!==28||map.size!==28||!mf||mf.size!==BILINGUAL_PIN.manifestBytes)throw Error('Select the exact manifest and all 27 shards.');
 await registry.installSharded(BILINGUAL_ID,new Uint8Array(await mf.arrayBuffer()),async name=>{const f=map.get(name);if(!f)throw Error('Missing shard: '+name);return new Uint8Array(await f.arrayBuffer())},true,(done,total)=>{status.textContent='Verifying '+done.toLocaleString('en-US')+' / '+total.toLocaleString('en-US')+' headwords'});file.value=''});
 remove.onclick=()=>run(async()=>{if(await embeddedResource())throw Error('Built-in dictionary cannot be removed separately.');await registry.remove(BILINGUAL_ID,true)});refresh().catch(e=>{status.textContent=e.message});
}
