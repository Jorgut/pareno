#!/usr/bin/env node
// Offline private intake: does not fetch documents, grant a license, freeze a split or create gold labels.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {parseReaderLexicon} from '../examples/reader-import/reader-lexicon.js';
import {parseCorpusCandidates,assignCorpusSplits,candidateReport} from './reader-corpus-intake-core.mjs';
const args=Object.create(null);
for(let i=2;i<process.argv.length;i+=2){
 const flag=process.argv[i],value=process.argv[i+1];
 if(!['--candidates','--lexicon','--output','--mode','--split-seed'].includes(flag)||!value||value.startsWith('--')||args[flag])
  throw Error('Invalid or duplicate argument: '+flag);
 args[flag]=value;
}
if(['--candidates','--lexicon','--output','--mode'].some(k=>!args[k])||
   !['smoke','intake'].includes(args['--mode']))throw Error('Usage: --candidates INPUT.jsonl --lexicon SENSES.json --output NEW_DIRECTORY --mode smoke|intake [--split-seed STRING]');
const bytes=async(path,max)=>{
 const data=await readFile(path);
 if(!data.length||data.length>max)throw Error('Missing/oversized local input file');
 return data;
};
const utf8=data=>new TextDecoder('utf-8',{fatal:true}).decode(data);
const sha=data=>createHash('sha256').update(data).digest('hex');
const [sourceBytes,lexiconBytes]=await Promise.all([
 bytes(args['--candidates'],8_000_000),bytes(args['--lexicon'],2_000_000)
]);
const lexicon=parseReaderLexicon(utf8(lexiconBytes));
const parsed=parseCorpusCandidates(utf8(sourceBytes),lexicon,{mode:args['--mode']});
const intake=assignCorpusSplits(parsed,{seed:args['--split-seed']??'pareno-v018-locked-2026'});
const report=candidateReport(intake,sha(sourceBytes),sha(lexiconBytes));
const taskText=intake.tasks.map(x=>JSON.stringify(x)).join('\n')+'\n';
const folder=resolve(args['--output']);
await mkdir(folder); // Fails if folder already exists. No accidental overwrite of prior evidence.
await writeFile(join(folder,'blind-tasks.jsonl'),taskText,{mode:0o600});
await writeFile(join(folder,'intake-report.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
await writeFile(join(folder,'TASKS_ARE_PRIVATE.txt'),
 'Review source rights independently. Blind tasks include source excerpts and may contain unrecognized personal data. Never commit or distribute these files without approved consent, access controls and retention rules.\n',{mode:0o600});
console.log(JSON.stringify({status:report.status,sourceDocumentCount:report.sourceDocumentCount,
 tasks:report.taskCount,languageCounts:report.languageCounts,
 blindTasksSha256:sha(Buffer.from(taskText)),output:folder}));
