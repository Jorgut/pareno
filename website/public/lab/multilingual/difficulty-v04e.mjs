// Current explicit experienced-difficulty rating, separate from familiarity and CEFR.
// No passage, context, clock, hidden history, or automatic proficiency measurement.
import {validateLearning} from './learning-v04d.mjs';
export const RATINGS=Object.freeze(['easy','effortful','hard']);
export const DIFFICULTY_EVENT='pareno:difficulty-changed';
const fields=['locale','source','version','digest','id'];
export function senseKey(ref){
 const s=validateLearning({schemaVersion:1,items:[{...ref,state:'unsure'}]}).items[0];
 return JSON.stringify(fields.map(k=>s[k]));
}
export function validateRatings(rows){
 if(!Array.isArray(rows)||rows.length>10000)throw Error('Invalid difficulty inventory');
 const result=new Map();
 for(const row of rows){const k=senseKey(row);if(result.has(k)||!RATINGS.includes(row.rating))throw Error('Invalid difficulty rating');result.set(k,row.rating)}
 return result;
}
export function difficultyEvidence(refs,ratings){
 const list=refs.map(r=>ratings.get(senseKey(r))||'unrated');
 const counts={easy:0,effortful:0,hard:0,unrated:0};
 for(const x of list){if(!Object.hasOwn(counts,x))throw Error('Invalid difficulty evidence');counts[x]++}
 return {counts,priority:counts.hard?'hard':counts.effortful?'effortful':null,scope:'explicit experienced difficulty of candidate senses; not a language level'};
}
function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-difficulty-v04e',1);r.onupgradeneeded=()=>r.result.createObjectStore('ratings');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Difficulty storage blocked'))})}
async function tx(mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction('ratings',mode),s=t.objectStore('ratings');let value;t.oncomplete=()=>resolve(value);t.onabort=t.onerror=()=>reject(t.error||Error('Difficulty transaction failed'));try{fn(s,v=>{value=v})}catch(e){t.abort();reject(e)}})}finally{db.close()}}
export async function loadDifficulty(){return validateRatings(await tx('readonly',(s,done)=>{const r=s.getAll(undefined,10001);r.onsuccess=()=>done(r.result)}))}
export async function setDifficulty(ref,rating,consent){
 if(consent!==true||!(rating===null||RATINGS.includes(rating)))throw Error('Explicit difficulty decision required');
 const key=senseKey(ref),row=Object.fromEntries(fields.map(k=>[k,ref[k]]));
 await tx('readwrite',s=>{
  if(rating===null){s.delete(key);return}
  const r=s.count(),old=s.get(key);
  old.onsuccess=()=>{if(r.result>=10000&&!old.result){s.transaction.abort();return}s.put({...row,rating},key)};
 });
 // Notify same-document consumers only; other pages reload when explicitly analyzing.
 globalThis.dispatchEvent?.(new Event(DIFFICULTY_EVENT));
}
export async function clearDifficulty(consent){if(consent!==true)throw Error('Explicit deletion required');await tx('readwrite',s=>s.clear());globalThis.dispatchEvent?.(new Event(DIFFICULTY_EVENT))}
