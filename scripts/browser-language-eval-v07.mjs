// Offline evaluation. Synthetic fixtures never qualify as independent language evidence.
import {createHash} from 'node:crypto';
import {suspectedPersonalData} from './reader-corpus-intake-core.mjs';
export const sha=s=>createHash('sha256').update(s).digest('hex');
const domains=new Set(['general','architecture','hci','software','finance','academic']);
const list=x=>Array.isArray(x)&&x.length<=60&&x.every(t=>typeof t==='string'&&t.length>0&&t.length<=128)&&new Set(x).size===x.length;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_.-]{1,100}$/.test(x);
const https=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&!!u.hostname}catch{return false}};
export function validateBlind(raw){
 if(!raw||raw.schema!==1||!['synthetic','natural'].includes(raw.origin)||!id(raw.datasetId)||!Array.isArray(raw.cases)||!raw.cases.length||raw.cases.length>1000)throw Error('Invalid blind manifest');
 const ids=new Set(),passages=new Set(),docs=new Map();
 for(const c of raw.cases){
  if(!c||Object.keys(c).some(k=>!['id','documentId','split','domain','text','source'].includes(k))||!id(c.id)||!id(c.documentId)||ids.has(c.id)||!domains.has(c.domain)||!['development','validation'].includes(c.split)||typeof c.text!=='string'||!c.text.trim()||c.text.length>4000)throw Error('Invalid blind case or leaked label');
  ids.add(c.id);const digest=sha(c.text.normalize('NFC').replace(/\s+/gu,' ').trim().toLowerCase());if(passages.has(digest))throw Error('Duplicate passage');passages.add(digest);
  const p=c.source;
  if(raw.origin==='natural'&&(!p||!https(p.url)||!https(p.rightsEvidenceUrl)||!['CC0-1.0','CC-BY-4.0','PDM-1.0'].includes(p.license)||typeof p.attribution!=='string'||!p.attribution.trim()||!id(p.rightsReviewer)||p.privacyScreened!==true))throw Error('Natural-source rights/privacy attestation required');
  if(suspectedPersonalData(c.text).length)throw Error('Manual privacy screening required');
  const url=p?.url?new URL(p.url):null;if(url){url.hash='';url.search='';}
  const key=url?.href||c.documentId;
  for(const k of ['doc:'+c.documentId,'source:'+key]){if(docs.has(k)&&docs.get(k)!==c.split)throw Error('Document leakage across splits');docs.set(k,c.split)}
 }
 return raw;
}
export function scoreEvaluation(blind,gold,predictions,{blindDigest,engineDigest}={}){
 validateBlind(blind);
 if(!/^[a-f0-9]{64}$/.test(blindDigest||'')||!/^[a-f0-9]{64}$/.test(engineDigest||'')||gold?.blindDigest!==blindDigest||predictions?.blindDigest!==blindDigest||predictions?.engineDigest!==engineDigest)throw Error('Frozen manifest or engine digest mismatch');
 if(!Array.isArray(gold?.labels)||!Array.isArray(predictions?.cases))throw Error('Missing evaluation records');
 const cases=blind.cases.filter(c=>c.split==='validation'),index=new Map(cases.map(c=>[c.id,c]));
 if(!cases.length)throw Error('No validation cases');
 function keyed(rows){const m=new Map();for(const r of rows){if(!r||!index.has(r.id)||m.has(r.id))throw Error('Unexpected or duplicate evaluation ID');m.set(r.id,r)}if(m.size!==index.size)throw Error('Incomplete evaluation');return m}
 const labels=keyed(gold.labels),outputs=keyed(predictions.cases);
 let tp=0,fp=0,fn=0,restored=0,contextTotal=0,attempted=0,correct=0,ambiguous=0,abstained=0,wrong=0,agreement=0;
 const times=[],byDomain={};
 for(const c of cases){
  const g=labels.get(c.id),p=outputs.get(c.id);
  if(!list(g.expected)||!list(p.terms)||!Number.isFinite(p.elapsedMs)||p.elapsedMs<0||typeof p.restored!=='boolean')throw Error('Invalid evaluation row');
  if(!Array.isArray(g.reviewers)||g.reviewers.length!==2||!g.reviewers.every(id)||g.reviewers[0]===g.reviewers[1]||g.consensus!==true)throw Error('Two distinct reviewer attestations and consensus required');
  if(!Array.isArray(g.contexts)||!Array.isArray(p.contexts))throw Error('Invalid context records');
  const actual=new Set(p.terms),expected=new Set(g.expected),d=byDomain[c.domain]??={cases:0,tp:0,fp:0,fn:0};
  d.cases++;agreement++;
  for(const t of actual){if(expected.has(t)){tp++;d.tp++}else{fp++;d.fp++}}
  for(const t of expected)if(!actual.has(t)){fn++;d.fn++}
  const ctx=new Map();
  for(const x of p.contexts){if(!x||!actual.has(x.term)||ctx.has(x.term)||!(x.meaning===null||typeof x.meaning==='string'&&x.meaning.length<=256))throw Error('Invalid predicted context');ctx.set(x.term,x.meaning)}
  const seen=new Set();
  for(const x of g.contexts){if(!x||!expected.has(x.term)||seen.has(x.term)||!(x.meaning===null||typeof x.meaning==='string'&&x.meaning.length<=256))throw Error('Invalid gold context');seen.add(x.term);contextTotal++;const got=ctx.get(x.term)??null;if(got!==null){attempted++;if(got===x.meaning)correct++;else wrong++}if(x.meaning===null){ambiguous++;if(got===null)abstained++}}
  restored+=Number(p.restored);times.push(p.elapsedMs);
 }
 const ratio=(a,b)=>b?a/b:null;
 times.sort((a,b)=>a-b);
 const metrics={precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),f1:ratio(2*tp,2*tp+fp+fn),contextAttemptAccuracy:ratio(correct,attempted),contextCoverage:ratio(attempted,contextTotal),ambiguousAbstention:ratio(abstained,ambiguous),restorationRate:restored/cases.length,p95FixtureMs:times[Math.ceil(times.length*.95)-1]};
 // Proposed gates, not release approval. Rights and human independence cannot be authenticated by this script.
 const gates={minimumCases:cases.length>=200,minimumDocuments:new Set(cases.map(c=>c.documentId)).size>=40,domainCoverage:[...domains].every(d=>(byDomain[d]?.cases||0)>=20),precision:metrics.precision!==null&&metrics.precision>=.95,recall:metrics.recall!==null&&metrics.recall>=.8,contextSample:contextTotal>=100&&attempted>=50&&ambiguous>=20,contextAccuracy:metrics.contextAttemptAccuracy!==null&&metrics.contextAttemptAccuracy>=.9,contextCoverage:metrics.contextCoverage!==null&&metrics.contextCoverage>=.5,abstention:metrics.ambiguousAbstention!==null&&metrics.ambiguousAbstention>=.95,restoration:metrics.restorationRate===1};
 return {schema:1,datasetId:blind.datasetId,origin:blind.origin,blindDigest,engineDigest,validationCases:cases.length,reviewerConsensusAttestations:agreement,counts:{tp,fp,fn,contextTotal,attempted,correct,wrong,ambiguous,abstained,restored},metrics,byDomain,gates,numericalGatesPassed:blind.origin==='natural'&&Object.values(gates).every(Boolean),releaseAccepted:false,independentHumanReviewVerified:false,rightsVerified:false,scope:'offline fixture measurement; not native Chrome or live-site latency'};
}
