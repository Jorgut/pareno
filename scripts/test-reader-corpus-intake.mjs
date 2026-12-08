import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm,stat,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {parseReaderLexicon} from '../examples/reader-import/reader-lexicon.js';
import {parseCorpusCandidates,assignCorpusSplits,candidateReport,suspectedPersonalData} from './reader-corpus-intake-core.mjs';
import {parseAnnotationTasks} from '../examples/reader-annotation/annotation-core.js';

const cwd=resolve('.'),tmp=await mkdtemp(join(tmpdir(),'pareno-v018-'));
const fixture={
 schemaVersion:1,source:{id:'original-bilingual-intake-fixture',version:'0.18-test',license:'CC0-1.0',attribution:'Original PARENO synthetic input',sourceLanguage:'en',supportLanguage:'zh-Hans'},
 entries:[
  {form:'bank',senseId:'financial',definition:'A financial institution.'},
  {form:'bank',senseId:'riverside',definition:'The edge of a river.'},
  {form:'行',senseId:'move',definition:'To move.'},
  {form:'行',senseId:'industry',definition:'A type of business.'}
 ]
};
const pack=parseReaderLexicon(JSON.stringify(fixture));
const examples=[
 ['en','bank','The bank helps people save money.'],
 ['en','bank','We walked along the bank of the river.'],
 ['en','bank','The bank approved the application.'],
 ['en','bank','A narrow bank lay beside the stream.'],
 ['zh-Hans','行','行走在路上的人看见了树林。'],
 ['zh-Hans','行','这个行业需要丰富的经验。'],
 ['zh-Hans','行','沿这条路可以步行到学校。'],
 ['zh-Hans','行','旅游行业正在制定新的服务流程。']
];
const tasks=examples.map(([language,term,context],i)=>({
 id:'synthetic-intake-'+String(i+1).padStart(2,'0'),
 datasetId:'original-synthetic-v018-corpus-pipeline',
 sourceDocumentId:'original-synthetic-document-'+String(i+1).padStart(2,'0'),
 language,term,termStart:context.indexOf(term),context,origin:'synthetic',
 provenance:{
  sourceUrl:'https://example.org/original-fixture/'+(i+1),
  rightsEvidenceUrl:'https://example.org/original-fixture-license/'+(i+1),
  attribution:'Original synthetic PARENO test text '+(i+1),
  author:'PARENO original test fixtures',license:'CC0-1.0',
  rightsReviewerId:'synthetic-rights-assertion',
  rightsReview:'self-attested-commercial-evaluation',
  personalDataReview:'manually-screened',reviewedAt:'2026-12-08',collectedAt:'2026-12-08'
 }
}));
const jsonl=records=>records.map(x=>JSON.stringify(x)).join('\n')+'\n';
const cli=(args)=>spawnSync(process.execPath,[join(cwd,'scripts/intake-reader-corpus.mjs'),...args],
 {encoding:'utf8',maxBuffer:2_000_000});
try{
 const original=jsonl(tasks),parsed=parseCorpusCandidates(original,pack);
 assert.equal(parsed.candidates.length,8);
 assert.equal(parsed.documentCount,8);
 assert.equal(parsed.origin,'synthetic');
 const one=assignCorpusSplits(parsed,{seed:'frozen-synthetic-seed'});
 const two=assignCorpusSplits(parsed,{seed:'frozen-synthetic-seed'});
 assert.deepEqual(one.tasks.map(x=>x.split),two.tasks.map(x=>x.split));
 assert.equal(one.counts.en.documents,4);
 assert.equal(one.counts.en.validationDocuments,1);
 assert.equal(one.counts['zh-Hans'].validationDocuments,1);
 assert.equal(one.tasks.filter(x=>x.split==='validation').length,2);
 assert.ok(one.tasks.every(x=>!('goldSenseId' in x)&&!('labels' in x)&&!('termStart' in x)));
 assert.ok(one.tasks.every(x=>x.provenance.rightsReview==='self-attested-only-not-independently-verified'));
 const blind=parseAnnotationTasks(jsonl(one.tasks),pack);
 assert.equal(blind.tasks.length,8,'Output must be compatible with V0.17 blind review');
 const report=candidateReport(one,'a'.repeat(64),'b'.repeat(64));
 assert.equal(report.releaseAccepted,false);
 assert.equal(report.independentHumanLabels,0);
 assert.equal(report.validationFrozen,false);
 assert.equal(JSON.stringify(report).includes(tasks[0].context),false);
 assert.deepEqual(suspectedPersonalData('Contact reviewer@example.org now.'),['email']);
 assert.ok(suspectedPersonalData('Call +1 202 555 0144 today.').includes('phone'));
 const bad=(index,transform,match)=>{
  const modified=tasks.map(x=>structuredClone(x));
  modified[index]=transform(modified[index]);
  assert.throws(()=>parseCorpusCandidates(jsonl(modified),pack),match);
 };
 bad(0,x=>({...x,termStart:x.termStart+1}),/Term offset/);
 bad(0,x=>({...x,provenance:{...x.provenance,license:'CC-BY-NC-4.0'}}),/source rights evidence/);
 bad(0,x=>({...x,provenance:{...x.provenance,rightsEvidenceUrl:''}}),/source rights evidence/);
 bad(0,x=>{const context='Reach me at reviewer@example.org. This bank is open.';return {...x,context,termStart:context.indexOf('bank')}},/Manual privacy screening required: email/);
 bad(0,x=>({...x,goldSenseId:'financial'}),/labels, suggestions/);
 bad(0,x=>({...x,id:tasks[1].id}),/Duplicate corpus candidate/);
 bad(0,x=>({...x,context:tasks[1].context,termStart:tasks[1].termStart}),/Duplicated normalized source passage/);
 bad(1,x=>({...x,sourceDocumentId:tasks[0].sourceDocumentId}),/provenance changed/);
 bad(1,x=>({...x,provenance:{...x.provenance,sourceUrl:tasks[0].provenance.sourceUrl+'?utm_source=duplicate'}}),/same canonical publication URL/);
 bad(0,x=>({...x,provenance:{...x.provenance,sourceUrl:'https://'}}),/Invalid source URL/);
 assert.throws(()=>assignCorpusSplits(parseCorpusCandidates(jsonl(tasks.filter(x=>x.language==='en').slice(0,1)),pack)),/two independent source documents/);
 assert.throws(()=>parseCorpusCandidates(original,pack,{mode:'intake'}),/rejects synthetic/);
 const corpusPath=join(tmp,'synthetic-candidates.jsonl'),lexiconPath=join(tmp,'lexicon.json');
 await writeFile(corpusPath,original);
 await writeFile(lexiconPath,JSON.stringify(fixture));
 const base=['--candidates',corpusPath,'--lexicon',lexiconPath,'--split-seed','frozen-synthetic-seed','--mode','smoke'];
 const output=join(tmp,'out');
 const run=cli([...base,'--output',output]);
 assert.equal(run.status,0,'Corpus intake CLI failed: '+run.stderr);
 const tasksOut=await readFile(join(output,'blind-tasks.jsonl'),'utf8');
 assert.equal(parseAnnotationTasks(tasksOut,pack).tasks.length,8);
 const emitted=JSON.parse(await readFile(join(output,'intake-report.json'),'utf8'));
 assert.equal(emitted.taskCount,8);
 assert.equal(emitted.rightsStatus.includes('independently audited'),true);
 assert.equal(emitted.validationFrozen,false);
 assert.equal((await stat(output)).mode & 0o777,0o700,'Private output directory permissions');
 const overwrite=cli([...base,'--output',output]);
 assert.notEqual(overwrite.status,0,'Output directory must never be overwritten');
 const rejected=cli(['--candidates',corpusPath,'--lexicon',lexiconPath,
  '--output',join(tmp,'false-real'),'--mode','intake']);
 assert.notEqual(rejected.status,0,'Synthetic input must not pass natural-source intake');
 await assert.rejects(stat(join(tmp,'false-real')),'No output on rejected source');
 await mkdir(join(cwd,'reader-captures/v018'),{recursive:true});
 const summary={status:'synthetic-intake-tests-only',cases:8,
  languages:['en','zh-Hans'],documents:8,validationDocuments:2,
  agreementLabelsCollected:0,actualNaturalSourcesCollected:0,licenseIndependentAudit:false,
  checks:['deterministic source-level holdout','input SHA-256','exact UTF-16 offsets',
  'V0.17 task compatibility','privacy tripwire rejection','licensing metadata required',
  'answer leakage blocked','canonical URL-based source isolation','synthetic real-mode refusal','no overwrites']};
 await writeFile(join(cwd,'reader-captures/v018/intake-smoke-report.json'),JSON.stringify(summary,null,2)+'\n');
 console.log(JSON.stringify(summary));
}finally{await rm(tmp,{recursive:true,force:true});}
