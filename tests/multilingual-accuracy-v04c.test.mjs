import test from 'node:test';
import assert from 'node:assert/strict';
import {hybrid,hybridSegments,variantAdapter,rankSenses,dictionaryQuery,senseFeedback} from '../website/public/lab/multilingual/accuracy-v04c.mjs';
test('mixed evidence cannot silently choose a language',()=>{
 assert.equal(hybrid('Please help me improve this design. 這個語言設定').language,null);
});
test('unsupported model result guards against false Spanish acceptance',()=>{
 const result=hybrid('quiero aprender con los usuarios del diseño',{francAll:()=>[['por',1],['spa',0.8]]});
 assert.equal(result.language,null);
});
test('conflicting engines abstain',()=>{
 assert.equal(hybrid('please help me improve this design',{francAll:()=>[['spa',1],['eng',0.7]]}).language,null);
});
test('variant evidence and ambiguity',()=>{
 const variantEvidence=variantAdapter({id:'cc-cedict',license:'CC-BY-SA-4.0',version:'a'.repeat(64),rows:[{forms:['電腦','电脑']}]});
 assert.equal(hybrid('电脑',{variantEvidence}).language,'zh-Hans');
 assert.equal(hybrid('電腦',{variantEvidence}).language,'zh-Hant');
 assert.equal(hybrid('電脑',{variantEvidence}).language,null);
 assert.equal(hybrid('山水',{variantEvidence}).language,null);
});
test('segments preserve original text and offsets',()=>{
 const text='Please help me. 這個語言設定 https://example.com';
 const segments=hybridSegments(text);
 assert.equal(segments.map(x=>x.text).join(''),text);
 for(const s of segments)assert.equal(text.slice(s.start,s.end),s.text);
 assert.ok(segments.some(x=>x.protected));
});
const senses=[{source:'synthetic',version:'1',id:'finance',contextTerms:['money','deposit']},{source:'synthetic',version:'1',id:'river',contextTerms:['water','river']}];
test('context ranker abstains on ties and exposes no probability',()=>{
 assert.equal(rankSenses(senses,'money deposit').selected.id,'finance');
 assert.equal(rankSenses(senses,'water river money deposit').selected,null);
 assert.equal(rankSenses(senses,'money deposit').probability,null);
});
test('all products share dictionary and feedback contract',()=>{
 for(const channel of ['reader','writer','conversation']){
 const result=dictionaryQuery({term:'banks',language:'en',context:'water river',channel,analyze:()=>[{lemma:'bank'}],lookup:term=>term==='bank'?senses:[]});
 assert.equal(result.selected.id,'river');
 assert.equal(senseFeedback({language:'en',source:'synthetic',version:'1',id:'river',decision:'correct',channel}).channel,channel);
 }
});

import {importMorphology} from '../website/public/lab/multilingual/morphology-v04c.mjs';
import {createHash} from 'node:crypto';
test('morphology import checks provenance and isolates language',async()=>{
 const bytes=new TextEncoder().encode('went go\nfeet foot\n');
 const manifest={source:'wordnet-exceptions',language:'en',license:'WordNet',reviewed:true,version:'synthetic-test',attribution:'Synthetic fixture, no external data',sha256:createHash('sha256').update(bytes).digest('hex')};
 const index=await importMorphology(bytes,manifest);
 assert.equal(index.analyze('went','en')[0].lemma,'go');
 assert.deepEqual(index.analyze('went','es'),[]);
 await assert.rejects(importMorphology(bytes,{...manifest,reviewed:false}));
 await assert.rejects(importMorphology(bytes,{...manifest,license:'unknown'}));
 await assert.rejects(importMorphology(bytes,{...manifest,sha256:'0'.repeat(64)}));
});
test('Spanish morphology retains competing analyses and provenance',async()=>{
 const bytes=new TextEncoder().encode('hablar\thablo\tV;PRS;1;SG\n');
 const manifest={source:'unimorph-spa',language:'es',license:'CC-BY-SA-3.0',reviewed:true,version:'synthetic-test',attribution:'Synthetic fixture, no external data',sha256:createHash('sha256').update(bytes).digest('hex')};
 const index=await importMorphology(bytes,manifest);
 assert.equal(index.analyze('hablo','es')[0].lemma,'hablar');
 assert.equal(index.analyze('hablo','es')[0].source,'unimorph-spa');
 assert.deepEqual(index.analyze('hablo','en'),[]);
});
