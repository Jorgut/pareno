// Local research adapter. Product registration requires an independently reviewed manifest pin.
const locales=['es','fr','de','ru','ko','ar','he'],hex=/^[a-f0-9]{64}$/;
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
const decode=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
const transaction=(db,stores,mode,fn)=>new Promise((resolve,reject)=>{const tx=db.transaction(stores,mode);let result;try{result=fn(tx)}catch(e){tx.abort();reject(e);return}tx.oncomplete=()=>resolve(result?.result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Transaction failed'))});
export async function verifyManifest(bytes,pin){
 if(!(bytes instanceof Uint8Array)||bytes.length>2_000_000||!hex.test(pin)||await sha(bytes)!==pin)throw Error('Manifest digest mismatch');
 const m=decode(bytes);
 if(m.schema!==1||!locales.includes(m.locale)||m.source!=='english-wiktionary-kaikki'||m.snapshot!=='2026-10-01'||m.archiveSHA256!=='5ff2c072f8099f2d2ce484bd6957bf179f046d2ad37bc36555edf8bb84cb5291'||m.definitionLocale!=='en'||!m.license||!m.attribution||!Number.isSafeInteger(m.count)||m.count<1||!Array.isArray(m.shards)||!m.shards.length||m.shards.length>2000)throw Error('Invalid manifest');
 let count=0;for(const [i,s] of m.shards.entries()){if(s.name!==String(i).padStart(5,'0')+'.json'||!hex.test(s.sha256)||!Number.isSafeInteger(s.count)||s.count<1||s.count>5000||!Number.isSafeInteger(s.bytes)||s.bytes<1||s.bytes>24_000_000)throw Error('Invalid shard');count+=s.count}if(count!==m.count)throw Error('Manifest count mismatch');return m;
}
export class ShardedResearchIndex{
 constructor(db,locale,pin){this.db=db;this.locale=locale;this.pin=pin}
 static async open(locale,pin){
  if(!locales.includes(locale)||!hex.test(pin))throw Error('Invalid resource identity');
  return new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-shard-research-v05-'+locale+'-'+pin,1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore('senses',{keyPath:'id'});s.createIndex('word','word');r.result.createObjectStore('meta')};r.onsuccess=()=>resolve(new ShardedResearchIndex(r.result,locale,pin));r.onerror=()=>reject(r.error)})
 }
 status(){return transaction(this.db,['meta'],'readonly',tx=>tx.objectStore('meta').get('complete'))}
 #exclusive(fn){if(!globalThis.navigator?.locks?.request)throw Error('Safe cross-panel dictionary locking unavailable');return navigator.locks.request('pareno-shard:'+this.locale+':'+this.pin,{mode:'exclusive'},fn)}
 async install(manifestBytes,readShard,consent,onProgress=()=>{}){
  if(consent!==true||typeof readShard!=='function')throw Error('Explicit installation required');
  return this.#exclusive(()=>this.#install(manifestBytes,readShard,onProgress));
 }
 async #install(manifestBytes,readShard,onProgress){
  const m=await verifyManifest(manifestBytes,this.pin);if(m.locale!==this.locale)throw Error('Locale mismatch');
  const existing=await this.status();if(existing?.digest===this.pin&&existing.count===m.count)return m.count;
  // Unfinished shards are never exposed as an installed dictionary.
  await this.#clear();let done=0;
  try{for(const s of m.shards){const bytes=await readShard(s.name);if(!(bytes instanceof Uint8Array)||bytes.length!==s.bytes||await sha(bytes)!==s.sha256)throw Error('Shard digest mismatch');const rows=decode(bytes);if(!Array.isArray(rows)||rows.length!==s.count)throw Error('Shard count mismatch');
   for(const r of rows)if(!hex.test(r.id)||typeof r.word!=='string'||!r.word.trim()||typeof r.pos!=='string'||!Array.isArray(r.definitions)||!r.definitions.length||!r.definitions.every(x=>typeof x==='string'&&x.trim())||!Array.isArray(r.tags)||!Array.isArray(r.formOf)||!Array.isArray(r.altOf))throw Error('Invalid lexical row');
   await transaction(this.db,['senses'],'readwrite',tx=>{const store=tx.objectStore('senses');for(const r of rows)store.add({...r,word:r.word.normalize('NFC')})});
   done+=rows.length;try{onProgress(done,m.count)}catch{}
  }if(done!==m.count)throw Error('Incomplete install');
  await transaction(this.db,['meta'],'readwrite',tx=>tx.objectStore('meta').put({digest:this.pin,count:done,locale:this.locale,source:m.source,snapshot:m.snapshot,license:m.license},'complete'));return done;
  }catch(e){await this.#clear();throw e}
 }
 async query(term){if(typeof term!=='string'||!term.trim()||term.length>256)throw Error('Invalid query');return new Promise((resolve,reject)=>{const tx=this.db.transaction(['meta','senses'],'readonly');let rows=[];const req=tx.objectStore('meta').get('complete');req.onsuccess=()=>{if(req.result?.digest!==this.pin)return;const q=tx.objectStore('senses').index('word').getAll(term.normalize('NFC'));q.onsuccess=()=>{rows=q.result}};tx.oncomplete=()=>resolve(rows);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Lookup failed'))})}
 remove(consent){if(consent!==true)throw Error('Explicit removal required');return this.#exclusive(()=>this.#clear())}
 #clear(){return transaction(this.db,['senses','meta'],'readwrite',tx=>{tx.objectStore('senses').clear();tx.objectStore('meta').clear()})}
 close(){this.db.close()}
}
