import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {PackRuntime,productLexicalAdapter,gradeLookup} from '../website/public/lab/multilingual/pack-runtime-v04d.mjs';
import {emptyLearning,recordLearning,exportLearning,deleteLearning} from '../website/public/lab/multilingual/learning-v04d.mjs';
const bytes=new TextEncoder().encode(JSON.stringify([{id:'s1',forms:['fixture'],definitions:['synthetic only']}]));
const sha256=createHash('sha256').update(bytes).digest('hex');
const m={source:'test',version:'1',locale:'en',sha256,license:'test-only'};
const reg=[{...m,id:'test',locales:['en'],status:'approved-local',attribution:'synthetic only',licenseUrl:'https://example.invalid'}];
function store(){const a=new Map();return {entries:async()=>[...a],put:async(k,v)=>a.set(k,v),delete:async k=>a.delete(k)}}
test('consented install, restart, shared channels, deletion',async()=>{const s=store(),r=new PackRuntime(reg,s);await assert.rejects(r.install(bytes,m,false));await r.install(bytes,m,true);const restarted=new PackRuntime(reg,s);await restarted.restore();for(const c of ['reader','writer','conversation'])assert.equal(productLexicalAdapter(restarted,c).lookup('en','fixture').length,1);await restarted.remove(restarted.list()[0].id,true);assert.equal(restarted.list().length,0)});
test('bad digest and storage failure do not destroy active resource',async()=>{const s=store(),r=new PackRuntime(reg,s);await r.install(bytes,m,true);await assert.rejects(r.install(new Uint8Array([1]),m,true));s.put=async()=>{throw Error('quota')};await assert.rejects(r.install(bytes,m,true));assert.equal(r.query({locale:'en',term:'fixture',channel:'reader'}).length,1)});
test('grade ambiguity and explicit learning consent',()=>{const g={locale:'en',term:'fixture',pos:'noun',level:'A1',scheme:'test',source:'test',version:'1'};assert.equal(gradeLookup([g,{...g,pos:'verb',level:'B2'}],{locale:'en',term:'fixture'}).length,2);const sense={locale:'en',source:'test',version:'1',digest:sha256,id:'s1'};assert.throws(()=>recordLearning(emptyLearning(),sense,'known',false));const state=recordLearning(emptyLearning(),sense,'known',true);assert.equal(JSON.parse(exportLearning(state,true)).items.length,1);assert.equal(deleteLearning(state,sense,true).items.length,0)});

test('professional catalog has fifty draft senses across five domains',()=>{
 const a=productLexicalAdapter(null,'reader'),catalog=a.domains();
 assert.equal(catalog.length,5);assert.equal(catalog.reduce((n,d)=>n+d.count,0),50);
 assert.ok(catalog.every(d=>d.count===10&&d.reviewStatus==='unreviewed'));
 const s=a.lookupDomain({term:'section'});assert.equal(s.length,2);
 assert.deepEqual(s.map(x=>x.domain).sort(),['academic','architecture']);
 assert.ok(s.every(x=>x.grade===null&&x.reviewStatus==='unreviewed'&&x.license==='distribution-review-pending'));
 assert.equal(a.lookupDomain({term:' SECTION ',domain:'architecture'})[0].gloss,'剖面');
 assert.equal(a.lookupDomain({term:'剖面',locale:'zh-Hans'})[0].term,'section');
 assert.equal(a.lookupDomain({term:'missing'}).length,0);
 assert.throws(()=>a.lookupDomain({term:'section',locale:'fr'}));
 assert.throws(()=>a.lookupDomain({term:'section',domain:'unknown'}));
});
test('professional lookup is channel-consistent, independent of grades and mutable copies',async()=>{
 const r=new PackRuntime(reg,store());await r.install(bytes,m,true);
 const adapters=['reader','writer','conversation'].map(c=>productLexicalAdapter(r,c));
 const q={term:'inference'};const expected=adapters[0].lookupDomain(q);
 assert.equal(expected.length,2);assert.ok(expected.every(s=>s.grade===null));
 for(const a of adapters)assert.deepEqual(a.lookupDomain(q),expected);
 expected[0].gloss='mutated';assert.notEqual(adapters[1].lookupDomain(q)[0].gloss,'mutated');
 assert.equal(adapters[0].lookup('en','fixture').length,1);
 assert.equal(adapters[0].lookup('en','inference').length,0);
});
