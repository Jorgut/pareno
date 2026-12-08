// Source-attested names only; local research, no definitions or automatic feedback.
export const PROFESSIONAL_INDEXES=Object.freeze([
  {
    "source": "getty",
    "sourceDigest": "c933dc054c1391d56be0a3e2738bbd8954ed5b720bbfdbb977fe3aaaf0362ff5",
    "concepts": 6410,
    "nameAssociations": 24338,
    "uniqueExactNames": 24311,
    "bytes": 1249367,
    "sha256": "938c32c881dba8ddd0b139b6f373e5946b0e9cfd9a8d80737f8a0411bab12197",
    "reviewStatus": "unreviewed",
    "distributionApproved": false
  },
  {
    "source": "mdn",
    "sourceDigest": "e5019a930f48f27aaf8becc6de3dc034f047af1f56d408a390744e827471f580",
    "concepts": 614,
    "nameAssociations": 614,
    "uniqueExactNames": 614,
    "bytes": 93614,
    "sha256": "b666290ead335dde9fe5a2a12fd6900c267fec0c89ac5a884a24050a639ae725",
    "reviewStatus": "unreviewed",
    "distributionApproved": false
  }
]);
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const sources=new Set(['getty','mdn']),META='\u0000meta';
const pin=source=>{const p=PROFESSIONAL_INDEXES.find(x=>x.source===source);if(!p)throw Error('No verified professional index available');return p};
export const professionalCatalog=()=>structuredClone(PROFESSIONAL_INDEXES);
function open(source){if(!sources.has(source))throw Error('Invalid source');return new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-professional-v04e-'+source,1);r.onupgradeneeded=()=>r.result.createObjectStore('names');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function tx(source,mode,fn){const db=await open(source);try{return await new Promise((resolve,reject)=>{const t=db.transaction('names',mode),s=t.objectStore('names');let value;t.oncomplete=()=>resolve(value);t.onabort=t.onerror=()=>reject(t.error||Error('Professional index storage failed'));try{fn(s,v=>{value=v})}catch(e){t.abort();reject(e)}})}finally{db.close()}}
async function get(source,key){return tx(source,'readonly',(s,done)=>{const r=s.get(key);r.onsuccess=()=>done(r.result)})}
export async function verifyProfessionalIndex(bytes,p){
 if(!p||bytes.byteLength!==p.bytes||bytes.byteLength>10_000_000||await hash(bytes)!==p.sha256)throw Error('Professional index checksum mismatch');
 const m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(m.schemaVersion!==1||m.source!==p.source||m.sourceDigest!==p.sourceDigest||m.reviewStatus!=='unreviewed'||m.distributionApproved!==false||!Array.isArray(m.records)||m.records.length!==p.concepts)throw Error('Invalid professional index');
 const seen=new Set(),index=new Map();let count=0;
 for(const r of m.records){
  if(typeof r.id!=='string'||!r.id.startsWith(p.source+':')||seen.has(r.id)||!Array.isArray(r.names)||!r.names.length||!Array.isArray(r.domains)||!r.domains.length||r.domains.some(d=>typeof d!=='string'||!d.trim())||typeof r.url!=='string'||!r.url.startsWith(p.source==='getty'?'https://data.getty.edu/':'https://developer.mozilla.org/'))throw Error('Invalid professional candidate');
  seen.add(r.id);
  for(const name of r.names){
   if(typeof name!=='string'||!name.trim()||name.length>512||name.includes('\u0000')||name.normalize('NFC')!==name)throw Error('Invalid candidate name');
   const found=index.get(name)||[];if(found.some(x=>x.id===r.id))throw Error('Duplicate name association');
   found.push({id:r.id,term:name,domains:r.domains,url:r.url,source:p.source,reviewStatus:'unreviewed'});index.set(name,found);count++;
  }
 }
 if(index.size!==p.uniqueExactNames||count!==p.nameAssociations)throw Error('Professional index coverage mismatch');
 return index;
}
export async function importProfessionalIndex(source,file,consent){
 if(consent!==true||!file)throw Error('Explicit local index import required');
 const p=pin(source);if(file.size!==p.bytes)throw Error('Professional index checksum mismatch');
 const index=await verifyProfessionalIndex(await file.arrayBuffer(),p);
 await tx(source,'readwrite',s=>{s.clear();s.put({source,digest:p.sha256,concepts:p.concepts,names:index.size},META);for(const [term,rows]of index)s.put(rows,term)});
 return professionalStatus(source);
}
export async function professionalStatus(source){const p=pin(source),m=await get(source,META);if(m&&m.digest!==p.sha256)throw Error('Stored professional index identity changed');return m||null}
export async function lookupProfessional(term){
 if(typeof term!=='string'||!term.trim()||term.length>512||term.includes('\u0000'))return [];
 const results=[];
 for(const p of PROFESSIONAL_INDEXES){
  if(!await professionalStatus(p.source))continue;
  const rows=await get(p.source,term.normalize('NFC'));if(Array.isArray(rows))results.push(...rows);
 }
 return results;
}
export async function removeProfessionalIndex(source,consent){if(consent!==true)throw Error('Explicit removal required');pin(source);await tx(source,'readwrite',s=>s.clear())}
