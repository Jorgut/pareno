import {locale,LEVELS,compatible} from './language.mjs';
import {validateTransfer,buildTransfer} from '../conversation/protocol.mjs';
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export function validateProfile(x){
 if(!exact(x,['schemaVersion','primary','activeTarget','targets'])||x.schemaVersion!==2||!Array.isArray(x.targets)||x.targets.length>32)throw Error('Invalid multilingual profile');
 const primary=x.primary===null?null:locale(x.primary),activeTarget=x.activeTarget===null?null:locale(x.activeTarget),seen=new Set();
 const targets=x.targets.map(t=>{
  if(!exact(t,['target','support','envelope']))throw Error('Invalid target entry');
  const target=locale(t.target),support=locale(t.support);if(seen.has(target))throw Error('Duplicate target');seen.add(target);
  return {target,support,envelope:validateTransfer(t.envelope)};
 });
 if(activeTarget!==null&&!seen.has(activeTarget))throw Error('Unknown active target');
 return {schemaVersion:2,primary,activeTarget,targets};
}
export const emptyProfile=()=>({schemaVersion:2,primary:null,activeTarget:null,targets:[]});
export function confirmPrimary(profile,primary,consent){if(consent!==true)throw Error('Explicit confirmation required');const p=validateProfile(profile);return validateProfile({...p,primary:locale(primary)})}
export function confirmTarget(profile,{target,support,consent}){
 if(consent!==true)throw Error('Explicit confirmation required');
 const p=validateProfile(profile),t=locale(target),s=locale(support);
 const previous=p.targets.find(x=>x.target===t);
 const entry={target:t,support:s,envelope:previous?.envelope??{schemaVersion:1,settings:{manualReading:null,correction:'all',density:'adaptive'},words:[]}};
 return validateProfile({...p,activeTarget:t,targets:[...p.targets.filter(x=>x.target!==t),entry]});
}
export function activeEntry(profile){const p=validateProfile(profile);return p.targets.find(x=>x.target===p.activeTarget)??null}
export function setLevel(profile,target,level){if(level!==null&&!LEVELS.includes(level))throw Error('Invalid level');const p=validateProfile(profile),tag=locale(target);if(!p.targets.some(t=>t.target===tag))throw Error('Unconfirmed target');return validateProfile({...p,targets:p.targets.map(t=>t.target===tag?{...t,envelope:{...t.envelope,settings:{...t.envelope.settings,manualReading:level}}}:t)})}
const key=w=>JSON.stringify([w.term.normalize('NFKC').trim().toLowerCase(),w.sourceId,w.sourceVersion,w.senseId]);
export function setSense(profile,target,row,consent){
 if(consent!==true)throw Error('Explicit feedback required');const p=validateProfile(profile),tag=locale(target);
 if(!p.targets.some(t=>t.target===tag))throw Error('Unconfirmed target');
 return validateProfile({...p,targets:p.targets.map(t=>t.target===tag?{...t,envelope:{...t.envelope,words:[...t.envelope.words.filter(w=>key(w)!==key(row)),row]}}:t)});
}
export function lookupState(entry,row){return entry?.envelope.words.find(w=>key(w)===key(row))?.state??null}
export function exportProfile(profile,consent){if(consent!==true)throw Error('Explicit export consent required');return JSON.stringify(validateProfile(profile),null,2)}
export function reviewImport(raw){if(typeof raw!=='string'||raw.length>1_000_000)throw Error('Profile size limit');return validateProfile(JSON.parse(raw))}
export function applyImport(profile,reviewed,consent){if(consent!==true)throw Error('Explicit replacement consent required');validateProfile(profile);return validateProfile(reviewed)}
// v1 lacks language identity. Caller must supply confirmed target/support; no automatic migration.
export function migrateV1(v1,{target,support,consent}){if(consent!==true)throw Error('Confirm language tags before migration');const p=confirmTarget(emptyProfile(),{target,support,consent:true});p.targets[0].envelope=validateTransfer(v1);return validateProfile(p)}
export function legacyExport(profile,target,consent){const p=validateProfile(profile),e=p.targets.find(t=>t.target===locale(target));if(!e)throw Error('Unknown target');return buildTransfer({consent,settings:e.envelope.settings,words:e.envelope.words})}
