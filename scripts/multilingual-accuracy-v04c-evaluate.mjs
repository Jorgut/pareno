import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {hybrid} from '../website/public/lab/multilingual/accuracy-v04c.mjs';
import {detectText} from '../website/public/lab/multilingual/language.mjs';
import {statistical} from '../website/public/lab/multilingual/engine.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const [manifestPath,mode='development']=process.argv.slice(2);
if(!manifestPath||!['development','validation'].includes(mode))throw Error('Usage: node script manifest.json development|validation');
const m=JSON.parse(await readFile(manifestPath,'utf8'));
const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(m.split!==mode||!Array.isArray(m.sources)||!m.sources.length)throw Error('Invalid split manifest');
if(mode==='validation'&&(m.frozenCommit!==commit||m.independentReview!==true||!m.developmentManifest))throw Error('Validation requires frozen candidate and independent review');
const groups=new Set(),hashes=new Set();
if(m.developmentManifest){
 const dev=JSON.parse(await readFile(m.developmentManifest,'utf8'));
 if(dev.split!=='development')throw Error('Invalid development manifest');
 for(const s of dev.sources){const b=await readFile(s.path);if(sha(b)!==s.sha256)throw Error('Development digest mismatch');for(const line of b.toString('utf8').trim().split('\n')){const r=JSON.parse(line);groups.add(r.group);hashes.add(sha(r.text.normalize('NFKC').trim().toLowerCase()));}}
}
const records=[],ids=new Set();
for(const s of m.sources){
 if(!s.license||!s.origin||!s.sha256)throw Error('Missing source provenance');
 const b=await readFile(s.path);if(sha(b)!==s.sha256)throw Error('Source digest mismatch');
 for(const line of b.toString('utf8').trim().split('\n')){
  const r=JSON.parse(line);
  if(!r.id||!r.group||typeof r.text!=='string'||!r.text.trim()||!r.expected||ids.has(r.id))throw Error('Invalid or duplicate record');
  if(groups.has(r.group)||hashes.has(sha(r.text.normalize('NFKC').trim().toLowerCase())))throw Error('Cross-split leakage');
  ids.add(r.id);records.push(r);
 }
}
if(!records.length)throw Error('Empty evaluation');
const {francAll}=await import('../website/public/lab/multilingual/generated/franc.mjs');
const results={};
for(const [name,predict] of Object.entries({rule:detectText,statistical:t=>statistical(t,francAll),hybrid:t=>hybrid(t,{francAll})})){
 const rows={};
 for(const r of records){
  const bucket=r.expected+'|'+([...r.text].filter(c=>/\p{L}/u.test(c)).length<12?'short':'long');
  const a=rows[bucket]??={n:0,correct:0,accepted:0,acceptedCorrect:0,confusion:{}};
  const p=predict(r.text).language??'unknown';
  a.n++;a.correct+=Number(p===r.expected);a.accepted+=Number(p!=='unknown');a.acceptedCorrect+=Number(p!=='unknown'&&p===r.expected);a.confusion[p]=(a.confusion[p]??0)+1;
 }
 for(const a of Object.values(rows)){a.accuracy=a.correct/a.n;a.coverage=a.accepted/a.n;a.selectivePrecision=a.accepted?a.acceptedCorrect/a.accepted:null;}
 results[name]=rows;
}
console.log(JSON.stringify({mode,commit,n:records.length,scope:'aggregate single-label evaluation; no calibration or release certification',results},null,2));
