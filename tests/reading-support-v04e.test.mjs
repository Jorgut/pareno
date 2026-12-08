import test from 'node:test';
import assert from 'node:assert/strict';
import {readingTerms,evaluateReadingTerm,planReading} from '../website/public/lab/multilingual/reading-support-v04e.mjs';
const empty={schemaVersion:1,items:[]},sense=(id,extra={})=>({id,locale:'en',source:'oewn',version:'fixture',packDigest:'a'.repeat(64),...extra});
const saved=(s,state)=>({locale:s.locale,source:s.source,version:s.version,digest:s.packDigest,id:s.id,state});
test('protected ranges and exact case, repeated forms, source offsets',()=>{
 const text='Bank bank bank café `private` https://example.org/hidden wall.';
 const rows=readingTerms(text);assert.deepEqual(rows.map(r=>r.term),['Bank','bank','wall']);for(const r of rows)assert.equal(text.slice(r.start,r.end),r.term);
});
test('ambiguous grade must not be promoted and no frequency-only inference',()=>{
 assert.equal(evaluateReadingTerm('bank',{grades:[{pos:'n',level:'A1'},{pos:'v',level:'B2'}]},[sense('a')],empty,'A2'),null);
 assert.equal(evaluateReadingTerm('bank',{rank:40000,grades:[]},[sense('a')],empty,'A1'),null);
 assert.equal(evaluateReadingTerm('bank',{grades:[{pos:'n',level:'B2'}]},[],empty,'A1'),null);
});
test('exact feedback outranks preference but cannot select passage meaning',()=>{
 const a=sense('a'),b=sense('b'),state={schemaVersion:1,items:[saved(a,'known'),saved(b,'unfamiliar')]};
 const r=evaluateReadingTerm('bank',null,[a,b],state,'C2');assert.equal(r.reason,'saved unfamiliar sense');assert.equal(r.requiresSenseChoice,true);
 assert.equal(evaluateReadingTerm('bank',{grades:[{pos:'n',level:'B2'}]},[a],state,'A1'),null);
 assert.equal(evaluateReadingTerm('bank',null,[sense('b',{version:'other'})],state,'C2'),null);
});
test('all grades above manual preference qualifies, not a proficiency score',()=>{
 const r=evaluateReadingTerm('architecture',{grades:[{pos:'n',level:'B2'}]},[sense('a'),sense('b')],empty,'A1');
 assert.equal(r.requiresSenseChoice,true);assert.equal(r.priority,2);assert.equal(r.candidateCount,2);
});
test('budget and off mode, prioritize explicit feedback over grade',async()=>{
 const state={schemaVersion:1,items:[saved(sense('third'),'unfamiliar')]};
 let calls=0;const options={text:'first second third fourth',level:'A1',density:'Light',learning:state,lookupStudy:async()=>{calls++;return {grades:[{pos:'n',level:'B2'}]}},lookupSenses:async term=>[sense(term)]};
 const p=await planReading(options);assert.deepEqual(p.suggestions.map(r=>r.term),['third','first']);assert.equal(p.scanned,4);
 calls=0;assert.deepEqual((await planReading({...options,density:'Off'})).suggestions,[]);assert.equal(calls,0);
 assert.equal(readingTerms(Array.from({length:60},(_,i)=>'a'+String.fromCharCode(97+Math.floor(i/26))+String.fromCharCode(97+i%26)).join(' ')).length,48);
});
