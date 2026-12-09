import test from 'node:test';
import assert from 'node:assert/strict';
import {senseKey,reviewEvent,appendReview} from '../research/adaptive-v0.5/learning-evidence.mjs';
const sense={locale:'en',source:'oewn',version:'2025',digest:'fixture',id:'bank-1'};
const e={eventId:'r1',sense,rating:'good',reviewedAt:1000,product:'reader'};
test('exact identity separates editions and senses',()=>{
 for(const field of Object.keys(sense)) assert.notEqual(senseKey(sense),senseKey({...sense,[field]:'other'}));
});
test('explicit rating and immutable copy',()=>{
 const input=structuredClone(e);const out=reviewEvent(input);input.sense.id='other';
 assert.equal(out.sense.id,'bank-1');assert.ok(Object.isFrozen(out.sense));
});
test('reject private extra fields and invalid ratings',()=>{
 for(const invalid of [{...e,text:'private'},{...e,rating:'known'},{...e,reviewedAt:NaN},{...e,product:'unknown'},{...e,sense:{...sense,extra:'private'}}]) assert.throws(()=>reviewEvent(invalid));
});
test('reject duplicate and nonmonotonic events',()=>{
 const history=appendReview([],e);
 assert.throws(()=>appendReview(history,{...e,reviewedAt:2000}));
 assert.throws(()=>appendReview(history,{...e,eventId:'r2'}));
 assert.equal(appendReview(history,{...e,eventId:'r2',reviewedAt:2000,product:'writer'}).length,2);
 assert.equal(history.length,1);
});
test('same time on different sense allowed',()=>{
 assert.equal(appendReview([e],{...e,eventId:'r2',sense:{...sense,id:'bank-2'}}).length,2);
});
test('bounded history',()=>assert.throws(()=>appendReview(Array(10000).fill(e),e),RangeError));
