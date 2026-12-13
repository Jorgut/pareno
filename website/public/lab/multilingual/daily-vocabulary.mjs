// Daily entry feedback is not sense feedback. Reuse existing per-entry storage keys.
export const PREFIX='parenoDailyFeedbackV1:',REVIEW_PREFIX='parenoDailyReviewV1:';
export const STATES=Object.freeze(['known','unfamiliar','unsure']);
const termPattern=/^[a-z][a-z0-9 \u00e0-\u024f\u0300-\u036f'’.-]{0,127}$/u;
const sourcePattern=/^(?:editorial-[a-z0-9][a-z0-9.-]{0,95}|ecdict-5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed)$/;
export function parseKey(key){
 if(typeof key!=='string'||!key.startsWith(PREFIX))return null;
 const raw=key.slice(PREFIX.length),i=raw.indexOf(':');if(i<1)return null;
 const source=raw.slice(0,i),term=raw.slice(i+1);
 return sourcePattern.test(source)&&termPattern.test(term)&&term.trim()===term?{key,source,term}:null;
}
export function collectVocabulary(storage){
 const items=[];for(const [key,state] of Object.entries(storage||{})){const ref=parseKey(key);if(ref&&STATES.includes(state))items.push({...ref,state})}
 return items.sort((a,b)=>a.term.localeCompare(b.term)||a.source.localeCompare(b.source));
}
export function vocabularyView(items,{filter='all',query=''}={}){
 if(!['all','review',...STATES].includes(filter))throw Error('Invalid vocabulary filter');
 const q=query.trim().toLowerCase();return items.filter(r=>(filter==='all'||(filter==='review'?r.state!=='known':r.state===filter))&&(!q||r.term.includes(q)||r.source.includes(q)));
}
export function reviewQueue(items){return vocabularyView(items,{filter:'review'}).sort((a,b)=>Number(b.state==='unfamiliar')-Number(a.state==='unfamiliar')||a.term.localeCompare(b.term)||a.source.localeCompare(b.source))}
export function summary(items){return {total:items.length,known:items.filter(r=>r.state==='known').length,unfamiliar:items.filter(r=>r.state==='unfamiliar').length,unsure:items.filter(r=>r.state==='unsure').length}}
export async function changeVocabulary(storage,key,decision,consent){
 if(consent!==true||!parseKey(key)||![...STATES,'remove'].includes(decision))throw Error('Explicit valid feedback required');
 // Only update existing valid records; do not fabricate a learned item from a backup or UI.
 const current=(await storage.get(key))[key];if(!STATES.includes(current))throw Error('Feedback changed or removed. Refresh first.');
 const reviewKey=REVIEW_PREFIX+key.slice(PREFIX.length);
 if(decision==='remove')await storage.remove([key,reviewKey]);else await storage.set({[key]:decision,[reviewKey]:null});
}
export function exportVocabulary(items,consent){
 if(consent!==true)throw Error('Explicit export required');return JSON.stringify({schema:1,scope:'daily-entry-feedback',items:items.map(r=>({key:r.key,state:r.state}))});
}
export function parseVocabularyBackup(raw){
 if(typeof raw!=='string'||raw.length>4_000_000)throw Error('Vocabulary backup too large');
 const x=JSON.parse(raw);if(!x||x.schema!==1||x.scope!=='daily-entry-feedback'||Object.keys(x).some(k=>!['schema','scope','items'].includes(k))||!Array.isArray(x.items)||x.items.length>10000)throw Error('Invalid daily vocabulary backup');
 const seen=new Set(),items=[];
 for(const r of x.items){if(!r||Object.keys(r).length!==2||!parseKey(r.key)||!STATES.includes(r.state)||seen.has(r.key))throw Error('Invalid or duplicate vocabulary entry');seen.add(r.key);items.push({key:r.key,state:r.state})}
 return items;
}
export function previewVocabularyMerge(current,incoming){
 const index=new Map(current.map(r=>[r.key,r.state])),additions=[];let conflicts=0,unchanged=0;
 for(const r of incoming){if(index.has(r.key)){if(index.get(r.key)===r.state)unchanged++;else conflicts++}else additions.push(r)}
 return {additions,conflicts,unchanged};
}
