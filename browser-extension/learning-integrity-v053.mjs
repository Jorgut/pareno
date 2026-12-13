// Read-only diagnostics. Never expose raw identifiers or unrelated storage in the report.
import {PREFIX,REVIEW_PREFIX,STATES,parseKey} from './daily-vocabulary.mjs';
import {validReview} from './daily-vocabulary-review.mjs';
import {parseLearningBackup} from './shared/learning-v04d.mjs';
export function inspectLearning(data,now){
 if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid clock');
 const counts={validEntries:0,invalidEntries:0,scheduled:0,emptySchedules:0,orphanSchedules:0,invalidSchedules:0,futureReviews:0,senseRecords:0,senseStoreInvalid:0};
 for(const [key,value] of Object.entries(data)){
  if(key.startsWith(PREFIX)){if(parseKey(key)&&STATES.includes(value))counts.validEntries++;else counts.invalidEntries++}
  if(key.startsWith(REVIEW_PREFIX)){
   const ref=PREFIX+key.slice(REVIEW_PREFIX.length),state=data[ref];
   if(!parseKey(ref)||!STATES.includes(state)){counts.orphanSchedules++;continue}
   if(value===null){counts.emptySchedules++;continue}
   if(!validReview(value,state)){counts.invalidSchedules++;continue}
   counts.scheduled++;if(value.reviewedAt>now)counts.futureReviews++;
  }
 }
 if(Object.hasOwn(data,'parenoLearningV1'))try{counts.senseRecords=parseLearningBackup(JSON.stringify(data.parenoLearningV1)).items.length}catch{counts.senseStoreInvalid=1}
 return {schema:1,counts,issues:counts.invalidEntries+counts.orphanSchedules+counts.invalidSchedules+counts.futureReviews+counts.senseStoreInvalid,entryLimitExceeded:counts.validEntries>10000};
}
