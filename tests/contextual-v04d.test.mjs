import test from 'node:test';import assert from 'node:assert/strict';
import {rankContext} from '../website/public/lab/multilingual/contextual-v04d.mjs';
const rows=[{id:'river',definitions:['land beside a river or stream']},{id:'finance',definitions:['financial institution holding money and deposits']}];
test('tentative ranking requires two unique overlapping words and no tie',()=>{
 const r=rankContext(rows,'The financial institution holds deposits.','bank');
 assert.equal(r.ranked[0].sense.id,'finance');assert.deepEqual(r.ranked[0].evidence,['deposits','financial','institution']);assert.equal(r.grade,'tentative lexical overlap');assert.equal(r.selected,null);assert.equal(r.probability,null);
});
test('insufficient, tied and unsupported context preserves order',()=>{
 for(const context of ['money','river stream financial institution','은행','البنك','']){
  const r=rankContext(rows,context,'bank');assert.equal(r.grade,'abstain');assert.deepEqual(r.ranked.map(x=>x.sense.id),['river','finance']);
 }
});
test('input remains unchanged and term excluded from evidence',()=>{
 const data=[{id:'a',definitions:['bank bank deposits']}];const copy=structuredClone(data);
 assert.equal(rankContext(data,'bank deposits','bank').grade,'abstain');assert.deepEqual(data,copy);
});
