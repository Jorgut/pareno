import assert from 'node:assert/strict';
import {parseReaderLexicon,mergeReaderLexiconPacks,lookupReaderLexicon} from '../examples/reader-import/reader-lexicon.js';
const fixture={
 schemaVersion:1,
 source:{id:'original-zh-mini',version:'1.0.0',license:'CC-BY-4.0',attribution:'Original test material by ArchIntera',sourceLanguage:'zh-Hans',supportLanguage:'en'},
 entries:[
  {form:'设计',senseId:'design-n',definition:'The process of planning the form or function of something.',pos:'noun',reading:'shè jì'},
  {form:'设计',senseId:'design-v',definition:'To plan the form or function of something.',pos:'verb',reading:'shè jì'},
  {form:'学习',senseId:'learn-v',definition:'To acquire knowledge or skills.',pos:'verb'}
 ]
};
const pack=parseReaderLexicon(JSON.stringify(fixture));
assert.equal(pack.entries,3);assert.equal(pack.source.sourceLanguage,'zh-Hans');
assert.deepEqual(lookupReaderLexicon(pack,'设计').map(e=>e.senseId),['design-n','design-v']);
assert.deepEqual(lookupReaderLexicon(pack,' 学习 ').map(e=>e.senseId),['learn-v']);
assert.deepEqual(lookupReaderLexicon(pack,'設計'),[],'no unverified traditional conversion');
assert.deepEqual(lookupReaderLexicon(pack,'unknown'),[]);
assert.deepEqual(lookupReaderLexicon(null,'设计'),[]);
assert.throws(()=>parseReaderLexicon('{'),/Invalid lexicon JSON/);
assert.throws(()=>parseReaderLexicon('x'.repeat(2_000_001)),/size limit|exceeds/);
assert.throws(()=>parseReaderLexicon(JSON.stringify({...fixture,source:{...fixture.source,license:''}})),/license/);
assert.throws(()=>parseReaderLexicon(JSON.stringify({...fixture,entries:[fixture.entries[0],fixture.entries[0]]})),/Repeated form and sense ID/);
assert.throws(()=>parseReaderLexicon(JSON.stringify({...fixture,entries:[{form:'设计',senseId:'a',definition:'x'.repeat(801)}]})),/definition/);
console.log('Local multilingual lexicon import, exact lookup, provenance and rejection checks passed');

const legacyMerged=mergeReaderLexiconPacks([pack]);
assert.equal(lookupReaderLexicon(legacyMerged,'设计').length,2,'Single-file V0.13 packs remain compatible');
