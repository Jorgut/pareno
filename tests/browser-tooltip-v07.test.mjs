import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../browser-extension/'+n,import.meta.url),'utf8');
test('P03 generated reader bundle matches source and parses',()=>{
 const source=read('daily-reader.js'),bundle=read('daily-reader-bundle.js');
 assert.ok(bundle.endsWith(source));assert.doesNotThrow(()=>new vm.Script(bundle));
});
test('P03 preserves original extension feedback actions and diagnostic revision',()=>{
 const source=read('daily-reader.js');
 assert.match(source,/const revision='v052-phrase-1'/);
 for(const action of ['Speak','Reset','Close'])assert.ok(source.includes("button('"+action+"'"));
 assert.ok(source.includes("['known','unfamiliar','unsure','familiar']"));
 assert.ok(source.includes('v.localService===true'));
});
test('manual four-level feedback updates the clicked word without a global rescan',()=>{
 const source=read('daily-reader.js');
 assert.ok(source.includes('function showWordCheck(hit)'));
 assert.ok(source.includes('function openWordCheck(e)'));
 assert.ok(source.includes("const feedbackStateOrder=['unfamiliar','unsure','familiar','known']"));
 for(const label of ['不认识','比较模糊','感觉熟悉','认识'])assert.ok(source.includes(label));
 assert.ok(source.includes('function applyInlineFeedback(hit,state)'));
 assert.ok(source.includes('function insertManualMark(hit,state)'));
 assert.ok(source.includes('pendingLocalFeedback'));
 assert.ok(source.includes('function observeChange(records)'));
 assert.ok(source.includes('pendingLocalFeedback.has(k)'));
 assert.ok(source.includes('if(ownFeedback){for(const key of keys)pendingLocalFeedback.delete(key);return}'));
 assert.ok(source.includes("document.addEventListener('click',openWordCheck,true)"));
});
