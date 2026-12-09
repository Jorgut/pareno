import {senseKey,reviewEvent} from './learning-evidence.mjs';
// Experimental: pinned library supplied by isolated host, never inferred ratings.
export async function createReviewAdapter({DefaultScheduler,Rating}) {
 const scheduler=await DefaultScheduler({version:'FSRS-7'});
 const grades={again:Rating.Again,hard:Rating.Hard,good:Rating.Good,easy:Rating.Easy};
 if(Object.values(grades).some(x=>!Number.isInteger(x))) throw new Error('Invalid FSRS rating API');
 return Object.freeze({
  replay(sense,enrolledAt,history) {
   const cardId=senseKey(sense);
   if(!Number.isSafeInteger(enrolledAt)||enrolledAt<0||enrolledAt>8640000000000000||!Array.isArray(history)||history.length>10000) throw new TypeError('Invalid replay input');
   let card=scheduler.newCard({now:new Date(enrolledAt),cardId});
   let previous=null;
   const ids=new Set(),logs=[];
   for(const raw of history){
    const e=reviewEvent(raw);
    if(senseKey(e.sense)!==cardId||ids.has(e.eventId)||e.reviewedAt<enrolledAt||(previous!==null&&e.reviewedAt<=previous)) throw new Error('Invalid replay sequence');
    const result=scheduler.review({card,now:new Date(e.reviewedAt),grade:grades[e.rating]});
    card=result.card;
    if(!(card.dueAt instanceof Date)||!Number.isFinite(card.dueAt.getTime())||card.dueAt.getTime()<=e.reviewedAt) throw new Error('Invalid scheduled date');
    logs.push(result.revlog);ids.add(e.eventId);previous=e.reviewedAt;
   }
   return {card,logs,queueCard:{sense:{...sense},enrolled:true,dueAt:card.dueAt.getTime()}};
  }
 });
}
