// Pinned source-native grade evidence, Korean Basic Dictionary 2019 snapshot.
export const KRDICT_PIN=Object.freeze({bytes:1052283,digest:'af4c9ac96fddd4e4c4ff55bcca0169e518522827429b2c385b807781c1252137',entries:11026,headwords:10022,consistent:9739,conflicts:283});
const SCHEME='KRDict-vocabulary-band',DB='pareno-krdict-bands-v011',LEVELS=['beginner','intermediate','advanced'],labels={'초급':'beginner','중급':'intermediate','고급':'advanced'};
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
export function makeKrdictIndex(p){
 if(p?.schema!==1||p.source!=='krdict'||p.scheme!==SCHEME||p.sourceLocale!=='ko'||p.version!=='2019-08-02'||p.sourceCommit!=='e7249562dca526461a347eb2cc5a2e67a17c4488'||p.topikConversion!==false||p.distributionApproved!==false||p.entries?.length!==KRDICT_PIN.entries)throw Error('Invalid source-native grade inventory');
 const index=new Map(),ids=new Set();
 for(const r of p.entries){
  if(typeof r.term!=='string'||!r.term.trim()||typeof r.entryId!=='string'||!r.entryId||ids.has(r.entryId)||typeof r.pos!=='string'||!r.pos||!Object.hasOwn(labels,r.sourceLabel)||labels[r.sourceLabel]!==r.band)throw Error('Invalid grade evidence');
  ids.add(r.entryId);const rows=index.get(r.term)||[];rows.push({entryId:r.entryId,pos:r.pos,band:r.band});index.set(r.term,rows);
 }
 const conflicts=[...index.values()].filter(rs=>new Set(rs.map(r=>r.band)).size>1).length;
 if(index.size!==KRDICT_PIN.headwords||conflicts!==KRDICT_PIN.conflicts)throw Error('Grade inventory count mismatch');
 return index;
}
async function tx(mode,run){
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('evidence');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 try{return await new Promise((resolve,reject)=>{const t=db.transaction('evidence',mode),s=t.objectStore('evidence');let result,err;t.oncomplete=()=>resolve(result);t.onabort=t.onerror=()=>reject(err||t.error||Error('Grade storage failed'));try{run(s,value=>{result=value})}catch(e){err=e;t.abort()}})}finally{db.close()}
}
export async function installKrdict(file,consent){
 if(consent!==true||!(file instanceof Blob)||file.size!==KRDICT_PIN.bytes)throw Error('Select the exact audited Korean grade JSON.');
 const raw=new Uint8Array(await file.arrayBuffer());if(await hash(raw)!==KRDICT_PIN.digest)throw Error('Grade checksum mismatch');
 const index=makeKrdictIndex(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)));
 await tx('readwrite',s=>{s.clear();for(const [term,rows] of index)s.put(rows,'term:'+term);s.put(KRDICT_PIN.digest,'digest')});
}
export async function removeKrdict(consent){if(consent!==true)throw Error('Explicit removal required');await tx('readwrite',s=>s.clear())}
export async function krdictStatus(){return tx('readonly',(s,done)=>{const r=s.get('digest');r.onsuccess=()=>done(r.result===KRDICT_PIN.digest)})}
export async function lookupKrdictBands(terms){
 if(!Array.isArray(terms)||terms.length>128||terms.some(t=>typeof t!=='string'||!t||t.length>256))throw Error('Invalid grade query');
 return tx('readonly',(s,done)=>{const r=s.get('digest');r.onsuccess=()=>{
  if(r.result!==KRDICT_PIN.digest){done(null);return}
  const result=new Map();let left=terms.length;if(!left){done(result);return}
  for(const term of terms){const q=s.get('term:'+term);q.onsuccess=()=>{
   const rows=q.result||[],bands=LEVELS.filter(b=>rows.some(r=>r.band===b));
   result.set(term,{scheme:SCHEME,band:bands.length===1?bands[0]:null,status:bands.length===1?'consistent':bands.length?'conflict':'unknown',bands,source:'National Institute of Korean Language, 2019-08-02',scope:'headword/POS only',topikLevel:null});
   if(!--left)done(result)
  }}
 }})
}
export function formatKrdictBand(e){if(!e)return '';return ' [KRDict: '+(e.band|| (e.status==='conflict'?'conflicting bands: '+e.bands.join(' / '):'ungraded'))+'; not TOPIK]'}
export function bindKrdictPanel(doc,serial,onChange){
 const el=id=>doc.getElementById(id),file=el('krdict-band-file'),status=el('krdict-band-status'),install=el('krdict-band-install'),remove=el('krdict-band-remove');
 const refresh=async()=>{status.textContent=await krdictStatus()?'10,022 headwords installed · 283 conflicting headwords remain unknown.':'KRDict native lexical bands not installed.'};
 const run=fn=>serial(async()=>{file.disabled=install.disabled=remove.disabled=true;try{await fn();await refresh();onChange?.()}catch(e){status.textContent=e.message}finally{file.disabled=install.disabled=remove.disabled=false}});
 install.onclick=()=>run(async()=>{await installKrdict(file.files?.[0],true);file.value=''});remove.onclick=()=>run(()=>removeKrdict(true));refresh().catch(e=>{status.textContent=e.message});
}
