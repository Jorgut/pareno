// Daily headword feedback is intentionally separate from exact-sense learning-v04d.
export const DAILY_PREFIX='parenoDailyFeedbackV1:';
const editions=new Set(['kaikki-b9798cefa2414888402b00a9fabf5b17fde4bc2e3eef99d4a449dd560d9bbe9a','kaikki-c83626de784bcaf6740a6bc81eecd410afb3385be49facc1f037e22c5459605a','editorial-0.5.1-editorial-1','editorial-0.5.2-domain-draft-1','editorial-0.9.0-general-draft-1','freedict-b5d9c8a042d766e02c027c3db2c5bfc29498b792f5c50ace27b2decab7a12771','ecdict-5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed']);
const decisions=new Set(['known','unfamiliar','unsure','familiar']);
export const DAILY_WORD_STATES=Object.freeze(['unfamiliar','unsure','familiar','known']);
export const DAILY_WORD_LABELS=Object.freeze({unfamiliar:'不认识',unsure:'比较模糊',familiar:'感觉熟悉',known:'认识'});
const maxItems=20000,maxBytes=12_000_000;
const fields=['edition','term','state'];
function validRow(row){
 if(!row||Object.keys(row).length!==3||!fields.every(k=>Object.hasOwn(row,k))||!editions.has(row.edition)||!decisions.has(row.state)||typeof row.term!=='string'||!row.term.length||row.term.length>128||!/^[\p{Script=Latin}][\p{Script=Latin}\p{M}0-9' -]*$/u.test(row.term)||row.term.trim()!==row.term)throw Error('Invalid daily feedback record.');
 if(row.edition.startsWith('ecdict-')&&!/^[a-z][a-z'-]{1,39}$/.test(row.term))throw Error('Invalid ECDICT headword.');
 return {edition:row.edition,term:row.term,state:row.state};
}
const identity=r=>DAILY_PREFIX+r.edition+':'+r.term;
export function validateDailyBackup(value){
 if(!value||Object.keys(value).length!==3||value.schemaVersion!==1||value.kind!=='pareno-daily-headword-feedback'||!Array.isArray(value.items)||value.items.length>maxItems)throw Error('Invalid daily feedback backup.');
 const seen=new Set(),items=value.items.map(r=>{const row=validRow(r),k=identity(row);if(seen.has(k))throw Error('Duplicate daily feedback record.');seen.add(k);return row});
 return {schemaVersion:1,kind:'pareno-daily-headword-feedback',items:items.sort((a,b)=>identity(a)<identity(b)?-1:identity(a)>identity(b)?1:0)};
}
export function dailySnapshot(storageValues){
 const items=[];
 for(const [key,state] of Object.entries(storageValues)){
  if(!key.startsWith(DAILY_PREFIX))continue;
  const rest=key.slice(DAILY_PREFIX.length),at=rest.indexOf(':');
  if(at<0||!editions.has(rest.slice(0,at))||!decisions.has(state))continue;
  try{items.push(validRow({edition:rest.slice(0,at),term:rest.slice(at+1),state}))}catch{}
 }
 return validateDailyBackup({schemaVersion:1,kind:'pareno-daily-headword-feedback',items});
}
export function dailyWordGroups(storageValues){
 const byTerm=new Map();
 for(const row of dailySnapshot(storageValues).items)byTerm.set(row.term,{term:row.term,state:row.state});
 const groups=Object.fromEntries(DAILY_WORD_STATES.map(state=>[state,[]]));
 for(const row of byTerm.values())groups[row.state].push(row.term);
 return DAILY_WORD_STATES.map(state=>({state,label:DAILY_WORD_LABELS[state],words:groups[state].sort((a,b)=>a.localeCompare(b))}));
}
export function parseDailyBackup(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>maxBytes)throw Error('Daily feedback backup exceeds 12 MB.');
 return validateDailyBackup(JSON.parse(raw));
}
export function exportDailyBackup(snapshot,consent){
 if(consent!==true)throw Error('Explicit export required.');
 return JSON.stringify(validateDailyBackup(snapshot));
}
export function previewDailyMerge(current,incoming){
 const old=validateDailyBackup(current),next=validateDailyBackup(incoming),index=new Map(old.items.map(r=>[identity(r),r]));
 const writes={};let added=0,unchanged=0,conflicts=0;
 for(const r of next.items){const k=identity(r),found=index.get(k);if(!found){index.set(k,r);writes[k]=r.state;added++}else if(found.state===r.state)unchanged++;else conflicts++}
 validateDailyBackup({...old,items:[...index.values()]});
 return {added,unchanged,conflicts,writes};
}
export async function applyDailyMerge(storage,incoming,expected,consent){
 if(consent!==true)throw Error('Explicit import required.');
 const current=dailySnapshot(await storage.get(null));
 if(exportDailyBackup(current,true)!==expected)throw Error('Daily feedback changed. Preview again.');
 const result=previewDailyMerge(current,incoming);
 // Chrome storage has no compare-and-swap transaction. Recheck before additive write.
 if(exportDailyBackup(dailySnapshot(await storage.get(null)),true)!==expected)throw Error('Daily feedback changed. Preview again.');
 if(result.added)await storage.set(result.writes);
 return {added:result.added,unchanged:result.unchanged,conflicts:result.conflicts};
}
export function bindDailyFeedbackBackup(doc,storage,serial){
 const el=id=>doc.getElementById(id),file=el('daily-feedback-file'),apply=el('daily-feedback-apply'),status=el('daily-feedback-status');let pending=null;
 const snapshot=async()=>dailySnapshot(await storage.get(null));
 const reset=()=>{pending=null;apply.disabled=true};
 const run=fn=>serial(async()=>{try{await fn()}catch(e){reset();status.textContent=e.message||'Daily feedback backup unavailable.'}});
 el('daily-feedback-export').onclick=()=>run(async()=>{
  const raw=exportDailyBackup(await snapshot(),true),url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  const link=doc.createElement('a');link.href=url;link.download='pareno-daily-headword-feedback-v1.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Daily feedback export requested.';
 });
 file.onchange=()=>{reset();status.textContent='Preview before merging.'};
 el('daily-feedback-preview').onclick=()=>run(async()=>{
  reset();const f=file.files?.[0];if(!f||f.size>maxBytes)throw Error('Select a daily feedback JSON under 12 MB.');
  const incoming=parseDailyBackup(await f.text()),current=await snapshot(),p=previewDailyMerge(current,incoming);
  pending={incoming,base:exportDailyBackup(current,true)};apply.disabled=false;status.textContent=p.added+' new, '+p.unchanged+' unchanged, '+p.conflicts+' conflicts (existing kept).';
 });
 apply.onclick=()=>run(async()=>{
  if(!pending)throw Error('Preview before merging.');
  const p=await applyDailyMerge(storage,pending.incoming,pending.base,true);
  reset();file.value='';status.textContent=p.added+' records added; '+p.conflicts+' conflicts kept unchanged.';
 });
}
