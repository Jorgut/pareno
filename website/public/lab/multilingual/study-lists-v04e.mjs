// Real observed local English study-list pins. Frequency ranking is not CEFR.
export const STUDY_LISTS=Object.freeze([
 {forms:5000,bytes:396571,sha256:'03047c8ce4d81f82764a08e4a75861a9e2e84ec4b4293459a8335e1a0e574dd1'},
 {forms:20000,bytes:1314127,sha256:'ea33f96e433d6d1b11f6d166652ad05059a75f24c727c9b0183192c0a6092bfa'},
 {forms:50000,bytes:3053262,sha256:'01891d85468287bcdd0ba3555adda299c7962e95a1ddb059f82a7b64206ada1c'}
]);
const DB='pareno-study-lists-v04e',STORE='terms',META='\u0000meta';
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function tx(mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction(STORE,mode),s=t.objectStore(STORE);let result;t.oncomplete=()=>resolve(result);t.onabort=t.onerror=()=>reject(t.error||Error('Study list storage error'));try{fn(s,v=>{result=v})}catch(e){t.abort();reject(e)}})}finally{db.close()}}
async function read(key){return tx('readonly',(s,done)=>{const r=s.get(key);r.onsuccess=()=>done(r.result)})}
export async function importStudyList(file,consent){
 if(consent!==true||!file||file.size>4_000_000)throw Error('Select an approved local study list');
 const raw=await file.arrayBuffer(),sha256=await hash(raw),pin=STUDY_LISTS.find(p=>p.sha256===sha256&&p.bytes===file.size);
 if(!pin)throw Error('Study list checksum mismatch');
 const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 if(data.schemaVersion!==1||data.locale!=='en'||data.frequency?.source!=='wordfreq'||data.frequency?.version!=='3.1.1'||data.grading?.source!=='CEFR-J'||data.grading?.version!=='1.6'||!Array.isArray(data.items)||data.items.length!==pin.forms)throw Error('Invalid study list');
 const seen=new Set();
 for(const [i,r] of data.items.entries()){
  if(typeof r.term!=='string'||!r.term.trim()||r.term.includes('\u0000')||seen.has(r.term)||r.rank!==i+1||!Number.isFinite(r.zipf)||!Array.isArray(r.grades)||r.grades.some(g=>typeof g.pos!=='string'||!['A1','A2','B1','B2'].includes(g.level)))throw Error('Invalid study record');
  seen.add(r.term);
 }
 await tx('readwrite',s=>{s.clear();s.put({forms:pin.forms,sha256,frequency:data.frequency,grading:data.grading},META);for(const r of data.items)s.put(r,r.term)});
 return studyListStatus();
}
export async function studyListStatus(){return (await read(META))||null}
export async function lookupStudyTerm(term){
 if(typeof term!=='string'||!term.trim()||term.includes('\u0000')||term.length>256)return null;
 return (await read(term.normalize('NFC')))||null;
}
export async function removeStudyList(consent){if(consent!==true)throw Error('Explicit removal required');await tx('readwrite',s=>s.clear())}
