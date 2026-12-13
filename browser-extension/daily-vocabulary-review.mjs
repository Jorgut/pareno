// Conservative manual-review schedule, not a validated memory model.
// Existing decisions remain authoritative. No passive tracking or inferred legacy dates.
import {PREFIX,REVIEW_PREFIX,STATES,parseKey} from './daily-vocabulary.mjs';
export {REVIEW_PREFIX};
export const DAY=86400000;
const ladder=[1,3,7,14,30,60];
const timestamp=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000;
export function reviewStorageKey(key){if(!parseKey(key))throw Error('Invalid vocabulary reference');return REVIEW_PREFIX+key.slice(PREFIX.length)}
export function validReview(r,state){return !!r&&r.schema===1&&STATES.includes(state)&&r.state===state&&timestamp(r.reviewedAt)&&timestamp(r.dueAt)&&r.dueAt>r.reviewedAt&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<=ladder.length&&(state==='known'?r.stage>=1:r.stage===0)&&Number.isSafeInteger(r.reviews)&&r.reviews>=1&&r.reviews<=1000000&&r.reviews>=Math.max(1,r.stage)&&r.dueAt-r.reviewedAt===interval(r.state,r.stage)}
function interval(state,stage){return state==='unfamiliar'?600000:state==='unsure'?DAY:ladder[Math.max(0,stage-1)]*DAY}
export function nextReview(prior,current,decision,now,consent){
 if(consent!==true||!STATES.includes(current)||!STATES.includes(decision)||!timestamp(now))throw Error('Explicit review and valid time required');
 const old=validReview(prior,current)?prior:null;
 if(old&&now<old.reviewedAt)throw Error('Local clock moved backwards. Check device time.');
 // Early successful reviews do not advance the ladder.
 const stage=decision==='known'?(old&&old.state==='known'?(now>=old.dueAt?Math.min(ladder.length,old.stage+1):old.stage):1):0;
 if(old&&old.state==='known'&&decision==='known'&&now<old.dueAt)return {...old,reviews:Math.min(1000000,old.reviews+1)};
 const dueAt=now+interval(decision,stage);if(!timestamp(dueAt))throw Error('Review time out of range');
 return {schema:1,state:decision,stage,reviews:Math.min(1000000,(old?.reviews||0)+1),reviewedAt:now,dueAt};
}
export function collectReview(items,storage,now){
 if(!timestamp(now))throw Error('Invalid review time');
 return items.map(r=>{const candidate=storage[reviewStorageKey(r.key)],schedule=validReview(candidate,r.state)?candidate:null;return {...r,schedule,due:schedule?schedule.dueAt<=now:r.state!=='known'}});
}
export function dueQueue(rows){return rows.filter(r=>r.due).sort((a,b)=>(a.schedule?.dueAt??0)-(b.schedule?.dueAt??0)||Number(b.state==='unfamiliar')-Number(a.state==='unfamiliar')||a.term.localeCompare(b.term)||a.source.localeCompare(b.source))}
export function reviewSummary(rows){return {due:rows.filter(r=>r.due).length,scheduled:rows.filter(r=>r.schedule).length,reviewed:rows.filter(r=>r.schedule).length,reviews:rows.reduce((n,r)=>n+(r.schedule?.reviews||0),0),nextDue:rows.filter(r=>r.schedule&&!r.due).reduce((n,r)=>n===null?r.schedule.dueAt:Math.min(n,r.schedule.dueAt),null)}}
export async function recordReview(storage,key,expected,decision,now,consent){
 if(consent!==true)throw Error('Explicit review required');
 const rk=reviewStorageKey(key),current=await storage.get([key,rk]);if(current[key]!==expected||!STATES.includes(expected))throw Error('Feedback changed. Refresh before reviewing.');
 const r=nextReview(current[rk],expected,decision,now,true);
 await storage.set({[key]:decision,[rk]:r});return r;
}
export async function clearReview(storage,key,consent){if(consent!==true)throw Error('Explicit reset required');await storage.remove(reviewStorageKey(key))}
