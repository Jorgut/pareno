import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {parseReaderLexicon} from '../examples/reader-import/reader-lexicon.js';
import {parseAnnotationTasks,parseAnnotationReview,summarizeAnnotationAgreement} from '../examples/reader-annotation/annotation-core.js';

const root=resolve('.'),tmp=await mkdtemp(join(tmpdir(),'pareno-reader-v017-'));
const sha=data=>createHash('sha256').update(data).digest('hex');
const write=async(file,value)=>{await writeFile(file,typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');return file;};
const exec=(name,args)=>spawnSync(process.execPath,[join(root,name),...args],{encoding:'utf8',maxBuffer:2_000_000});
try{
 const lexicon={
  schemaVersion:1,
  source:{id:'original-v017-synthetic-inventory',version:'0.1',license:'CC0-1.0',attribution:'Original PARENO tests',sourceLanguage:'en',supportLanguage:'zh-Hans'},
  entries:[
   {form:'bank',senseId:'finance',definition:'A bank holds money.'},
   {form:'bank',senseId:'river',definition:'The edge of a river.'},
   {form:'行',senseId:'walk',definition:'To walk or travel.'},
   {form:'行',senseId:'business',definition:'An industry or trade.'}
  ]
 };
 const provenance={sourceUrl:'urn:pareno:synthetic-v017',license:'CC0-1.0'};
 const cases=[
  ['en-1','en','bank','The bank approved an account.','development','finance'],
  ['zh-1','zh-Hans','行','我们沿着这条路行走。','development','walk'],
  ['en-2','en','bank','The bank was next to the river.','validation','river'],
  ['zh-2','zh-Hans','行','这是一个新兴行业的研究。','validation','business'],
  ['en-3','en','bank','The bank stood nearby.','validation',null],
  ['zh-3','zh-Hans','行','这个行字有多种含义。','development',null]
 ];
 const tasks=cases.map(([id,language,term,context,split])=>
  ({id,datasetId:'original-v017-synthetic-multilingual',sourceDocumentId:'source-'+id,language,term,context,split,origin:'synthetic',provenance}));
 const taskSource=tasks.map(x=>JSON.stringify(x)).join('\n')+'\n';
 const parsedLexicon=parseReaderLexicon(JSON.stringify(lexicon));
 const parsed=parseAnnotationTasks(taskSource,parsedLexicon);
 assert.equal(parsed.tasks.length,6);
 assert.equal(parsed.origin,'synthetic');
 const tempPath=await write(join(tmp,'tasks.jsonl'),taskSource);
 const lexPath=await write(join(tmp,'lexicon.json'),lexicon);
 const digest=sha(Buffer.from(taskSource));
 const labelsA=cases.map(([id,,,,,label])=>({id,senseId:label,note:'Independent synthetic fixture'}));
 const labelsB=cases.map(([id,,,,,label])=>({id,senseId:id==='en-3'?'finance':id==='zh-3'?'business':label}));
 const first={schemaVersion:1,datasetId:parsed.datasetId,taskSha256:digest,reviewerId:'fixture-reviewer-A',decisions:labelsA};
 const second={...first,reviewerId:'fixture-reviewer-B',decisions:labelsB};
 const aFile=await write(join(tmp,'review-a.json'),first),bFile=await write(join(tmp,'review-b.json'),second);
 const parsedA=parseAnnotationReview(JSON.stringify(first),{tasks:parsed.tasks,datasetId:parsed.datasetId,taskSha256:digest,lexicon:parsedLexicon});
 const parsedB=parseAnnotationReview(JSON.stringify(second),{tasks:parsed.tasks,datasetId:parsed.datasetId,taskSha256:digest,lexicon:parsedLexicon});
 const agreement=summarizeAnnotationAgreement(parsed.tasks,parsedA,parsedB);
 assert.equal(agreement.agreed.length,4);assert.equal(agreement.disagreed.length,2);
 const base=['--tasks',tempPath,'--lexicon',lexPath,'--review-a',aFile,'--review-b',bFile];
 const out=join(tmp,'compiled');
 const good=exec('scripts/compile-reader-annotations.mjs',[...base,'--output',out]);
 assert.equal(good.status,0,'Compiler failed: '+good.stderr);
 const report=JSON.parse(await readFile(join(out,'review-report.json'),'utf8'));
 assert.equal(report.agreed,4);assert.equal(report.disagreed,2);
 assert.equal(report.development,2);assert.equal(report.validation,2);
 assert.equal(report.agreementRate,0.6667);
 const manifest=JSON.parse(await readFile(join(out,'manifest.json'),'utf8'));
 assert.equal(manifest.validationFrozen,false);
 assert.equal(manifest.rightsReview,'unverified');
 assert.deepEqual(manifest.requiredLanguages,['en','zh-Hans']);
 const dev=(await readFile(join(out,'development.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);
 const val=(await readFile(join(out,'validation.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);
 assert.deepEqual(dev.map(x=>x.id).sort(),['en-1','zh-1']);
 assert.deepEqual(val.map(x=>x.id).sort(),['en-2','zh-2']);
 assert.ok([...dev,...val].every(x=>x.labels[0].senseId===x.labels[1].senseId));
 assert.ok([...dev,...val].every(x=>x.provenance.annotationReview==='declared-independent-double-review-not-audited'));
 const conflicts=(await readFile(join(out,'adjudication-tasks.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);
 assert.deepEqual(conflicts.map(x=>x.id),['en-3','zh-3']);
 assert.ok(![...dev,...val].some(x=>['en-3','zh-3'].includes(x.id)));
 const evaluator=exec('scripts/evaluate-reader-v016.mjs',['--manifest',join(out,'manifest.json'),
  '--development',join(out,'development.jsonl'),'--validation',join(out,'validation.jsonl'),
  '--lexicon',lexPath,'--output',join(tmp,'eval'),'--mode','smoke']);
 assert.equal(evaluator.status,0,'V0.16 pipeline must accept reviewed V0.17 exports: '+evaluator.stderr);
 const evalData=JSON.parse(await readFile(join(tmp,'eval','report.json'),'utf8'));
 assert.equal(evalData.status,'pipeline-smoke-only');assert.equal(evalData.summary.total,2);
 const release=exec('scripts/evaluate-reader-v016.mjs',['--manifest',join(out,'manifest.json'),
  '--development',join(out,'development.jsonl'),'--validation',join(out,'validation.jsonl'),
  '--lexicon',lexPath,'--output',join(tmp,'release'),'--mode','release']);
 assert.notEqual(release.status,0,'Synthetic reviewer file must fail release mode');
 const conflictText=await readFile(join(out,'adjudication-tasks.jsonl'),'utf8');
 const third={
  schemaVersion:1,datasetId:parsed.datasetId,taskSha256:sha(Buffer.from(conflictText)),
  reviewerId:'fixture-adjudicator-C',decisions:[{id:'en-3',senseId:null,note:'Cannot determine'},{id:'zh-3',senseId:null,note:'Insufficient context'}]
 };
 const thirdFile=await write(join(tmp,'third.json'),third);
 const secondOut=join(tmp,'with-adjudication');
 const adjudicated=exec('scripts/compile-reader-annotations.mjs',[...base,'--adjudicator',thirdFile,'--output',secondOut]);
 assert.equal(adjudicated.status,0,'Adjudicator evidence failed: '+adjudicated.stderr);
 const thirdResult=JSON.parse(await readFile(join(secondOut,'adjudication-report.json'),'utf8'));
 assert.equal(thirdResult.decisions.length,2);
 assert.equal(thirdResult.status,'separate-adjudication-review-not-exported-as-consensus');
 assert.equal(await readFile(join(secondOut,'validation.jsonl'),'utf8'),await readFile(join(out,'validation.jsonl'),'utf8'));
 const stale=await write(join(tmp,'stale.json'),{...first,taskSha256:'0'.repeat(64)});
 const staleCheck=exec('scripts/compile-reader-annotations.mjs',['--tasks',tempPath,'--lexicon',lexPath,'--review-a',stale,
  '--review-b',bFile,'--output',join(tmp,'stale-out')]);
 assert.notEqual(staleCheck.status,0);assert.match(staleCheck.stderr,/task digest mismatch/);
 const sameId=await write(join(tmp,'same-id.json'),{...second,reviewerId:first.reviewerId});
 const sameIdCheck=exec('scripts/compile-reader-annotations.mjs',['--tasks',tempPath,'--lexicon',lexPath,
  '--review-a',aFile,'--review-b',sameId,'--output',join(tmp,'same-out')]);
 assert.notEqual(sameIdCheck.status,0);assert.match(sameIdCheck.stderr,/distinct declared IDs/);
 const wrong=await write(join(tmp,'wrong.json'),{...first,decisions:[{...first.decisions[0],senseId:'invented'},...first.decisions.slice(1)]});
 const invalidSense=exec('scripts/compile-reader-annotations.mjs',['--tasks',tempPath,'--lexicon',lexPath,
  '--review-a',wrong,'--review-b',bFile,'--output',join(tmp,'wrong-out')]);
 assert.notEqual(invalidSense.status,0);assert.match(invalidSense.stderr,/unknown sense ID/);
 const overwrite=exec('scripts/compile-reader-annotations.mjs',[...base,'--output',out]);
 assert.notEqual(overwrite.status,0,'Compiler must not overwrite existing review outputs');
 const crossed=[...tasks];crossed[2]={...tasks[2],sourceDocumentId:tasks[0].sourceDocumentId};
 assert.throws(()=>parseAnnotationTasks(crossed.map(x=>JSON.stringify(x)).join('\n')+'\n',parsedLexicon),/Source document assigned across/);
 const leaked=[{...tasks[0],goldSenseId:'finance'},...tasks.slice(1)].map(JSON.stringify).join('\n')+'\n';
 assert.throws(()=>parseAnnotationTasks(leaked,parsedLexicon),/answer leakage/);
 await mkdir(join(root,'reader-captures/v017'),{recursive:true});
 const smoke={status:'passed-synthetic-only',totalTasks:report.total,agreed:report.agreed,disagreements:report.disagreed,
  reviewOutput:report.status,releaseGate:'synthetic refused',languages:manifest.requiredLanguages,
  checks:['blind tasks','reviewer identity distinct','all decisions required','known Reader sense IDs','digest pin',
   'adjudication separate','V0.16 JSONL compatibility','no overwrite','no gold label leakage']};
 await writeFile(join(root,'reader-captures/v017/annotation-smoke-report.json'),JSON.stringify(smoke,null,2)+'\n');
 console.log(JSON.stringify(smoke));
}finally{await rm(tmp,{recursive:true,force:true});}
