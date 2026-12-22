import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlind,scoreEvaluation,sha} from '../scripts/browser-language-eval-v07.mjs';
const blind={schema:1,datasetId:'synthetic-evaluation',origin:'synthetic',cases:[
 {id:'a',documentId:'one',split:'validation',domain:'architecture',text:'Architecture organizes the design of buildings.'},
 {id:'b',documentId:'two',split:'validation',domain:'finance',text:'Equity matters.'}
]};
const bd=sha(JSON.stringify(blind)),ed='a'.repeat(64),args={blindDigest:bd,engineDigest:ed};
const gold={blindDigest:bd,labels:[
 {id:'a',expected:['architecture','design'],contexts:[{term:'architecture',meaning:'建筑学'}],reviewers:['synthetic-a','synthetic-b'],consensus:true},
 {id:'b',expected:['equity'],contexts:[{term:'equity',meaning:null}],reviewers:['synthetic-a','synthetic-b'],consensus:true}
]};
const pred={blindDigest:bd,engineDigest:ed,cases:[
 {id:'a',terms:['architecture','buildings'],contexts:[{term:'architecture',meaning:'建筑学'}],elapsedMs:40,restored:true},
 {id:'b',terms:['equity'],contexts:[{term:'equity',meaning:null}],elapsedMs:20,restored:true}
]};
test('P07.6 exact evaluation metrics and synthetic release refusal',()=>{
 const r=scoreEvaluation(blind,gold,pred,args);
 assert.deepEqual([r.counts.tp,r.counts.fp,r.counts.fn],[2,1,1]);
 assert.equal(r.metrics.precision,2/3);assert.equal(r.metrics.recall,2/3);assert.equal(r.metrics.f1,2/3);
 assert.equal(r.metrics.contextAttemptAccuracy,1);assert.equal(r.metrics.contextCoverage,.5);assert.equal(r.metrics.ambiguousAbstention,1);assert.equal(r.metrics.p95FixtureMs,40);
 assert.equal(r.numericalGatesPassed,false);assert.equal(r.releaseAccepted,false);
 assert.ok(!JSON.stringify(r).includes(blind.cases[0].text));
});
test('P07.6 reject leaked labels, repeated passages and document overlap',()=>{
 for(const patch of [{...blind.cases[0],expected:['architecture']},{...blind.cases[1],text:blind.cases[0].text},{...blind.cases[1],documentId:'one',split:'development'}]){
  assert.throws(()=>validateBlind({...blind,cases:[blind.cases[0],{...patch,id:'bad'}]}));
 }
 assert.throws(()=>validateBlind({...blind,origin:'natural'}),/rights/);
});
test('P07.6 reject stale engine, incomplete predictions and unreviewed labels',()=>{
 assert.throws(()=>scoreEvaluation(blind,gold,{...pred,engineDigest:'b'.repeat(64)},args),/digest/);
 assert.throws(()=>scoreEvaluation(blind,gold,{...pred,cases:pred.cases.slice(0,1)},args),/Incomplete/);
 assert.throws(()=>scoreEvaluation(blind,{...gold,labels:[{...gold.labels[0],reviewers:['same','same']},gold.labels[1]]},pred,args),/reviewer/);
});
