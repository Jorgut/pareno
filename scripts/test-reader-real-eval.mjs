import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

const root=resolve('.'),tmp=await mkdtemp(join(tmpdir(),'pareno-reader-v016-'));
const source='tests/fixtures/';
const fixtures={
 manifest:source+'reader-eval-v016-manifest.json',
 development:source+'reader-eval-v016-development.jsonl',
 validation:source+'reader-eval-v016-validation.jsonl',
 lexicon:source+'reader-sense-synthetic-pack.json'
};
const run=(changes={},mode='smoke')=>{
 const args=[join(root,'scripts/evaluate-reader-v016.mjs'),
  '--manifest',changes.manifest||fixtures.manifest,
  '--development',changes.development||fixtures.development,
  '--validation',changes.validation||fixtures.validation,
  '--lexicon',changes.lexicon||fixtures.lexicon,
  '--output',join(tmp,'output'),
  '--mode',mode];
 return spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:2_000_000});
};
try{
 const good=run();assert.equal(good.status,0,'Smoke failed: '+good.stderr);
 const report=JSON.parse(await readFile(join(tmp,'output/report.json'),'utf8'));
 assert.equal(report.status,'pipeline-smoke-only');
 assert.equal(report.developmentRows,3);
 assert.equal(report.summary.total,20);
 assert.equal(report.summary.answered,12);
 assert.equal(report.summary.correct,12);
 assert.equal(report.summary.abstained,8);
 assert.equal(report.summary.wrong,0);
 assert.equal(report.summary.coverage,0.6);
 assert.equal(report.summary.selectivePrecision,1);
 assert.equal(report.languages.en.total,20);
 assert.ok(/^[a-f0-9]{64}$/.test(report.integrity.validation));
 assert.equal(report.cases.length,20);
 assert.ok(report.cases.every(row=>!('context' in row)),'No raw paragraph copies should be included in report');
 const denied=run({},'release');
 assert.notEqual(denied.status,0,'Synthetic set must never pass release gate');
 assert.match(denied.stderr,/Release blocked: synthetic data/);
 const dev=(await readFile(fixtures.development,'utf8')).trim().split('\n').map(x=>JSON.parse(x));
 const val=(await readFile(fixtures.validation,'utf8')).trim().split('\n').map(x=>JSON.parse(x));
 val[0].sourceDocumentId=dev[0].sourceDocumentId;
 const leaked=join(tmp,'leaked.jsonl');await writeFile(leaked,val.map(x=>JSON.stringify(x)).join('\n')+'\n');
 const leakCheck=run({validation:leaked});
 assert.notEqual(leakCheck.status,0);
 assert.match(leakCheck.stderr,/source-document leakage/);
 val[0].sourceDocumentId='synthetic-validation-document-001';
 val[0].labels[1].senseId='wrong-sense';
 const disagree=join(tmp,'disagree.jsonl');await writeFile(disagree,val.map(x=>JSON.stringify(x)).join('\n')+'\n');
 const disagreeCheck=run({validation:disagree});assert.notEqual(disagreeCheck.status,0);
 assert.match(disagreeCheck.stderr,/independent agreement/);
 val[0].labels[1].senseId=val[0].goldSenseId;
 val[0].goldSenseId='nonexistent-sense';
 val[0].labels[0].senseId='nonexistent-sense';val[0].labels[1].senseId='nonexistent-sense';
 const misaligned=join(tmp,'misaligned.jsonl');await writeFile(misaligned,val.map(x=>JSON.stringify(x)).join('\n')+'\n');
 const badInventory=run({validation:misaligned});assert.notEqual(badInventory.status,0);
 assert.match(badInventory.stderr,/gold sense not present/);
 await mkdir(join(root,'reader-captures/v016'),{recursive:true});
 await writeFile(join(root,'reader-captures/v016/smoke-report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({status:'passed',smokeCases:report.summary.total,answered:report.summary.answered,
  abstained:report.summary.abstained,denials:['synthetic-as-release','split-leakage','label-disagreement','sense-inventory-mismatch']}));
} finally {await rm(tmp,{recursive:true,force:true});}
