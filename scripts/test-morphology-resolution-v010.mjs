import assert from 'node:assert/strict';
import {createMorphologyResolver} from '../browser-extension/shared/morphology-v010.mjs';
const relation=(lemma,pos='verb')=>({lemma,pos,tags:['past'],method:'explicit-form-of'});
const payload={schema:1,source:'kaikki-zhwiktionary',distributionApproved:false,entries:[
 {surface:'went',relations:[relation('go')]},
 {surface:'axes',relations:[relation('ax','verb'),relation('axis','noun')]},
 {surface:'saw',relations:[relation('see')]},
 {surface:'children',relations:[relation('child','noun')]}
]};
const resolve=createMorphologyResolver(payload);
assert.equal(resolve('WENT').lemma,'go');
assert.equal(resolve('children').lemma,'child');
assert.equal(resolve('axes').status,'ambiguous');
assert.equal(resolve('axes',{pos:'noun'}).lemma,'axis');
assert.equal(resolve('axes',{pos:'verb'}).lemma,'ax');
assert.equal(resolve('axes',{pos:'adj'}).status,'pos-mismatch');
assert.equal(resolve('saw',{exactHeadword:true}).lemma,null);
assert.equal(resolve('unlisted').status,'unknown');
assert.equal(resolve('two words').status,'invalid');
assert.throws(()=>createMorphologyResolver({...payload,distributionApproved:true}));
assert.throws(()=>createMorphologyResolver({...payload,entries:[...payload.entries,payload.entries[0]]}));
assert.throws(()=>createMorphologyResolver({...payload,entries:[{surface:'went',relations:[{...relation('go'),method:'suffix-guess'}]}]}));
console.log('D04.2 morphology resolver: 12 fixture assertions passed; not independent language accuracy.');
