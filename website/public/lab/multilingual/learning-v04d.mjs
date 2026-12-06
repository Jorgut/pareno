import {PACK_LOCALES} from './lexical-v04d.mjs';
const fields=['locale','source','version','digest','id'];
const key=r=>JSON.stringify(fields.map(k=>r[k]));
const clean=r=>{if(!r||!PACK_LOCALES.includes(r.locale)||!fields.every(k=>typeof r[k]==='string'&&r[k].length>0&&r[k].length<=512)||!/^[a-f0-9]{64}$/.test(r.digest))throw Error('Invalid sense reference');return Object.fromEntries(fields.map(k=>[k,r[k]]))};
export const emptyLearning=()=>({schemaVersion:1,items:[]});
export function validateLearning(state){if(state?.schemaVersion!==1||!Array.isArray(state.items)||state.items.length>10000)throw Error('Invalid learning state');const seen=new Set();return {schemaVersion:1,items:state.items.map(r=>{const s=clean(r),k=key(s);if(seen.has(k)||!['known','unfamiliar','unsure'].includes(r.state))throw Error('Invalid learning item');seen.add(k);return {...s,state:r.state}})}}
export function recordLearning(state,sense,decision,consent){if(consent!==true)throw Error('Explicit feedback required');const s=clean(sense),old=validateLearning(state);return validateLearning({schemaVersion:1,items:[...old.items.filter(r=>key(r)!==key(s)),{...s,state:decision}]})}
export function deleteLearning(state,sense,consent){if(consent!==true)throw Error('Explicit deletion required');const s=clean(sense);return {schemaVersion:1,items:validateLearning(state).items.filter(r=>key(r)!==key(s))}}
export function exportLearning(state,consent){if(consent!==true)throw Error('Explicit export required');return JSON.stringify(validateLearning(state))}
export function domainLookup(records,locale,term,domain){return records.filter(r=>r.locale===locale&&r.term===term&&r.domain===domain&&typeof r.source==='string'&&typeof r.version==='string'&&typeof r.license==='string').map(r=>structuredClone(r))}
