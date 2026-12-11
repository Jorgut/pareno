#!/usr/bin/env node
// Offline double-blind review collation. Does not certify reviewer identity or data rights.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {parseReaderLexicon} from '../examples/reader-import/reader-lexicon.js';
import {parseAnnotationTasks,parseAnnotationReview,summarizeAnnotationAgreement} from '../examples/reader-annotation/annotation-core.js';
const args=Object.create(null);
for(let i=2;i<process.argv.length;i+=2){
 const key=process.argv[i],value=process.argv[i+1];
 if(!['--tasks','--lexicon','--review-a','--review-b','--output','--adjudicator'].includes(key)||!value||value.startsWith('--')||args[key])
  throw Error('Use --tasks --lexicon --review-a --review-b --output (each exactly once)');
 args[key]=value;
}
if(['--tasks','--lexicon','--review-a','--review-b','--output'].some(k=>!args[k]))throw Error('All five required arguments must be specified');
const bytes=async(path,max)=>{
 const data=await readFile(path);if(!data.length||data.length>max)throw Error('Empty or oversized input: '+path);
 return data;
};
const utf8=data=>new TextDecoder('utf-8',{fatal:true}).decode(data);
const sha=data=>createHash('sha256').update(data).digest('hex');
const [taskBytes,lexiconBytes,firstBytes,secondBytes]=await Promise.all([
 bytes(args['--tasks'],8_000_000),bytes(args['--lexicon'],2_000_000),bytes(args['--review-a'],8_000_000),bytes(args['--review-b'],8_000_000)
]);
const lexicon=parseReaderLexicon(utf8(lexiconBytes));
const {tasks,datasetId,origin}=parseAnnotationTasks(utf8(taskBytes),lexicon);
const reviewContext={tasks,datasetId,taskSha256:sha(taskBytes),lexicon};
const first=parseAnnotationReview(utf8(firstBytes),reviewContext);
const second=parseAnnotationReview(utf8(secondBytes),reviewContext);
const {agreed,disagreed,total,agreementRate}=summarizeAnnotationAgreement(tasks,first,second);
const evaluation={development:[],validation:[]};
for(const {task,a,b} of agreed){
 evaluation[task.split].push({
  id:task.id,sourceDocumentId:task.sourceDocumentId,language:task.language,term:task.term,
  context:task.context,origin:task.origin,goldSenseId:a,
  labels:[{reviewer:first.reviewerId,senseId:a},{reviewer:second.reviewerId,senseId:b}],
  provenance:{...task.provenance,annotationReview:'declared-independent-double-review-not-audited'}
 });
}
if(!evaluation.development.length||!evaluation.validation.length)
 throw Error('At least one agreed example is required in each development and validation split');
const documents=new Map(),contexts=new Map();
for(const split of ['development','validation'])for(const row of evaluation[split]){
 const existing=documents.get(row.sourceDocumentId);
 if(existing&&existing!==split)throw Error('Source-document leakage into another split');
 documents.set(row.sourceDocumentId,split);
 const k=row.context.normalize('NFC').toLowerCase().trim();
 const old=contexts.get(k);if(old&&old!==split)throw Error('Duplicate context leakage across splits');
 contexts.set(k,split);
}
const format=rows=>rows.map(row=>JSON.stringify(row)).join('\n')+'\n';
const development=format(evaluation.development),validation=format(evaluation.validation);
const allProvenance=tasks.map(task=>task.provenance);
const sourceSet=new Set(allProvenance.map(x=>x.sourceUrl));
const licenseSet=new Set(allProvenance.map(x=>x.license));
const languages=[...new Set(tasks.map(task=>task.language))].sort();
const manifest={
 schemaVersion:1,datasetId,origin,
 license:licenseSet.size===1?[...licenseSet][0]:'MIXED-REQUIRES-INDEPENDENT-REVIEW',
 attribution:'Source attribution is recorded per passage; independent rights check required',
 sourceUrl:sourceSet.size===1?[...sourceSet][0]:'multiple-sources-see-per-case-provenance',
 rightsReview:'unverified',lexiconId:lexicon.source.id,lexiconVersion:lexicon.source.version,
 requiredLanguages:languages,minCasesPerLanguage:1,validationFrozen:false,
 splitPolicy:'user-assigned-source-document-disjoint; disagreements excluded',
 reviewerIndependence:'self-declared-only-not-authenticated',
 developmentSha256:sha(Buffer.from(development,'utf8')),
 validationSha256:sha(Buffer.from(validation,'utf8')),
 lexiconSha256:sha(lexiconBytes)
};
const report={
 status:'research-collation-only',datasetId,origin,taskDigest:sha(taskBytes),senseInventoryDigest:sha(lexiconBytes),
 reviewers:[first.reviewerId,second.reviewerId],total,agreementRate,
 agreed:agreed.length,disagreed:disagreed.length,
 development: evaluation.development.length,validation:evaluation.validation.length,
 languages,rightsReview:'unverified',
 warning:'Agreement from two declared reviewer IDs is not proof of independent human annotation. Disagreements are excluded and require separate blind adjudication; validation is not frozen.'
};
const disagreementTasks=tasks.filter(task=>disagreed.some(item=>item.taskId===task.id));
const adjudicationTaskText=disagreementTasks.length?format(disagreementTasks):'';
let adjudicationReport=null;
if(args['--adjudicator']){
 if(!disagreementTasks.length)throw Error('No disagreements require adjudication');
 const thirdBytes=await bytes(args['--adjudicator'],8_000_000);
 const third=parseAnnotationReview(utf8(thirdBytes),{tasks:disagreementTasks,datasetId,
  taskSha256:sha(Buffer.from(adjudicationTaskText,'utf8')),lexicon});
 if(third.reviewerId===first.reviewerId||third.reviewerId===second.reviewerId)
  throw Error('Adjudicator ID must differ from both first-pass reviewers');
 adjudicationReport={
  status:'separate-adjudication-review-not-exported-as-consensus',reviewerId:third.reviewerId,
  warning:'A third reviewer may resolve disagreements, but disagreement cases remain excluded from V0.16 independent-consensus exports.',
  decisions:disagreementTasks.map(task=>({id:task.id,sourceDocumentId:task.sourceDocumentId,
   term:task.term,first:first.decisions.get(task.id).senseId,
   second:second.decisions.get(task.id).senseId,
   adjudicated:third.decisions.get(task.id).senseId,note:third.decisions.get(task.id).note}))
 };
}
const folder=resolve(args['--output']);
await mkdir(folder); // Deliberately refuse overwrite; previous annotation outputs are immutable.
await Promise.all([
 writeFile(join(folder,'development.jsonl'),development),
 writeFile(join(folder,'validation.jsonl'),validation),
 writeFile(join(folder,'manifest.json'),JSON.stringify(manifest,null,2)+'\n'),
 writeFile(join(folder,'review-report.json'),JSON.stringify(report,null,2)+'\n'),
 writeFile(join(folder,'disagreements.json'),JSON.stringify(disagreed,null,2)+'\n'),
 writeFile(join(folder,'adjudication-tasks.jsonl'),adjudicationTaskText),
 ...(adjudicationReport?[writeFile(join(folder,'adjudication-report.json'),JSON.stringify(adjudicationReport,null,2)+'\n')]:[])
]);
console.log(JSON.stringify(report));
