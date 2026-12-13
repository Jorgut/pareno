// Local research importer for the independently sourced Octanove C1/C2 profile.
export const ADVANCED_KEY='parenoDailyAdvancedGradesV1',ADVANCED_BYTES=46462,ADVANCED_DIGEST='18c33a407f2f89f7b8de9671c6d45fe3ea0bce45e7d2d7dcaab48d73e0f7b380';
const normalize=s=>s.trim().normalize('NFC').toLowerCase();
function parseCSV(text){
 const rows=[];let row=[],field='',quoted=false,closed=false,start=1,line=1;
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else{field+=c;if(c==='\n')line++}continue}
 if(closed&&![',','\r','\n'].includes(c))throw Error('Unexpected data after CSV quote');
 if(c==='"'){if(field||closed)throw Error('Unexpected CSV quote');quoted=true;continue}
 if(c===','){row.push(field);field='';closed=false;continue}
 if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);rows.push({line:start,fields:row});row=[];field='';closed=false;start=++line;continue}
 field+=c;
 }
 if(quoted)throw Error('Unclosed CSV quote');if(row.length||field||closed){row.push(field);rows.push({line:start,fields:row})}
 return rows;
}
export async function convertAdvancedGrades(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length!==ADVANCED_BYTES)throw Error('Select the pinned Octanove C1/C2 CSV.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==ADVANCED_DIGEST)throw Error('Octanove resource digest mismatch.');
 const rows=parseCSV(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),header=rows.shift();
 if(header?.fields.join(',')!=='headword,pos,CEFR,notes'||rows.length!==2136)throw Error('Unexpected Octanove schema.');
 const records=new Map(),counts={C1:0,C2:0},quarantine=[];
 for(const {line,fields} of rows){
  if(fields.length!==4)throw Error('Invalid CSV record');const [t,p,l]=fields,term=normalize(t),pos=normalize(p),level=l.trim();
  if(!term||!['C1','C2'].includes(level))throw Error('Invalid advanced grade record');
  if(!pos){quarantine.push(line);continue}
  counts[level]++;records.set(JSON.stringify([term,pos,level]),{term,pos,level});
 }
 if(quarantine.length!==1||quarantine[0]!==606||counts.C1!==1110||counts.C2!==1025||records.size!==2096)throw Error('Advanced grade audit mismatch');
 const entries=[...records.values()],headwords=new Set(entries.map(e=>e.term));if(headwords.size!==1955)throw Error('Advanced headword count mismatch');
 return {schema:1,source:'Octanove 1.0',sourceSHA256:hash,entries};
}
export async function installAdvancedGrades(storage,bytes,consent){if(consent!==true)throw Error('Explicit installation required.');const p=await convertAdvancedGrades(bytes);await storage.set({[ADVANCED_KEY]:p});return p.entries.length}
export function bindAdvancedGrades(root,storage,serial){
 const el=id=>root.querySelector('#'+id),status=el('advanced-grade-status'),refresh=async()=>{const p=(await storage.get(ADVANCED_KEY))[ADVANCED_KEY];status.textContent=p?.schema===1&&p.sourceSHA256===ADVANCED_DIGEST&&p.entries?.length===2096?'Octanove C1/C2 active · 2,096 distinct headword/POS/level records.':'No advanced grade evidence installed.'};
 const run=fn=>serial(async()=>{for(const id of ['advanced-grade-file','advanced-grade-install','advanced-grade-remove'])el(id).disabled=true;try{await fn();await refresh()}catch(e){status.textContent=e.message}finally{for(const id of ['advanced-grade-file','advanced-grade-install','advanced-grade-remove'])el(id).disabled=false}});
 el('advanced-grade-install').onclick=()=>run(async()=>{const f=el('advanced-grade-file').files?.[0];if(!f||f.size!==ADVANCED_BYTES)throw Error('Select the pinned 46,462-byte CSV.');await installAdvancedGrades(storage,new Uint8Array(await f.arrayBuffer()),true);el('advanced-grade-file').value=''});
 el('advanced-grade-remove').onclick=()=>run(()=>storage.remove(ADVANCED_KEY));refresh().catch(e=>{status.textContent=e.message});
}
