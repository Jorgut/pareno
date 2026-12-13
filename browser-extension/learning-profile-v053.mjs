// Portable, opt-in learning data. Entry and sense identity never conflated.
import {parseKey,STATES,collectVocabulary} from './daily-vocabulary.mjs';
import {validReview,reviewStorageKey} from './daily-vocabulary-review.mjs';
import {parseLearningBackup,emptyLearning,previewLearningMerge} from './shared/learning-v04d.mjs';
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const reviewFields=['schema','state','stage','reviews','reviewedAt','dueAt'];
export function validateProfile(x){
 if(!exact(x,['schema','kind','daily','senses'])||x.schema!==1||x.kind!=='pareno-learning-profile')throw Error('Invalid portable learning profile');
 let daily=null,senses=null;
 if(x.daily!==null){
  if(!Array.isArray(x.daily)||x.daily.length>10000)throw Error('Invalid daily entries');
  const seen=new Set();daily=x.daily.map(r=>{if(!exact(r,['key','state','review'])||!parseKey(r.key)||!STATES.includes(r.state)||seen.has(r.key))throw Error('Invalid or duplicate daily feedback');seen.add(r.key);if(r.review!==null&&(!exact(r.review,reviewFields)||!validReview(r.review,r.state)))throw Error('Invalid review schedule');return {key:r.key,state:r.state,review:r.review===null?null:Object.fromEntries(reviewFields.map(k=>[k,r.review[k]]))}});
 }
 if(x.senses!==null)senses=parseLearningBackup(JSON.stringify(x.senses));
 if(daily===null&&senses===null)throw Error('Choose at least one learning scope');
 return {schema:1,kind:'pareno-learning-profile',daily,senses};
}
export function parseProfile(raw){if(typeof raw!=='string'||raw.length>16_000_000)throw Error('Learning profile size limit');return validateProfile(JSON.parse(raw))}
export function exportProfile(profile,consent){if(consent!==true)throw Error('Explicit export required');return JSON.stringify(validateProfile(profile))}
export function fromBrowser(storage,{daily,senses},consent){
 if(consent!==true)throw Error('Explicit export required');
 return validateProfile({schema:1,kind:'pareno-learning-profile',daily:daily===true?collectVocabulary(storage).map(r=>{const s=storage[reviewStorageKey(r.key)];return {key:r.key,state:r.state,review:validReview(s,r.state)?Object.fromEntries(reviewFields.map(k=>[k,s[k]])):null}}):null,senses:senses===true?storage.parenoLearningV1??emptyLearning():null});
}
export function previewProfile(storage,incoming,{daily,senses}){
 const p=validateProfile(incoming),local=fromBrowser(storage,{daily:true,senses:true},true),writes={},counts={dailyAdded:0,dailyConflicts:0,dailyUnchanged:0,senseAdded:0,senseConflicts:0,senseUnchanged:0,skippedDaily:0,skippedSenses:0};
 if(daily===true&&p.daily){const index=new Map(local.daily.map(r=>[r.key,r]));for(const r of p.daily){const old=index.get(r.key);if(old){if(old.state===r.state&&JSON.stringify(old.review)===JSON.stringify(r.review))counts.dailyUnchanged++;else counts.dailyConflicts++;continue}writes[r.key]=r.state;writes[reviewStorageKey(r.key)]=r.review;counts.dailyAdded++}if(index.size+counts.dailyAdded>10000)throw Error('Daily learning limit exceeded')}else counts.skippedDaily=p.daily?.length||0;
 if(senses===true&&p.senses){const m=previewLearningMerge(local.senses,p.senses);counts.senseAdded=m.added;counts.senseConflicts=m.conflicts;counts.senseUnchanged=m.unchanged;if(m.added)writes.parenoLearningV1=m.merged}else counts.skippedSenses=p.senses?.items.length||0;
 return {counts,writes,base:exportProfile(local,true)};
}
export function applyProfile(storage,incoming,scopes,base,consent){if(consent!==true)throw Error('Explicit reviewed import required');const p=previewProfile(storage,incoming,scopes);if(p.base!==base)throw Error('Learning feedback changed. Preview again.');return p}
