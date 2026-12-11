import {FULL_PACKS,FULL_PACK_REVISIONS} from './full-pack-registry-v04e.mjs';
import {validateLearning,previewLearningMerge} from './learning-v04d.mjs';
export const EDITION_MAP_PIN='741a38677a7f6a415309c580175888e46de4f584c5e5b8c3a6380eace1bbc255';
const OLD_SOURCE='e1f633b0a93758cae34ea27c44c4dad310a8af2467b155f99dd6673af697e875';
const NEW_SOURCE='9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe';
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=512;
export const migrationAvailable=()=>FULL_PACK_REVISIONS.some(p=>p.locale==='en'&&p.version==='v04e-oewn-2024');
export async function verifyEditionMap(bytes){
 if(!bytes||bytes.byteLength>8_000_000||await hash(bytes)!==EDITION_MAP_PIN)throw Error('Edition map checksum mismatch');
 const m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(m.source!=='Open English WordNet'||m.sourceEdition!=='2024'||m.targetEdition!=='2025'||m.sourceSHA256!==OLD_SOURCE||m.targetSHA256!==NEW_SOURCE)throw Error('Edition map source identity mismatch');
 const sets=[m.exactUnchanged,m.changedSameID?.map(x=>x.id),m.removedIDs,m.addedIDs],counts=[175556,306,36616,9267];
 const seen=new Set();
 for(let i=0;i<sets.length;i++){
  const rows=sets[i];if(!Array.isArray(rows)||rows.length!==counts[i])throw Error('Edition map coverage mismatch');
  for(const id of rows){if(!validId(id)||seen.has(id))throw Error('Duplicate or invalid edition sense ID');seen.add(id)}
 }
 return {unchanged:new Set(sets[0]),changed:new Set(sets[1]),removed:new Set(sets[2])};
}
export async function previewEditionMigration(current,bytes){
 const old=FULL_PACK_REVISIONS.find(p=>p.locale==='en'&&p.version==='v04e-oewn-2024'),next=FULL_PACKS.find(p=>p.locale==='en');
 if(!old||!next||old.sources?.[0]?.digest!==OLD_SOURCE||next.sources?.[0]?.digest!==NEW_SOURCE)throw Error('Historical and target package pins required');
 const state=validateLearning(current),map=await verifyEditionMap(bytes),incoming=[];
 const counts={eligible:0,changed:0,oldOnly:0,unknown:0,unrelated:0};
 for(const r of state.items){
  if(r.locale!=='en'||r.source!=='oewn'||r.version!==OLD_SOURCE||r.digest!==old.manifestSHA256){counts.unrelated++;continue}
  if(map.unchanged.has(r.id)){counts.eligible++;incoming.push({...r,version:NEW_SOURCE,digest:next.manifestSHA256})}
  else if(map.changed.has(r.id))counts.changed++;
  else if(map.removed.has(r.id))counts.oldOnly++;
  else counts.unknown++;
 }
 const result=previewLearningMerge(state,{schemaVersion:1,items:incoming});
 return {...counts,added:result.added,unchanged:result.unchanged,conflicts:result.conflicts,merged:result.merged,sourceEdition:'2024',targetEdition:'2025'};
}
export async function applyEditionMigration(current,bytes,consent){
 if(consent!==true)throw Error('Explicit migration consent required');
 return previewEditionMigration(current,bytes);
}
