import {test} from 'node:test';
import assert from 'node:assert/strict';
import {OfflineDictionary,parseWNDB,resolveSense,createModelSenseMatcher,dictionarySenseId} from '../src/dictionary.ts';
import {makeDictionaryLearningMarkdown} from '../src/learning-log.ts';
test('wordnet source gloss and example preserved, adjective position stripped',()=>{
 const [r]=parseWNDB('00000001 03 a 01 available(p) 0 000 | ready for use; "the available space"','oewn');
 assert.equal(r.lemma,'available');assert.equal(r.definition,'ready for use');assert.equal(r.example,'the available space');assert.match(r.sourceGloss,/available space/);
});
test('model adapter sends data only, validates candidate and abstains on invented keys',async()=>{
 const d=new OfflineDictionary();const source={id:'test',name:'Test',version:'1',url:'https://example.invalid',license:'test',attribution:'test',localOnly:true};
 d.add(source,[{id:'1',lemma:'bank',pos:'noun',definition:'river land',sourceId:'test'},{id:'2',lemma:'bank',pos:'noun',definition:'money institution',sourceId:'test'}]);
 let calls=0;const matcher=createModelSenseMatcher(async messages=>{calls++;assert.equal(messages[0].role,'system');const input=JSON.parse(messages[1].content);return JSON.stringify({key:input.candidates[1].key})});
 assert.equal((await resolveSense(d,'bank','unclear',undefined,{matcher})).aiCalls,0);
 assert.equal((await resolveSense(d,'bank','unclear',undefined,{matcher,consent:true})).selected.id,'2');
 assert.equal(calls,1);
 const bad=createModelSenseMatcher(async()=>JSON.stringify({key:'invented'}));
 assert.equal((await resolveSense(d,'bank','unclear',undefined,{matcher:bad,consent:true})).selected,null);
 const r=d.lookup('bank')[0];assert.match(makeDictionaryLearningMarkdown(r.lemma,dictionarySenseId(r),'known'),/test:1:noun/);
});
