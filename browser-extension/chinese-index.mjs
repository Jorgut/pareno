export const CHINESE_DIGEST='ac996228a3407a7e3c59cfa94d0175a53346602c9c600eece928fa52b170322d';
export const CHINESE_BYTES=27239996;
// Research-only shared sense store. The digest must be pinned independently before product installation.
const locales=['zh-Hans','zh-Hant'];
export class ChineseIndex{
 constructor(db){this.db=db}
 static open(name='pareno-cedict-20261207-research-v05'){return new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{const db=r.result,s=db.createObjectStore('senses',{keyPath:'id'});s.createIndex('hans','hans',{multiEntry:true});s.createIndex('hant','hant',{multiEntry:true});db.createObjectStore('meta')};r.onsuccess=()=>resolve(new ChineseIndex(r.result));r.onerror=()=>reject(r.error)})}
 async install(bytes,digest,consent,onProgress=()=>{}){
  if(consent!==true||!(bytes instanceof Uint8Array)||bytes.length>150000000||digest!==CHINESE_DIGEST||bytes.length!==CHINESE_BYTES)throw Error('Explicit approved local resource required');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==digest)throw Error('Resource digest mismatch');
  const previous=await this.status();if(previous?.digest===hash&&previous.records===125557){onProgress(125557,125557);return 125557}
  const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(!Array.isArray(rows)||rows.length!==125557)throw Error('Unexpected CC-CEDICT record count');
  const ids=new Set(),valid=a=>Array.isArray(a)&&a.length>0&&a.every(v=>typeof v==='string'&&v.trim());
  for(const r of rows){if(typeof r.id!=='string'||!/^[a-f0-9]{64}$/.test(r.id)||ids.has(r.id)||!valid(r.definitions)||typeof r.reading!=='string'||!r.reading.trim()||!locales.every(l=>valid(r.forms?.[l])))throw Error('Invalid record');ids.add(r.id)}
  return new Promise((resolve,reject)=>{const tx=this.db.transaction(['senses','meta'],'readwrite'),s=tx.objectStore('senses');let i=0;const batch=()=>{let last;for(const end=Math.min(i+1000,rows.length);i<end;i++){const r=rows[i];last=s.add({id:r.id,definitions:r.definitions,reading:r.reading,hans:[...new Set(r.forms['zh-Hans'].map(v=>v.normalize('NFC')))],hant:[...new Set(r.forms['zh-Hant'].map(v=>v.normalize('NFC')))]})}last.onsuccess=()=>{try{onProgress(i,rows.length)}catch{}if(i<rows.length)batch();else tx.objectStore('meta').put({digest:hash,records:rows.length,source:'cedict-20261207-v05',license:'CC-BY-SA-4.0'},'installed')}};tx.oncomplete=()=>resolve(rows.length);tx.onabort=tx.onerror=()=>reject(tx.error);s.clear();batch()})
 }
 query(locale,term){if(!locales.includes(locale)||typeof term!=='string'||!term.trim()||term.length>256)throw Error('Invalid query');return new Promise((resolve,reject)=>{const tx=this.db.transaction('senses'),r=tx.objectStore('senses').index(locale==='zh-Hans'?'hans':'hant').getAll(term.normalize('NFC'));tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error)})}
 status(){return new Promise((resolve,reject)=>{const tx=this.db.transaction('meta'),r=tx.objectStore('meta').get('installed');tx.oncomplete=()=>resolve(r.result??null);tx.onabort=tx.onerror=()=>reject(tx.error)})}
 remove(consent){if(consent!==true)throw Error('Explicit removal required');return new Promise((resolve,reject)=>{const tx=this.db.transaction(['senses','meta'],'readwrite');tx.objectStore('senses').clear();tx.objectStore('meta').clear();tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error)})}
 close(){this.db.close()}
}
