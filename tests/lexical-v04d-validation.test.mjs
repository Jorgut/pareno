import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateLexical,deviceGate} from '../scripts/lexical-v04d-validation.mjs';
const commit='fixture-commit';
const manifest={split:'validation',frozenCommit:commit,reviewStatus:'independently-reviewed',reviewerRef:'synthetic-test-not-human',reviewDate:'fixture',license:'fixture-only',origin:'fixture'};
const development=[{group:'dev',locale:'en',term:'section',context:'A development fixture.'}];
const records=[{id:'v1',group:'validation',locale:'en',term:'section',context:'An independent-shaped synthetic example.',domain:'architecture',expectedIds:['architecture:section']},{id:'v2',group:'validation',locale:'en',term:'absent synthetic term',context:'A negative fixture.',domain:'architecture',expectedIds:[]}];
const evaluate=(overrides={})=>evaluateLexical({manifest,development,records,commit,...overrides});
test('candidate metrics are computed, tiny synthetic sample cannot pass release gate',()=>{
 const r=evaluate();assert.equal(r.buckets.architecture.precision,1);assert.equal(r.buckets.architecture.recall,1);assert.equal(r.buckets.architecture.negativeFalsePositiveRate,0);assert.equal(r.proposedRetrievalGatePassed,false);assert.equal(r.releaseApproved,false);
});
test('reject leakage, duplicate query, unfrozen candidate and absent independent review',()=>{
 assert.throws(()=>evaluate({records:[{...records[0],group:'dev'}]}),/leakage/);
 assert.throws(()=>evaluate({records:[{...records[0],context:' A DEVELOPMENT FIXTURE. '}]}),/leakage/);
 assert.throws(()=>evaluate({records:[records[0],{...records[0],id:'other'}]}),/duplicate/);
 assert.throws(()=>evaluate({commit:'changed'}),/frozen/);
 assert.throws(()=>evaluate({manifest:{...manifest,reviewStatus:'unreviewed'}}),/Independent/);
});
test('false positives and missing senses are counted',()=>{
 const r=evaluate({lookup:()=>[{id:'wrong'}]});assert.equal(r.buckets.architecture.precision,0);assert.equal(r.buckets.architecture.recall,0);assert.equal(r.buckets.architecture.negativeFalsePositiveRate,1);
});
test('browser emulation cannot satisfy physical-device gate',()=>{
 const r=deviceGate([{target:'ios-safari',physicalDevice:false,observedByHuman:true,consent:true,osVersion:'fixture',browserVersion:'fixture',evidenceRef:'fixture',date:'fixture',dictionary:'pass',layout:'pass',persistence:'pass',sourcePreserved:'pass'}]);
 assert.equal(r.missing.length,5);assert.equal(r.physicalDeviceGatePassed,false);assert.equal(r.audioCertified,false);
});
