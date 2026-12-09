import test from 'node:test';
import assert from 'node:assert/strict';
import {dueQueue} from '../research/adaptive-v0.5/review-queue.mjs';
const card=(id,dueAt,enrolled=true)=>({sense:{locale:'en',source:'oewn',version:'2025',digest:'fixture',id},dueAt,enrolled});
test('only explicitly enrolled due cards appear',()=>assert.deepEqual(dueQueue([card('a',10,false),card('b',21),card('c',20)],20).map(x=>x.sense.id),['c']));
test('oldest first with deterministic ties and limit',()=>assert.deepEqual(dueQueue([card('z',10),card('b',10),card('c',5)],20,2).map(x=>x.sense.id),['c','b']));
test('duplicate identity and invalid due dates refuse',()=>{assert.throws(()=>dueQueue([card('a',1),card('a',2)],20));assert.throws(()=>dueQueue([card('a',NaN)],20));});
test('queue does not mutate input and honors zero limit',()=>{const cards=[card('a',10),card('b',1)];const before=structuredClone(cards);dueQueue(cards,20);assert.deepEqual(cards,before);assert.deepEqual(dueQueue(cards,20,0),[]);});
