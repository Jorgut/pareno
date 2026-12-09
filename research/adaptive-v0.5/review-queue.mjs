import {senseKey} from './learning-evidence.mjs';
// Scheduler-independent queue. No inference from familiarity or difficulty.
export function dueQueue(cards, now, limit=20) {
 if (!Array.isArray(cards) || cards.length>10000 || !Number.isSafeInteger(now) || now<0 || !Number.isInteger(limit) || limit<0 || limit>100) throw new TypeError('Invalid queue input');
 const keys=new Set();
 const due=[];
 for (const card of cards) {
  if (!card || typeof card !== 'object' || typeof card.enrolled !== 'boolean') throw new TypeError('Invalid card');
  const key=senseKey(card.sense);
  if(keys.has(key)) throw new Error('Duplicate sense card');
  keys.add(key);
  if(!Number.isSafeInteger(card.dueAt)||card.dueAt<0||card.dueAt>8640000000000000) throw new TypeError('Invalid due time');
  if(card.enrolled && card.dueAt<=now) due.push({key,dueAt:card.dueAt,sense:{...card.sense}});
 }
 return due.sort((a,b)=>a.dueAt-b.dueAt||(a.key<b.key?-1:a.key>b.key?1:0)).slice(0,limit).map(({sense,dueAt})=>({sense,dueAt}));
}
