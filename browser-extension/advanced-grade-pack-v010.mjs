// Optional local C1/C2 research resource. No automatic download, redistribution, or proficiency claim.
import {csvRows} from './daily-csv-import.mjs';
export const ADVANCED_KEY='parenoAdvancedGradeV010';
export const ADVANCED_SHA256='18c33a407f2f89f7b8de9671c6d45fe3ea0bce45e7d2d7dcaab48d73e0f7b380';
export const ADVANCED_BYTES=46462;
const allowed=new Set(['noun','verb','adjective','adverb','preposition','conjunction']);
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
export async function parseAdvancedGrades(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length!==ADVANCED_BYTES||await hash(bytes)!==ADVANCED_SHA256)throw Error('Select the exact audited Octanove 1.0 CSV.');
 const rows=csvRows(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(JSON.stringify(rows.next().value)!==JSON.stringify(['headword','pos','CEFR','notes']))throw Error('Unexpected grade schema');
 const map=new Map();let total=0;const isolated=[];
 for(const row of rows){
  if(row.length!==4)throw Error('Invalid CSV record');
  const term=row[0].normalize('NFC').trim().toLowerCase(),pos=row[1].trim(),level=row[2].trim();total++;
  if(!term||term.length>256||!['C1','C2'].includes(level))throw Error('Invalid advanced grade');
  if(!allowed.has(pos)){isolated.push([term,pos,level]);continue}
  const group=map.get(term)||new Map();group.set(JSON.stringify([pos,level]),{pos,level,source:'octanove'});map.set(term,group);
 }
 if(total!==2136||JSON.stringify(isolated.sort())!==JSON.stringify([['batter','','C1'],['remonstrate','vern','C2']])||map.size!==1954||[...map.values()].reduce((n,g)=>n+g.size,0)!==2095)throw Error('Audited inventory mismatch');
 return {schema:1,digest:ADVANCED_SHA256,source:'octanove',version:'1.0',entries:[...map].map(([term,g])=>({term,grades:[...g.values()]}))};
}
export async function installAdvancedGrades(storage,bytes,consent){
 if(consent!==true)throw Error('Explicit local import required.');
 const pack=await parseAdvancedGrades(bytes);await storage.set({[ADVANCED_KEY]:pack});return pack.entries.length;
}
export async function bindAdvancedGrades(doc,storage,serial){
 const el=id=>doc.getElementById(id),file=el('advanced-grade-file'),add=el('advanced-grade-install'),remove=el('advanced-grade-remove'),status=el('advanced-grade-status');
 const refresh=async()=>{const p=(await storage.get(ADVANCED_KEY))[ADVANCED_KEY];status.textContent=p?.digest===ADVANCED_SHA256&&p.entries?.length===1954?'1,954 headwords · C1/C2 research evidence installed locally.':'No advanced grade resource installed.'};
 const action=fn=>serial(async()=>{for(const c of [file,add,remove])c.disabled=true;try{await fn();await refresh()}catch(e){status.textContent=e.message||'Grade resource unavailable.'}finally{for(const c of [file,add,remove])c.disabled=false}});
 add.onclick=()=>action(async()=>{const f=file.files?.[0];if(!f||f.size!==ADVANCED_BYTES)throw Error('Choose the pinned Octanove CSV.');await installAdvancedGrades(storage,new Uint8Array(await f.arrayBuffer()),true);file.value=''});
 remove.onclick=()=>action(()=>storage.remove(ADVANCED_KEY));
 await refresh();
}
