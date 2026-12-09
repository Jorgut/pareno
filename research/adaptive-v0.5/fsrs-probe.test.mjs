import test from 'node:test';
import assert from 'node:assert/strict';
import * as fsrs from 'ts-fsrs';
import {createReviewAdapter} from './fsrs-adapter.mjs';
import {dueQueue} from './review-queue.mjs';
const sense={locale:'en',source:'oewn',version:'2025',digest:'fixture',id:'bank-1'};
const start=Date.UTC(2026,0,1);
const event=(rating,reviewedAt,eventId='r1')=>({eventId,sense,rating,reviewedAt,product:'reader'});
test('real FSRS 7 all four grades schedule future reviews',async()=>{
 const adapter=await createReviewAdapter(fsrs);
 for(const rating of ['again','hard','good','easy']){
  const result=adapter.replay(sense,start,[event(rating,start)]);
  assert.ok(result.queueCard.dueAt>start);
  assert.equal(result.logs.length,1);
  assert.equal(dueQueue([result.queueCard],start).length,0);
  assert.equal(dueQueue([result.queueCard],result.queueCard.dueAt).length,1);
 }
});
test('real replay remains deterministic and rejects cross-sense or duplicate events',async()=>{
 const adapter=await createReviewAdapter(fsrs);
 const first=event('good',start);
 const second=event('again',start+86400000,'r2');
 const history=[first,second];
 const a=adapter.replay(sense,start,history);
 const b=adapter.replay(sense,start,history);
 assert.deepEqual(a,b);
 assert.equal(a.logs.length,2);
 assert.throws(()=>adapter.replay(sense,start,[first,first]));
 assert.throws(()=>adapter.replay(sense,start,[{...first,sense:{...sense,id:'bank-2'}}]));
});
