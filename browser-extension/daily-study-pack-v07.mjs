// Local import of previously observed V0.4e study-list editions; no bundled third-party data.
export const STUDY_KEY='parenoDailyStudyV1';
export const STUDY_PACKS=Object.freeze([{"count":5000,"graded":3575,"bytes":396571,"digest":"03047c8ce4d81f82764a08e4a75861a9e2e84ec4b4293459a8335e1a0e574dd1"},{"count":20000,"graded":6078,"bytes":1314127,"digest":"ea33f96e433d6d1b11f6d166652ad05059a75f24c727c9b0183192c0a6092bfa"},{"count":50000,"graded":6336,"bytes":3053262,"digest":"01891d85468287bcdd0ba3555adda299c7962e95a1ddb059f82a7b64206ada1c"}].map(Object.freeze));
const levels=new Set(['A1','A2','B1','B2']);
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
export async function parseStudyPack(bytes){
 if(!(bytes instanceof Uint8Array))throw Error('Select a study-list JSON file.');
 const edition=STUDY_PACKS.find(p=>p.bytes===bytes.length);
 if(!edition||await sha(bytes)!==edition.digest)throw Error('Study-list edition or checksum mismatch.');
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(p.schemaVersion!==1||p.locale!=='en'||p.grading?.source!=='CEFR-J'||p.grading?.version!=='1.6'||p.grading?.digest!=='c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a'||p.frequency?.source!=='wordfreq'||p.frequency?.version!=='3.1.1'||p.frequency?.digest!=='a51385e10d1f1c663f97eb9094581e9a05ab2cebfda513a7d0c41e0377e793be'||!Array.isArray(p.items)||p.items.length!==edition.count)throw Error('Study-list metadata mismatch.');
 const seen=new Set(),entries=[];
 for(const [i,row] of p.items.entries()){
  if(typeof row.term!=='string'||!row.term||row.term.length>256||seen.has(row.term)||row.rank!==i+1||!Array.isArray(row.grades))throw Error('Invalid study-list row.');
  seen.add(row.term);
  if(row.grades.some(g=>!levels.has(g.level)||typeof g.pos!=='string'||g.pos.length>128||!g.pos))throw Error('Invalid source grade record.');
  if(row.grades.length)entries.push({term:row.term,grades:row.grades.map(({pos,level})=>({pos,level}))});
 }
 if(entries.length!==edition.graded)throw Error('Study-list graded count mismatch.');
 return {schema:1,digest:edition.digest,count:edition.count,entries};
}
export async function installStudyPack(storage,bytes,consent){if(consent!==true)throw Error('Explicit local import required.');const p=await parseStudyPack(bytes);await storage.set({[STUDY_KEY]:p});return p.entries.length}
export async function removeStudyPack(storage,consent){if(consent!==true)throw Error('Explicit local removal required.');await storage.remove(STUDY_KEY)}
export async function bindStudyPack(doc,storage,serial){
 const el=id=>doc.getElementById(id),status=el('study-status'),file=el('study-file'),add=el('study-install'),remove=el('study-remove');
 async function refresh(){const p=(await storage.get(STUDY_KEY))[STUDY_KEY],edition=STUDY_PACKS.find(e=>e.digest===p?.digest&&e.count===p.count&&e.graded===p.entries?.length);status.textContent=edition?edition.graded.toLocaleString()+' headword/POS evidence records by form · '+edition.count.toLocaleString()+' source forms.':'No optional study list installed.'}
 const action=fn=>serial(async()=>{for(const c of [file,add,remove])c.disabled=true;try{await fn();await refresh()}catch(e){status.textContent=e.message||'Study list unavailable.'}finally{for(const c of [file,add,remove])c.disabled=false}});
 add.onclick=()=>action(async()=>{const f=file.files?.[0];if(!f||!STUDY_PACKS.some(e=>e.bytes===f.size))throw Error('Select an audited en-study-5000, 20000 or 50000 JSON.');await installStudyPack(storage,new Uint8Array(await f.arrayBuffer()),true);file.value=''});
 remove.onclick=()=>action(()=>removeStudyPack(storage,true));
 await refresh();
}
