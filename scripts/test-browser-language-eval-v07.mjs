// Original synthetic controlled examples. Review IDs are synthetic test attestations, not humans.
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {sha} from './browser-language-eval-v07.mjs';
const rows=[
 ['architecture','Building design architecture uses facade materials.',['architecture'],[{term:'architecture',meaning:'建筑学'}]],
 ['software','Software system architecture includes database modules.',['architecture'],[{term:'architecture',meaning:'架构'}]],
 ['finance','Equity matters.',['equity'],[{term:'equity',meaning:null}]],
 ['hci','Checkout friction creates workflow obstacles.',['friction'],[{term:'friction',meaning:'阻碍'}]],
 ['academic','Evaluating hypotheses requires adjudication.',['evaluate','hypothesis','adjudication'],[]],
 ['general','The sun is up. We go to the park.',[],[]]
];
const blind={schema:1,origin:'synthetic',datasetId:'original-browser-smoke-v07',cases:rows.map(([domain,text],i)=>({id:'case-'+i,documentId:'synthetic-'+i,split:'validation',domain,text}))};
const raw=JSON.stringify(blind);
const gold={blindDigest:sha(raw),labels:rows.map((r,i)=>({id:'case-'+i,expected:r[2],contexts:r[3],reviewers:['synthetic-reviewer-a','synthetic-reviewer-b'],consensus:true}))};
const tmp=await mkdtemp(join(tmpdir(),'pareno-eval-'));
try{
 const [b,g,p,o]=['blind.json','gold.json','predictions.json','report.json'].map(n=>join(tmp,n));
 await writeFile(b,raw,{mode:0o600});await writeFile(g,JSON.stringify(gold),{mode:0o600});
 for(const [script,args] of [['run-browser-language-eval-v07.mjs',[b,p]],['score-browser-language-eval-v07.mjs',[b,g,p,o]]])console.log(execFileSync(process.execPath,['scripts/'+script,...args],{encoding:'utf8'}));
 const report=JSON.parse(await readFile(o,'utf8'));
 assert.equal(report.origin,'synthetic');assert.equal(report.validationCases,6);assert.equal(report.releaseAccepted,false);assert.equal(report.numericalGatesPassed,false);
 assert.equal(report.metrics.restorationRate,1);assert.ok(report.counts.fn>=1,'Uncovered adjudication must remain visible in score');
 console.log('P07.6 actual bundle evaluation smoke completed; not independent accuracy.');
}finally{await rm(tmp,{recursive:true,force:true})}
