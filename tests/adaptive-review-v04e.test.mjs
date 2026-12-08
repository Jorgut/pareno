import test from 'node:test';
import assert from 'node:assert/strict';
import {organizeReview,reviewSummary} from '../website/public/lab/multilingual/adaptive-review-v04e.mjs';
const ref=(id,extra={})=>({locale:'en',source:'oewn',version:'fixture',digest:'a'.repeat(64),id,...extra});
const state={schemaVersion:1,items:[{...ref('one'),state:'known'},{...ref('two'),state:'unfamiliar'},{...ref('three'),state:'unsure'},{...ref('two',{version:'old'}),state:'known'}]};
test('stable ordering preserves every candidate and original mode',()=>{
 const refs=[ref('one'),ref('four'),ref('three'),ref('two'),ref('two'),ref('five')];
 assert.deepEqual(organizeReview(state,refs,'source').map(r=>r.index),[0,1,2,3,4,5]);
 const result=organizeReview(state,refs,'review');
 assert.deepEqual(result.map(r=>r.index),[3,4,2,1,5,0]);assert.equal(result[1].duplicate,true);
});
test('exact source edition and locale boundaries',()=>{
 const candidates=[ref('two',{version:'old'}),ref('two',{digest:'b'.repeat(64)}),ref('two',{locale:'fr'}),ref('two',{source:'other'})];
 assert.deepEqual(organizeReview(state,candidates).map(r=>r.feedback),['known','unrecorded','unrecorded','unrecorded']);
});
test('summary counts historical decisions, not distinct terms or proficiency',()=>{
 assert.deepEqual(reviewSummary(state,'en'),{known:2,unfamiliar:1,unsure:1,total:4,scope:'explicit saved sense decisions, including historical editions; not unique words or proficiency'});
 assert.equal(reviewSummary(state,'fr').total,0);
});
test('reject invalid candidate and mode without modifying input',()=>{
 assert.throws(()=>organizeReview(state,[{...ref('one'),digest:'bad'}]));assert.throws(()=>organizeReview(state,[],'guess'));
 assert.equal(state.items[0].state,'known');
});
