import {lookupDomain,domainCatalog} from './domain-lexicon-v04d.mjs';
import {LexicalLibrary,validateManifest,PACK_LOCALES,validateGrade} from './lexical-v04d.mjs';
const id=m=>JSON.stringify([m.locale,m.source]);
const allowed=['reader','writer','conversation'];
// Storage adapter interface: get, put, delete, entries. One atomic record per pack.
export class IndexedPackStore{
 constructor(db){this.db=db}
 static open(name='pareno-lexical-v04d'){
  return new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('packs');r.onsuccess=()=>resolve(new IndexedPackStore(r.result));r.onerror=()=>reject(r.error)})
 }
 op(mode,fn){return new Promise((resolve,reject)=>{const tx=this.db.transaction('packs',mode),r=fn(tx.objectStore('packs'));tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error||r.error)})}
 put(k,v){return this.op('readwrite',s=>s.put(v,k))}
 delete(k){return this.op('readwrite',s=>s.delete(k))}
 entries(){return new Promise((resolve,reject)=>{const tx=this.db.transaction('packs'),r=tx.objectStore('packs').openCursor(),out=[];r.onsuccess=()=>{const c=r.result;if(c){out.push([c.key,c.value]);c.continue()}};tx.oncomplete=()=>resolve(out);tx.onabort=tx.onerror=()=>reject(tx.error)})}
}
export const parsePackJSON=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
export class PackRuntime{
 #registry;#store;#library;#queue=Promise.resolve();
 constructor(registry,store){this.#registry=structuredClone(registry);this.#store=store;this.#library=new LexicalLibrary(registry)}
 #serial(fn){const p=this.#queue.then(fn);this.#queue=p.catch(()=>{});return p}
 async #load(records){const lib=new LexicalLibrary(this.#registry);for(const [k,r] of records){if(k!==id(r.manifest))throw Error('Stored identity mismatch');await lib.install(r.bytes,r.manifest,parsePackJSON)}return lib}
 restore(){return this.#serial(async()=>{const lib=await this.#load(await this.#store.entries());this.#library=lib;return lib.list()})}
 install(bytes,manifest,consent){return this.#serial(async()=>{if(consent!==true)throw Error('Explicit installation required');const m=validateManifest(manifest,this.#registry);const k=id(m),records=(await this.#store.entries()).filter(([x])=>x!==k);const record={bytes:bytes.slice(),manifest:m};const candidate=await this.#load([...records,[k,record]]);await this.#store.put(k,record);this.#library=candidate;return candidate.list()})}
 remove(k,consent){return this.#serial(async()=>{if(consent!==true)throw Error('Explicit removal required');const candidate=await this.#load((await this.#store.entries()).filter(([x])=>x!==k));await this.#store.delete(k);this.#library=candidate;return candidate.list()})}
 async download(manifest,consent,fetcher=fetch){if(consent!==true)throw Error('Explicit download required');const m=validateManifest(manifest,this.#registry);const r=this.#registry.find(x=>x.id===m.source&&x.version===m.version&&x.sha256===m.sha256);if(typeof r.url!=='string'||new URL(r.url).protocol!=='https:')throw Error('Approved HTTPS URL required');const response=await fetcher(r.url,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok||!response.body)throw Error('Download unavailable');const reader=response.body.getReader();let n=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>150_000_000)throw Error('Pack size limit');chunks.push(value)}}finally{await reader.cancel()}const b=new Uint8Array(n);let offset=0;for(const chunk of chunks){b.set(chunk,offset);offset+=chunk.length}return this.install(b,m,true)}
 list(){return this.#library.list()}
 query(request){return this.#library.query(request)}
}
// No CEFR equivalence inferred; exact source records only.
export function gradeLookup(records,{locale,term,pos}){if(!PACK_LOCALES.includes(locale)||typeof term!=='string')throw Error('Invalid grade request');return records.filter(r=>r.locale===locale&&r.term===term&&(!pos||r.pos===pos)).map(validateGrade)}
export function productLexicalAdapter(runtime,channel){if(!allowed.includes(channel))throw Error('Unknown product');return Object.freeze({lookup:(locale,term)=>runtime.query({locale,term,channel}),resources:()=>runtime.list(),lookupDomain:(query)=>lookupDomain(query),domains:()=>domainCatalog()})}
