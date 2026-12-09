import {senseKey,reviewEvent,appendReview} from './learning-evidence.mjs';
// Separate origin-local database. No implicit enrollment or network access.
const STORE='state', KEY='review-v1', LIMIT=10000;
const blank=()=>({schema:1,revision:0,cards:[],history:[]});
const validTime=t=>Number.isSafeInteger(t)&&t>=0&&t<=8640000000000000;
function checked(state){
 if(!state||Object.keys(state).length!==4||state.schema!==1||!Number.isSafeInteger(state.revision)||state.revision<0||!Array.isArray(state.cards)||!Array.isArray(state.history)||state.cards.length>LIMIT||state.history.length>LIMIT)throw new Error('Invalid review state');
 const cards=new Map(),ids=new Set(),latest=new Map();
 for(const c of state.cards){
  if(!c||Object.keys(c).length!==2||!validTime(c.enrolledAt))throw new Error('Invalid enrollment');
  const k=senseKey(c.sense);if(cards.has(k))throw new Error('Duplicate enrollment');cards.set(k,c);
 }
 for(const raw of state.history){
  const e=reviewEvent(raw),k=senseKey(e.sense),c=cards.get(k);
  if(!c||e.reviewedAt<c.enrolledAt||ids.has(e.eventId)||(latest.has(k)&&e.reviewedAt<=latest.get(k)))throw new Error('Invalid stored history');
  ids.add(e.eventId);latest.set(k,e.reviewedAt);
 }
 return state;
}
export function exportReviewBackup(state){
 checked(state);
 const payload={schema:1,revision:0,cards:state.cards,history:state.history};
 const json=JSON.stringify(payload);
 if(new TextEncoder().encode(json).length>12000000)throw new Error('Backup exceeds size limit');
 return json;
}
export function parseReviewBackup(json){
 if(typeof json!=='string'||json.length>12000000||new TextEncoder().encode(json).length>12000000)throw new Error('Invalid backup size');
 const parsed=checked(JSON.parse(json));
 if(parsed.revision!==0)throw new Error('Invalid backup revision');
 return structuredClone(parsed);
}
export function openReviewStore(indexedDB,name='pareno-review-v05'){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(name,1);
  request.onupgradeneeded=()=>request.result.createObjectStore(STORE);
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(new Error('Review database upgrade blocked'));
  request.onsuccess=()=>{
   const db=request.result;db.onversionchange=()=>db.close();
   function transact(change){
    return new Promise((resolve,reject)=>{
     const tx=db.transaction(STORE,change?'readwrite':'readonly'),store=tx.objectStore(STORE),get=store.get(KEY);
     let output, failure;
     tx.oncomplete=()=>resolve(output);
     tx.onabort=()=>reject(failure||tx.error||new Error('Review transaction aborted'));
     get.onsuccess=()=>{
      try{
       const state=checked(get.result??blank());
       if(!change){output=structuredClone(state);return;}
       const next=change(structuredClone(state));next.revision=state.revision+1;
       checked(next);store.put(next,KEY);output=structuredClone(next);
      }catch(e){failure=e;tx.abort();}
     };
    });
   }
   return resolve(Object.freeze({
    snapshot:()=>transact(),
    enroll:(sense,enrolledAt)=>transact(s=>{
     const key=senseKey(sense);
     if(!validTime(enrolledAt)||s.cards.some(c=>senseKey(c.sense)===key)||s.cards.length>=LIMIT)throw new Error('Invalid or duplicate enrollment');
     s.cards.push({sense:structuredClone(sense),enrolledAt});return s;
    }),
    record:(raw,expectedRevision)=>transact(s=>{
     if(s.revision!==expectedRevision)throw new Error('Stale review snapshot');
     const e=reviewEvent(raw),card=s.cards.find(c=>senseKey(c.sense)===senseKey(e.sense));
     if(!card||e.reviewedAt<card.enrolledAt)throw new Error('Not enrolled');
     s.history=appendReview(s.history,e);return s;
    }),
    remove:(sense,expectedRevision)=>transact(s=>{
     if(s.revision!==expectedRevision)throw new Error('Stale review snapshot');
     const k=senseKey(sense);s.cards=s.cards.filter(c=>senseKey(c.sense)!==k);s.history=s.history.filter(e=>senseKey(e.sense)!==k);return s;
    }),
    clear:(expectedRevision)=>transact(s=>{
     if(s.revision!==expectedRevision)throw new Error('Stale review snapshot');return blank();
    }),
    restore:(json,expectedRevision)=>transact(s=>{
     if(s.revision!==expectedRevision)throw new Error('Stale review snapshot');
     if(s.cards.length||s.history.length)throw new Error('Restore requires empty review store');
     return parseReviewBackup(json);
    }),
    close:()=>db.close()
   }));
  };
 });
}
