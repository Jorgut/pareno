import {FREQUENCY_PACKS} from './frequency-registry-v04e.mjs';
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const pin=locale=>{const p=FREQUENCY_PACKS.find(x=>x.locale===locale);if(!p)throw Error('No verified frequency resource for this locale');return p};
export const frequencyCatalog=()=>structuredClone(FREQUENCY_PACKS);
const META='\u0000meta';
function open(locale){pin(locale);return new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-frequency-v04e-'+locale,1);r.onupgradeneeded=()=>r.result.createObjectStore('terms');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function tx(locale,mode,fn){const db=await open(locale);try{return await new Promise((resolve,reject)=>{const t=db.transaction('terms',mode),s=t.objectStore('terms');let value;t.oncomplete=()=>resolve(value);t.onabort=t.onerror=()=>reject(t.error||Error('Frequency storage transaction failed'));try{fn(s,v=>{value=v})}catch(e){t.abort();reject(e)}})}finally{db.close()}}
async function get(locale,key){return tx(locale,'readonly',(s,done)=>{const r=s.get(key);r.onsuccess=()=>done(r.result)})}
export async function verifyFrequency(bytes,p){
 if(!p||bytes.byteLength!==p.payloadBytes||bytes.byteLength>4_000_000||await hash(bytes)!==p.payloadSHA256)throw Error('Frequency payload checksum mismatch');
 const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(!Array.isArray(rows)||rows.length!==p.matchedForms||rows.length>50000)throw Error('Frequency inventory mismatch');
 const seen=new Set();
 for(const [i,r]of rows.entries()){
  if(typeof r.term!=='string'||!r.term.trim()||r.term.includes('\u0000')||r.term.normalize('NFC')!==r.term||seen.has(r.term)||r.rank!==i+1||!Number.isFinite(r.zipf))throw Error('Invalid frequency row');
  seen.add(r.term);
 }
 return rows;
}
export async function importFrequency(locale,file,tier,consent){
 if(consent!==true||!file||![5000,20000,50000].includes(tier))throw Error('Explicit approved frequency import required');
 const p=pin(locale);if(file.size!==p.payloadBytes)throw Error('Frequency payload checksum mismatch');
 const rows=await verifyFrequency(await file.arrayBuffer(),p),count=Math.min(tier,rows.length);
 await tx(locale,'readwrite',s=>{s.clear();s.put({locale,tier,forms:count,available:rows.length,digest:p.payloadSHA256},META);for(const r of rows.slice(0,count))s.put(r,r.term)});
 return frequencyStatus(locale);
}
export async function frequencyStatus(locale){const m=await get(locale,META);if(m&&m.digest!==pin(locale).payloadSHA256)throw Error('Stored frequency identity changed');return m||null}
export async function lookupFrequency(locale,term){
 if(!FREQUENCY_PACKS.some(p=>p.locale===locale)||typeof term!=='string'||!term.trim()||term.length>256||term.includes('\u0000'))return null;
 const m=await frequencyStatus(locale);if(!m)return null;
 const r=await get(locale,term.normalize('NFC'));if(!r)return null;
 if(!Number.isInteger(r.rank)||r.rank<1||r.rank>m.forms||!Number.isFinite(r.zipf))throw Error('Stored frequency row invalid');
 return {...r,tier:m.tier,forms:m.forms,source:pin(locale).source,version:pin(locale).version,scriptScope:pin(locale).scriptScope};
}
export async function removeFrequency(locale,consent){if(consent!==true)throw Error('Explicit removal required');await tx(locale,'readwrite',s=>s.clear())}
