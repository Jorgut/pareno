export const FULL_DIGEST='05a98ea6bc76a45a533edbb31d0b37d8607fdf45dc9fec404a4024e7ec69d1be';
export const FULL_BYTES=25858876;
// Experimental full-pack storage; caller supplies an independently approved digest.
export class FullIndex {
 constructor(db){this.db=db}
 static open(name='pareno-full-index-v05'){
  return new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore('senses',{keyPath:'id'});s.createIndex('forms','forms',{multiEntry:true});r.result.createObjectStore('meta')};r.onsuccess=()=>resolve(new FullIndex(r.result));r.onerror=()=>reject(r.error)})
 }
 async install(bytes,approvedDigest,consent,onProgress=()=>{}){
  if(consent!==true||!(bytes instanceof Uint8Array)||bytes.length>150_000_000||approvedDigest!==FULL_DIGEST||bytes.length!==FULL_BYTES)throw Error('Explicit approved resource required');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==approvedDigest)throw Error('Resource digest mismatch');
  const previous=await this.status();if(previous?.digest===hash&&previous.senses===185129){onProgress(185129,185129);return 185129}
  const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(!Array.isArray(rows)||rows.length!==185129)throw Error('Unexpected full OEWN sense count');
  const ids=new Set();for(const r of rows){if(typeof r.id!=='string'||!r.id||ids.has(r.id)||!Array.isArray(r.forms)||!r.forms.length||!r.forms.every(s=>typeof s==='string'&&s.length>0)||!Array.isArray(r.definitions)||!r.definitions.length||!r.definitions.every(s=>typeof s==='string'&&s.length>0))throw Error('Invalid sense');ids.add(r.id)}
  return new Promise((resolve,reject)=>{const tx=this.db.transaction(['senses','meta'],'readwrite'),s=tx.objectStore('senses');let i=0;const batch=()=>{const end=Math.min(rows.length,i+1000);let last;for(;i<end;i++){const r=rows[i];last=s.add({id:r.id,forms:[...new Set(r.forms.map(f=>f.normalize('NFC')))],definitions:r.definitions})}last.onsuccess=()=>{try{onProgress(i,rows.length)}catch{}if(i<rows.length)batch();else tx.objectStore('meta').put({digest:hash,senses:rows.length,source:'oewn-full-v05',license:'CC-BY-4.0'},'installed')}};tx.oncomplete=()=>resolve(rows.length);tx.onabort=tx.onerror=()=>reject(tx.error);s.clear();batch()})
 }
 query(term){if(typeof term!=='string'||!term.trim()||term.length>256)throw Error('Invalid query');return new Promise((resolve,reject)=>{const tx=this.db.transaction('senses'),r=tx.objectStore('senses').index('forms').getAll(term.normalize('NFC'));tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error)})}
 status(){return new Promise((resolve,reject)=>{const tx=this.db.transaction('meta'),r=tx.objectStore('meta').get('installed');tx.oncomplete=()=>resolve(r.result??null);tx.onabort=tx.onerror=()=>reject(tx.error)})}
 remove(consent){if(consent!==true)throw Error('Explicit removal required');return new Promise((resolve,reject)=>{const tx=this.db.transaction(['senses','meta'],'readwrite');tx.objectStore('senses').clear();tx.objectStore('meta').clear();tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error)})}
 close(){this.db.close()}
}
