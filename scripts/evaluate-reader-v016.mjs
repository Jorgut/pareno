#!/usr/bin/env node
/**
 * Reader V0.16: read-only, offline sense-evidence validation.
 * No downloads, external datasets, training or release-green defaults.
 */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {parseReaderLexicon,lookupReaderLexicon} from '../examples/reader-import/reader-lexicon.js';
import {assessSenseEvidence} from '../examples/reader-import/reader-sense-evidence.js';

const opts=Object.create(null);
for(let i=2;i<process.argv.length;i+=2){
 const flag=process.argv[i],value=process.argv[i+1];
 if(!['--manifest','--development','--validation','--lexicon','--output','--mode'].includes(flag)||
    !value||value.startsWith('--')||opts[flag])throw Error('Invalid argument: '+flag);
 opts[flag]=value;
}
for(const key of ['--manifest','--development','--validation','--lexicon','--output','--mode']){
 if(!opts[key])throw Error('Missing required argument '+key);
}
if(!['smoke','release'].includes(opts['--mode']))throw Error('Mode must be smoke or release');
const mode=opts['--mode'];
const boundedFile=async(path,max=8_000_000)=>{
 const bytes=await readFile(path);
 if(!bytes.length||bytes.length>max)throw Error('Empty or oversized input');
 return {text:new TextDecoder('utf-8',{fatal:true}).decode(bytes),digest:createHash('sha256').update(bytes).digest('hex')};
};
const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const string=(value,max=200)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
const manifestBytes=await boundedFile(opts['--manifest'],100000);
const manifest=JSON.parse(manifestBytes.text);
if(!object(manifest)||manifest.schemaVersion!==1||!string(manifest.datasetId,120)||
   !['synthetic','natural'].includes(manifest.origin)||!string(manifest.license,80)||
   !string(manifest.attribution,500)||!string(manifest.sourceUrl,600)||
   !string(manifest.lexiconId,100)||!string(manifest.lexiconVersion,100)||
   !Array.isArray(manifest.requiredLanguages)||!manifest.requiredLanguages.length||
   manifest.requiredLanguages.length>12||manifest.requiredLanguages.some(x=>!string(x,30))||
   !Number.isSafeInteger(manifest.minCasesPerLanguage)||manifest.minCasesPerLanguage<1||
   manifest.minCasesPerLanguage>100000)
 throw Error('Invalid evaluation manifest');
if(mode==='release'){
 if(manifest.origin!=='natural')throw Error('Release blocked: synthetic data cannot certify real-language use');
 if(!['CC0-1.0','CC-BY-4.0','PDM-1.0'].includes(manifest.license)||
    manifest.rightsReview!=='approved-for-commercial-evaluation')
  throw Error('Release blocked: source permissions and commercial evaluation rights unverified');
 if(manifest.minCasesPerLanguage<100)throw Error('Release blocked: each target language requires at least 100 independently labeled cases');
 if(manifest.requiredLanguages.length<2)throw Error('Release blocked: at least two target languages required');
 if(manifest.validationFrozen!==true)throw Error('Release blocked: validation data must be frozen');
}
const packBytes=await boundedFile(opts['--lexicon'],2_000_000);
const pack=parseReaderLexicon(packBytes.text);
if(pack.source.id!==manifest.lexiconId||pack.source.version!==manifest.lexiconVersion)
 throw Error('Lexicon version and label inventory do not match manifest');
const devBytes=await boundedFile(opts['--development']);
const valBytes=await boundedFile(opts['--validation']);
if(mode==='release' && (manifest.developmentSha256!==devBytes.digest ||
    manifest.validationSha256!==valBytes.digest || manifest.lexiconSha256!==packBytes.digest))
 throw Error('Release blocked: frozen development, validation and lexicon SHA-256 must match');
function parseRows(input,split){
 const rows=input.text.trim().split(/\r?\n/);
 if(rows.length>50000)throw Error('Too many examples');
 const result=[],ids=new Set();
 for(let i=0;i<rows.length;i++){
  let row;
  try{row=JSON.parse(rows[i]);}catch{throw Error(split+' row '+(i+1)+': malformed JSONL');}
  if(!object(row)||!string(row.id,120)||ids.has(row.id)||
     !string(row.sourceDocumentId,120)||!string(row.language,30)||
     !string(row.term,100)||!string(row.context,4000)||
     !['synthetic','natural'].includes(row.origin)||
     row.origin!==manifest.origin||!object(row.provenance)||
     !string(row.provenance.sourceUrl,600)||!string(row.provenance.license,80)||
     !Array.isArray(row.labels)||row.labels.length!==2||
     !row.labels.every(x=>object(x)&&string(x.reviewer,80)&&('senseId' in x) &&
       (x.senseId===null||string(x.senseId,100)))||
     row.labels[0].reviewer===row.labels[1].reviewer||
     row.labels[0].senseId!==row.labels[1].senseId||
     !('goldSenseId' in row)||
     row.goldSenseId!==row.labels[0].senseId)
   throw Error(split+' row '+(i+1)+': missing provenance, independent agreement or valid labels');
  if(!manifest.requiredLanguages.includes(row.language))throw Error('Unsupported language '+row.language);
  if(mode==='release' && (!row.provenance.sourceUrl.startsWith('https://') ||
      !['CC0-1.0','CC-BY-4.0','PDM-1.0'].includes(row.provenance.license) ||
      row.provenance.rightsReview!=='approved-for-commercial-evaluation' ||
      row.provenance.annotationReview!=='independently-double-reviewed'))
    throw Error('Release blocked: example provenance or reviewer evidence is incomplete');
  if(ids.has(row.id))throw Error('Duplicate example');ids.add(row.id);
  const senses=lookupReaderLexicon(pack,row.term);
  if(row.goldSenseId!==null&&!senses.some(s=>s.senseId===row.goldSenseId))
    throw Error(split+' row '+(i+1)+': gold sense not present in declared lexicon');
  result.push(row);
 }
 return result;
}
const development=parseRows(devBytes,'development');
const validation=parseRows(valBytes,'validation');
const docIds=new Set(development.map(x=>x.sourceDocumentId));
const contexts=new Set(development.map(x=>createHash('sha256').update(x.context.normalize('NFC').trim().toLowerCase()).digest('hex')));
for(const row of validation){
 if(docIds.has(row.sourceDocumentId))throw Error('Development/validation source-document leakage');
 if(contexts.has(createHash('sha256').update(row.context.normalize('NFC').trim().toLowerCase()).digest('hex')))
  throw Error('Development/validation context leakage');
}
const ids=new Set(development.map(x=>x.id));
for(const row of validation)if(ids.has(row.id))throw Error('Development/validation ID leakage');
const tally=()=>({total:0,answered:0,correct:0,wrong:0,abstained:0,abstainGoldAmbiguous:0,abstainGoldKnown:0,wrongOnGoldAmbiguous:0,notInPack:0});
const all=tally(),languages=Object.fromEntries(manifest.requiredLanguages.map(l=>[l,tally()])),cases=[];
for(const row of validation){
 const stats=[all,languages[row.language]];
 const candidates=lookupReaderLexicon(pack,row.term);
 const outcome=assessSenseEvidence(candidates,row.context,row.term);
 const predicted=outcome.status==='evidence-present'?outcome.suggestedSenseId:null;
 for(const t of stats){
  t.total++;
  if(!candidates.length)t.notInPack++;
  if(predicted===null){
   t.abstained++;
   if(row.goldSenseId===null)t.abstainGoldAmbiguous++;
   else t.abstainGoldKnown++;
  }else{
   t.answered++;
   if(predicted===row.goldSenseId)t.correct++;
   else t.wrong++;
   if(row.goldSenseId===null)t.wrongOnGoldAmbiguous++;
  }
 }
 cases.push({id:row.id,language:row.language,target:row.term,
  goldSenseId:row.goldSenseId,predictedSenseId:predicted,status:outcome.status,
  reason:outcome.reason,matchedCues:outcome.candidates?.map(c=>({senseId:c.senseId,cues:c.matchedCues}))||[]});
}
const completed=t=>({...t,selectivePrecision:t.answered?Number((t.correct/t.answered).toFixed(4)):null,
 coverage:t.total?Number((t.answered/t.total).toFixed(4)):0,
 abstentionRate:t.total?Number((t.abstained/t.total).toFixed(4)):0});
const breakdown=Object.fromEntries(Object.entries(languages).map(([l,t])=>[l,completed(t)]));
const minCounts=Object.entries(breakdown).every(([l,t])=>t.total>=manifest.minCasesPerLanguage);
const thresholds=Object.entries(breakdown).every(([l,t])=>
 t.total>=manifest.minCasesPerLanguage&&t.answered>0&&t.coverage>=0.5&&t.selectivePrecision>=0.95&&t.wrongOnGoldAmbiguous===0);
const passed=mode==='release'&&thresholds&&minCounts;
const report={schemaVersion:1,mode,status:mode==='smoke'?'pipeline-smoke-only':passed?'release-metrics-passed':'release-metrics-failed',
 notice:'Offline user-supplied self-attested annotations; no authentication of licenses, source text or human reviewer identities',
 datasetId:manifest.datasetId,origin:manifest.origin,license:manifest.license,
 integrity:{manifest:manifestBytes.digest,development:devBytes.digest,validation:valBytes.digest,lexicon:packBytes.digest},
 limits:{minCasesPerLanguage:manifest.minCasesPerLanguage,minSelectivePrecision:0.95,minCoverage:0.5,maxWrongOnAmbiguous:0},
 developmentRows:development.length,summary:completed(all),languages:breakdown,cases};
const output=resolve(opts['--output']);
await mkdir(output,{recursive:true});
await writeFile(join(output,'report.json'),JSON.stringify(report,null,2)+'\n','utf8');
console.log(JSON.stringify({mode,status:report.status,developmentRows:development.length,summary:report.summary,languages:breakdown}));
if(mode==='release'&&!passed)throw Error('Release blocked: real-language coverage, precision or unsafe-decision quality gates failed');
