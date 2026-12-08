// Explicit feedback-driven review assistance. No proficiency estimation, inferred mastery, or hidden tracking.
import {validateLearning} from './learning-v04d.mjs';
const fields=['locale','source','version','digest','id'];
const key=r=>JSON.stringify(fields.map(k=>r[k]));
const priority={unfamiliar:0,unsure:1,unrecorded:2,known:3};
export function reviewPriority(state,refs){
 const current=validateLearning(state);
 if(!Array.isArray(refs)||refs.length>1000)throw Error('Invalid candidate inventory');
 const saved=new Map(current.items.map(r=>[key(r),r.state]));
 const seen=new Set();
 return refs.map((r,index)=>{
  const ref=validateLearning({schemaVersion:1,items:[{...r,state:'unsure'}]}).items[0],k=key(ref);
  const feedback=saved.get(k)||'unrecorded';
  const duplicate=seen.has(k);seen.add(k);
  return {index,feedback,priority:priority[feedback],duplicate};
 });
}
export function reviewSummary(state,locale){
 const rows=validateLearning(state).items.filter(r=>r.locale===locale);
 const counts={known:0,unfamiliar:0,unsure:0};
 for(const row of rows)counts[row.state]++;
 return {...counts,total:rows.length,scope:'explicit saved sense decisions, including historical editions; not unique words or proficiency'};
}
export function organizeReview(state,refs,mode='source'){
 if(!['source','review'].includes(mode))throw Error('Invalid review presentation mode');
 const records=reviewPriority(state,refs);
 // Stable sort, keep every candidate including known ones and duplicates. Never infer a sense.
 if(mode==='review')records.sort((a,b)=>a.priority-b.priority||a.index-b.index);
 return records;
}
