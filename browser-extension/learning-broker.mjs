import {deleteReviewedData} from './personal-data-v067.mjs';
// Single extension-owned write queue. No external messages, page access, or network.
import {parseKey,STATES,collectVocabulary,exportVocabulary,parseVocabularyBackup,previewVocabularyMerge} from './daily-vocabulary.mjs';
import {reviewStorageKey,validReview,nextReview} from './daily-vocabulary-review.mjs';
import {parseProfile,applyProfile} from './learning-profile-v053.mjs';
import {emptyLearning,validateLearning,recordLearning,deleteLearning,exportLearning,parseLearningBackup,mergeLearning} from './shared/learning-v04d.mjs';
const kind='pareno-learning-write-v1',senseKey='parenoLearningV1';
const same=(a,b)=>['locale','source','version','digest','id'].every(k=>a[k]===b[k]);
const reviewFields=['schema','state','stage','reviews','reviewedAt','dueAt'];
const reviewSnapshot=(r,state)=>validReview(r,state)?JSON.stringify(reviewFields.map(k=>r[k])):null;
const decision=d=>[...STATES,'remove'].includes(d);
const bounded=(v,max)=>typeof v==='string'&&v.length<=max;
export function createLearningBroker(storage,{clock=()=>Date.now()}={}){
 let tail=Promise.resolve();
 async function execute(op,p){
  if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Invalid learning request');
  if(op==='personal-delete'){await deleteReviewedData(storage,p.scopes,p.token,p.consent);return;}
  if(op==='daily-edit'||op==='daily-review'){
   if(!parseKey(p.key)||!decision(p.decision)||!(p.expected===null||STATES.includes(p.expected)))throw Error('Invalid entry feedback');
   const rk=reviewStorageKey(p.key),data=await storage.get([p.key,rk]),current=STATES.includes(data[p.key])?data[p.key]:null;
   if(current!==p.expected)throw Error('Feedback changed. Refresh before editing.');
   if(op==='daily-review'){
    if(!STATES.includes(current)||!STATES.includes(p.decision)||reviewSnapshot(data[rk],current)!==reviewSnapshot(p.review,current))throw Error('Review changed. Refresh before answering.');
    const r=nextReview(data[rk],current,p.decision,clock(),true);await storage.set({[p.key]:p.decision,[rk]:r});return;
   }
   if(p.decision==='remove')await storage.remove([p.key,rk]);else await storage.set({[p.key]:p.decision,[rk]:null});return;
  }
  if(op==='sense-edit'||op==='sense-merge'){
   const data=await storage.get(senseKey),current=data[senseKey]?validateLearning(data[senseKey]):emptyLearning();
   let next;
   if(op==='sense-edit'){
    if(!p.ref||!decision(p.decision)||!(p.expected===null||STATES.includes(p.expected)))throw Error('Invalid sense feedback');
    const old=current.items.find(r=>same(r,p.ref));if((old?.state??null)!==p.expected)throw Error('Sense feedback changed. Look up again.');
    next=p.decision==='remove'?deleteLearning(current,p.ref,true):recordLearning(current,p.ref,p.decision,true);
   }else{
    if(!bounded(p.base,12_000_000)||exportLearning(current,true)!==p.base)throw Error('Feedback changed. Preview again.');
    next=mergeLearning(current,parseLearningBackup(p.raw),true).merged;
   }
   await storage.set({[senseKey]:next});return;
  }
  if(op==='daily-merge'){
   const current=collectVocabulary(await storage.get(null));
   if(!bounded(p.base,4_000_000)||exportVocabulary(current,true)!==p.base)throw Error('Feedback changed. Preview again.');
   const m=previewVocabularyMerge(current,parseVocabularyBackup(p.raw));if(current.length+m.additions.length>10000)throw Error('Vocabulary limit exceeded');
   if(m.additions.length)await storage.set(Object.fromEntries(m.additions.flatMap(r=>[[r.key,r.state],[reviewStorageKey(r.key),null]])));return;
  }
  if(op==='profile-merge'){
   if(!bounded(p.base,16_000_000)||!p.scopes||typeof p.scopes.daily!=='boolean'||typeof p.scopes.senses!=='boolean'||(!p.scopes.daily&&!p.scopes.senses))throw Error('Invalid profile scope');
   const m=applyProfile(await storage.get(null),parseProfile(p.raw),p.scopes,p.base,true);if(Object.keys(m.writes).length)await storage.set(m.writes);return;
  }
  throw Error('Unsupported learning request');
 }
 return (op,p)=>{const task=tail.then(()=>execute(op,p));tail=task.catch(()=>{});return task};
}
export function bindLearningBroker(api){
 const enqueue=createLearningBroker(api.storage.local),origin=api.runtime.getURL('');
 api.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(msg?.kind!==kind)return false;
  // Content scripts may only submit explicit single-entry feedback; import/review/sense operations belong to extension pages.
  if(sender.id!==api.runtime.id||(!(sender.url||'').startsWith(origin)&&msg.op!=='daily-edit')){reply({ok:false,error:'Unauthorized learning request'});return false}
  enqueue(msg.op,msg.payload).then(()=>reply({ok:true}),e=>reply({ok:false,error:e.message||'Learning write failed'}));return true;
 });
}
