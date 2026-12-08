import test from 'node:test';
import assert from 'node:assert/strict';
import {senseKey,validateRatings,difficultyEvidence} from '../website/public/lab/multilingual/difficulty-v04e.mjs';
import {evaluateReadingTerm} from '../website/public/lab/multilingual/reading-support-v04e.mjs';
const ref=(id,extra={})=>({locale:'en',source:'oewn',version:'fixture',digest:'a'.repeat(64),id,...extra});
const sense=r=>({...r,packDigest:r.digest});
const empty={schemaVersion:1,items:[]};
test('exact sense, source, edition and language isolation',()=>{
 const a=ref('a'),b=ref('b'),ratings=validateRatings([{...a,rating:'hard'}]);
 assert.deepEqual(difficultyEvidence([a,b,ref('a',{version:'other'}),ref('a',{locale:'fr'})],ratings).counts,{easy:0,effortful:0,hard:1,unrated:3});
});
test('known but hard still merits review',()=>{
 const a=ref('a'),learning={schemaVersion:1,items:[{...a,state:'known'}]};
 const r=evaluateReadingTerm('bank',null,[sense(a)],learning,'C2',validateRatings([{...a,rating:'hard'}]));
 assert.equal(r.reason,'self-rated hard candidate sense');assert.equal(r.priority,1.25);
});
test('easy cannot erase unfamiliar feedback or above-preference grade',()=>{
 const a=ref('a'),ratings=validateRatings([{...a,rating:'easy'}]);
 assert.equal(evaluateReadingTerm('bank',null,[sense(a)],{schemaVersion:1,items:[{...a,state:'unfamiliar'}]},'C2',ratings).priority,0);
 assert.equal(evaluateReadingTerm('bank',{grades:[{pos:'n',level:'B2'}]},[sense(a)],empty,'A1',ratings).priority,2);
});
test('unrated or easy alone does not imply mastery or grade',()=>{
 const a=ref('a');
 assert.equal(evaluateReadingTerm('bank',null,[sense(a)],empty,'A1',validateRatings([{...a,rating:'easy'}])),null);
 assert.equal(evaluateReadingTerm('bank',null,[],empty,'A1',validateRatings([{...a,rating:'hard'}])),null);
});
test('invalid ratings and duplicate keys rejected',()=>{
 const a=ref('a');
 assert.throws(()=>validateRatings([{...a,rating:'C2'}]));assert.throws(()=>validateRatings([{...a,rating:'easy'},{...a,rating:'hard'}]));assert.throws(()=>senseKey({...a,digest:'bad'}));
});
