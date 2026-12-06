// Offline evaluation harness. Human-labelled input is supplied locally, never uploaded.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {lookupDomain,DOMAINS} from '../website/public/lab/multilingual/domain-lexicon-v04d.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const normalize=x=>x.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ');
const fingerprint=r=>sha(JSON.stringify([r.locale,normalize(r.term),normalize(r.context)]));
export function evaluateLexical({manifest,records,development,commit,lookup=lookupDomain}){
 if(manifest?.split!=='validation'||manifest.frozenCommit!==commit||manifest.reviewStatus!=='independently-reviewed'||!nonempty(manifest.reviewerRef)||!nonempty(manifest.reviewDate)||!nonempty(manifest.license)||!nonempty(manifest.origin))throw Error('Independent review and frozen candidate required');
 if(!Array.isArray(records)||!records.length||!Array.isArray(development)||!development.length)throw Error('Both validation and development records required');
 const groups=new Set(development.map(r=>r.group)),fingerprints=new Set(development.map(fingerprint)),ids=new Set(),seen=new Set(),buckets={};
 for(const r of records){
  if(!nonempty(r.id)||ids.has(r.id)||!nonempty(r.group)||!nonempty(r.context)||!nonempty(r.term)||!['en','zh-Hans'].includes(r.locale)||!DOMAINS.includes(r.domain)||!Array.isArray(r.expectedIds)||!r.expectedIds.every(nonempty)||new Set(r.expectedIds).size!==r.expectedIds.length)throw Error('Invalid gold record');
  const fp=fingerprint(r);if(groups.has(r.group)||fingerprints.has(fp)||seen.has(fp))throw Error('Split leakage or duplicate query');
  ids.add(r.id);seen.add(fp);
  // Candidate retrieval only: no automatic context ranking, and no context accuracy claim.
  const predicted=new Set(lookup({term:r.term,locale:r.locale,domain:r.domain}).map(x=>x.id)),gold=new Set(r.expectedIds);
  const hit=[...gold].filter(x=>predicted.has(x)).length;
  const b=buckets[r.domain]??={n:0,positiveQueries:0,negativeQueries:0,exact:0,truePositive:0,predicted:0,expected:0,falsePositiveQueries:0};
  b.n++;b.positiveQueries+=Number(gold.size>0);b.negativeQueries+=Number(gold.size===0);
  b.exact+=Number(hit===gold.size&&hit===predicted.size);b.truePositive+=hit;b.predicted+=predicted.size;b.expected+=gold.size;b.falsePositiveQueries+=Number(!gold.size&&predicted.size>0);
 }
 for(const b of Object.values(buckets)){b.exactRate=b.exact/b.n;b.precision=b.predicted?b.truePositive/b.predicted:null;b.recall=b.expected?b.truePositive/b.expected:null;b.negativeFalsePositiveRate=b.negativeQueries?b.falsePositiveQueries/b.negativeQueries:null}
 const gates=DOMAINS.map(domain=>{const b=buckets[domain];return {domain,pass:!!b&&b.positiveQueries>=30&&b.negativeQueries>=10&&b.precision>=.95&&b.recall>=.90&&b.negativeFalsePositiveRate<=.05}});
 return {scope:'Exact professional candidate retrieval; not WSD, language proficiency, or device validation',commit,n:records.length,buckets,gates,proposedRetrievalGatePassed:gates.every(g=>g.pass),releaseApproved:false};
}
export function deviceGate(records){
 if(!Array.isArray(records))throw Error('Invalid device observations');
 const required=['macos-safari','ios-safari','ipados-safari','windows-chrome','android-chrome'];
 const valid=records.filter(r=>required.includes(r?.target)&&r.physicalDevice===true&&r.observedByHuman===true&&r.consent===true&&nonempty(r.osVersion)&&nonempty(r.browserVersion)&&nonempty(r.evidenceRef)&&nonempty(r.date)&&r.dictionary==='pass'&&r.layout==='pass'&&r.persistence==='pass'&&r.sourcePreserved==='pass');
 return {required,observed:[...new Set(valid.map(r=>r.target))],missing:required.filter(t=>!valid.some(r=>r.target===t)),physicalDeviceGatePassed:required.every(t=>valid.some(r=>r.target===t)),audioCertified:false,releaseApproved:false};
}
async function main(){
 const [manifestPath]=process.argv.slice(2);if(!manifestPath)throw Error('Supply a local validation manifest');
 const m=JSON.parse(await readFile(manifestPath,'utf8'));
 async function readRows(source){if(!nonempty(source?.path)||!/^[a-f0-9]{64}$/.test(source.sha256))throw Error('Missing source digest');const raw=await readFile(source.path);if(sha(raw)!==source.sha256)throw Error('Source digest mismatch');return JSON.parse(raw.toString('utf8'))}
 const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const report=evaluateLexical({manifest:m,records:await readRows(m.validation),development:await readRows(m.development),commit});
 console.log(JSON.stringify(report,null,2));if(!report.proposedRetrievalGatePassed)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
