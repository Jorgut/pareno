// PARENO Reader V0.18: self-attested, offline corpus intake, not license certification.
// Source passages stay in private local files, not in repo or derived reports.
import {createHash} from 'node:crypto';
import {lookupReaderLexicon} from '../examples/reader-import/reader-lexicon.js';

const allowedLicenses=new Set(['CC0-1.0','CC-BY-4.0','PDM-1.0']);
const hasText=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const sha=value=>createHash('sha256').update(value,'utf8').digest('hex');
const normalized=x=>x.normalize('NFC').replace(/\s+/gu,' ').trim().toLocaleLowerCase('und');
function canonicalSourceUrl(value){
 try{
  const u=new URL(value);
  if(u.protocol!=='https:'||!u.hostname||u.username||u.password)throw Error('Invalid source URL');
  u.hash='';
  for(const key of [...u.searchParams.keys()]){
   if(/^utm_/i.test(key)||['gclid','fbclid','mc_cid','mc_eid'].includes(key.toLowerCase()))
    u.searchParams.delete(key);
  }
  u.searchParams.sort();
  if(u.pathname!=='/')u.pathname=u.pathname.replace(/\/+$/u,'');
  return u.href;
 }catch{throw Error('Invalid source URL; HTTPS publication page required');}
}
function strictDate(x){
 if(!/^\d{4}-\d\d-\d\d$/.test(x??''))return false;
 const t=new Date(x+'T00:00:00Z');
 return Number.isFinite(t.getTime())&&t.toISOString().startsWith(x);
}
function cleanProvenance(p){
 if(!isObject(p)||!hasText(p.sourceUrl,600)||!p.sourceUrl.startsWith('https://')||
    !hasText(p.rightsEvidenceUrl,600)||!p.rightsEvidenceUrl.startsWith('https://')||
    !hasText(p.attribution,500)||!hasText(p.author,160)||
    !hasText(p.license,80)||!hasText(p.rightsReviewerId,80)||
    !strictDate(p.reviewedAt)||!strictDate(p.collectedAt)||
    !allowedLicenses.has(p.license)||
    p.rightsReview!=='self-attested-commercial-evaluation'||
    p.personalDataReview!=='manually-screened')
  throw Error('Missing source rights evidence, attribution or manual privacy attestation');
 canonicalSourceUrl(p.sourceUrl);canonicalSourceUrl(p.rightsEvidenceUrl);
 return {
  sourceUrl:p.sourceUrl,rightsEvidenceUrl:p.rightsEvidenceUrl,attribution:p.attribution,
  author:p.author,license:p.license,rightsReviewerId:p.rightsReviewerId,
  rightsReview:p.rightsReview,personalDataReview:p.personalDataReview,
  reviewedAt:p.reviewedAt,collectedAt:p.collectedAt
 };
}
export function suspectedPersonalData(context){
 // Conservative tripwires; NOT comprehensive PII detection, never a clearance claim.
 const patterns={
  email:/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[A-Za-z]{2,}/u,
  phone:/\+?\d[\d ()-]{8,}\d/u,
  chineseNationalId:/\b\d{17}[\dXx]\b/u,
  usSsn:/\b\d{3}-\d{2}-\d{4}\b/u
 };
 return Object.entries(patterns).filter(([,re])=>re.test(context)).map(([k])=>k);
}
export function parseCorpusCandidates(raw,lexicon,{mode='smoke'}={}){
 if(!['smoke','intake'].includes(mode))throw Error('Invalid corpus intake mode');
 if(typeof raw!=='string'||raw.length<1||Buffer.byteLength(raw,'utf8')>8_000_000)
  throw Error('Corpus JSONL must be nonempty and at most 8 MB');
 if(!lexicon?.source||!(lexicon.index instanceof Map))throw Error('Compatible Reader lexicon required');
 const lines=raw.trim().split(/\r?\n/u);
 if(lines.length>5000)throw Error('Corpus intake limit is 5000 candidates');
 const result=[],ids=new Set(),contexts=new Map(),docs=new Map(),sourceUrls=new Map();
 let datasetId=null,origin=null;
 for(const [i,line] of lines.entries()){
  let x;try{x=JSON.parse(line)}catch{throw Error('Corpus line '+(i+1)+': invalid JSON')}
  if(!isObject(x)||!hasText(x.id,120)||!hasText(x.datasetId,120)||
     !hasText(x.sourceDocumentId,120)||!hasText(x.language,30)||
     !['en','zh-Hans','zh-Hant'].includes(x.language)||
     !hasText(x.term,100)||!hasText(x.context,4000)||!Number.isSafeInteger(x.termStart)||
     x.termStart<0||!['synthetic','natural'].includes(x.origin))
   throw Error('Corpus line '+(i+1)+': missing ID, language, text or selected span');
  if(mode==='intake'&&x.origin!=='natural')throw Error('Real corpus intake rejects synthetic material');
  if(x.context.slice(x.termStart,x.termStart+x.term.length)!==x.term)
   throw Error('Term offset does not match exact source text');
  if(!lookupReaderLexicon(lexicon,x.term).length)
   throw Error('Selected term is absent from compatible Reader sense inventory: '+x.term);
  if(ids.has(x.id))throw Error('Duplicate corpus candidate ID');ids.add(x.id);
  if(datasetId!==null&&datasetId!==x.datasetId)throw Error('Mixed dataset identities');
  if(origin!==null&&origin!==x.origin)throw Error('Mixed synthetic and natural input');
  datasetId=x.datasetId;origin=x.origin;
  const provenance=cleanProvenance(x.provenance);
  const alerts=suspectedPersonalData(x.context);
  if(alerts.length)throw Error('Manual privacy screening required: '+alerts.join(', '));
  const digest=sha(normalized(x.context));
  if(contexts.has(digest))throw Error('Duplicated normalized source passage');
  contexts.set(digest,x.sourceDocumentId);
  const canonicalUrl=canonicalSourceUrl(provenance.sourceUrl);
  const recordedId=sourceUrls.get(canonicalUrl);
  if(recordedId&&recordedId!==x.sourceDocumentId)
   throw Error('The same canonical publication URL has multiple source document IDs');
  sourceUrls.set(canonicalUrl,x.sourceDocumentId);
  const docKey=JSON.stringify([x.language,canonicalUrl,provenance.license,
    provenance.attribution,provenance.rightsEvidenceUrl,provenance.author]);
  const earlier=docs.get(x.sourceDocumentId);
  if(earlier&&earlier!==docKey)throw Error('Source document provenance changed across passages');
  docs.set(x.sourceDocumentId,docKey);
  if('goldSenseId' in x||'labels' in x||'answer' in x||'modelSuggestion' in x||'split' in x)
   throw Error('Corpus candidates must not contain labels, suggestions or preassigned splits');
  result.push({id:x.id,datasetId,sourceDocumentId:x.sourceDocumentId,
   language:x.language,term:x.term,context:x.context,termStart:x.termStart,
   origin:x.origin,provenance,passageDigest:digest});
 }
 return {datasetId,origin,candidates:result,documentCount:docs.size};
}
export function assignCorpusSplits(parsed,{seed='pareno-v018-locked-2026',validationRatio=0.25}={}){
 if(!hasText(seed,100)||validationRatio!==0.25)throw Error('Split seed required; frozen holdout ratio is 0.25');
 const groups=new Map();
 for(const record of parsed.candidates){
  const set=groups.get(record.language)||new Set();
  set.add(record.sourceDocumentId);groups.set(record.language,set);
 }
 const assignments=new Map(),counts={};
 for(const [language,ids] of groups){
  if(ids.size<2)throw Error('At least two independent source documents per language required: '+language);
  const ordered=[...ids].sort((a,b)=>{
   const ah=sha(seed+'\0'+a),bh=sha(seed+'\0'+b);
   return ah.localeCompare(bh)||a.localeCompare(b);
  });
  const holdout=Math.max(1,Math.floor(ids.size*validationRatio));
  const chosen=new Set(ordered.slice(0,holdout));
  for(const id of ids)assignments.set(id,chosen.has(id)?'validation':'development');
  counts[language]={documents:ids.size,validationDocuments:holdout,
   developmentDocuments:ids.size-holdout,development:0,validation:0};
 }
 const tasks=parsed.candidates.map(r=>{
  const split=assignments.get(r.sourceDocumentId);
  if(!split)throw Error('Split assignment missing');
  counts[r.language][split]++;
  return {
   id:r.id,datasetId:r.datasetId,sourceDocumentId:r.sourceDocumentId,
   language:r.language,term:r.term,context:r.context,split,origin:r.origin,
   provenance:{sourceUrl:r.provenance.sourceUrl,license:r.provenance.license,
    attribution:r.provenance.attribution,author:r.provenance.author,
    rightsEvidenceUrl:r.provenance.rightsEvidenceUrl,
    rightsReview:'self-attested-only-not-independently-verified',
    personalDataReview:'manual-screening-assertion-not-verified'}
  };
 });
 const docs=[...assignments].map(([sourceDocumentId,split])=>({sourceDocumentId,split,
  documentIdDigest:sha(sourceDocumentId)}));
 return {tasks,counts,documents:docs,
  status:'annotation-candidates-only',origin:parsed.origin,
  datasetId:parsed.datasetId,seed,validationRatio};
}
export function candidateReport(intake,sourceSha256,lexiconSha256){
 return {schemaVersion:1,status:'corpus-intake-pending-independent-rights-and-human-review',
  datasetId:intake.datasetId,origin:intake.origin,sourceSha256,lexiconSha256,
  sourceDocumentCount:intake.documents.length,taskCount:intake.tasks.length,
  languageCounts:intake.counts,validationRatio:intake.validationRatio,
  splitSeedDigest:sha(intake.seed),
  documentAssignments:intake.documents.map(({documentIdDigest,split})=>({documentIdDigest,split})),
  rightsStatus:'self-attested only; permission and jurisdiction must be independently audited',
  privacyStatus:'basic regex tripwires and manually attested review, not automated de-identification',
  validationFrozen:false,independentHumanLabels:0,
  releaseAccepted:false,
  warning:'Tasks contain potentially copyrighted source excerpts and must remain in access-controlled local storage.'
 };
}
