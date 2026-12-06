import {detectText} from './language.mjs';
import {statistical,splitLanguages} from './engine.mjs';

// Experimental policy; freeze only after development-set evaluation.
// Evidence grades are not calibrated probabilities.
export function hybrid(text,{francAll,variantEvidence}={}){
 const rule=detectText(text);
 if(rule.status==='mixed')return {...rule,engine:'hybrid',grade:'abstain'};
 const model=statistical(text,francAll);
 const clean=text.replace(/https?:\/\/\S+|`[^`]*`/g,' ');
 const han=/\p{Script=Han}/u.test(clean),kana=/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(clean);
 const out=(language,grade,reason)=>({language,grade,reason,engine:'hybrid',rule:rule.language,model:model.language});
 if(han&&!kana&&typeof variantEvidence==='function'&&!/[\p{Script=Latin}\p{Script=Hangul}]/u.test(clean)){
  const v=variantEvidence(clean);
  if(v?.hans>0&&v?.hant>0)return out(null,'abstain','conflicting Chinese variants');
  if(v?.hans>=2||v?.hant>=2){const tag=v.hans>=2?'zh-Hans':'zh-Hant';if(!rule.language||rule.language===tag)return out(tag,'tentative','distinct variant evidence');}
 }
 if(rule.language&&rule.language===model.language)return out(rule.language,'agreement','rule and statistical agreement');
 if(rule.language&&model.language&&rule.language!==model.language)return out(null,'abstain','engine disagreement');
 if(model.raw&&!model.language&&model.reason==='unsupported or undetermined')return out(null,'abstain','open-set guard');
 if(rule.language)return out(rule.language,'tentative','rule evidence');
 if(model.language)return out(model.language,'tentative','statistical evidence');
 return out(null,'abstain','insufficient evidence');
}
export function hybridSegments(text,options={}){
 return splitLanguages(text,options).map(s=>s.protected?s:{...s,...hybrid(s.text,options)});
}
// Build a conservative character evidence adapter from already licensed CC-CEDICT rows.
// Exclude shared and contradictory characters; count distinct evidence only.
export function variantAdapter(pack){
 if(pack?.id!=='cc-cedict'||pack.license!=='CC-BY-SA-4.0'||!/^[a-f0-9]{64}$/.test(pack.version))throw Error('Unapproved source metadata');
 const hans=new Set(),hant=new Set(),shared=new Set();
 for(const row of pack.rows){const [t,s]=row.forms; if(!t||!s)continue;
  const a=[...t],b=[...s];if(a.length!==b.length)continue;
  for(let i=0;i<a.length;i++){if(a[i]===b[i])shared.add(a[i]);else {hant.add(a[i]);hans.add(b[i]);}}
 }
 for(const c of [...hans])if(hant.has(c)||shared.has(c)){hans.delete(c);hant.delete(c);}
 for(const c of shared)hant.delete(c);
 return text=>{const chars=new Set(text);return {hans:[...chars].filter(c=>hans.has(c)).length,hant:[...chars].filter(c=>hant.has(c)).length};};
}
// A deterministic context ranker. No probability claim before calibration.
export function rankSenses(candidates,context){
 const tokens=t=>new Set((String(t).normalize('NFC').toLowerCase().match(/\p{L}+/gu)||[]));
 const ctx=tokens(context);
 const ranked=candidates.map(c=>({sense:c,score:[...tokens((c.contextTerms||[]).join(' '))].filter(t=>ctx.has(t)).length})).sort((a,b)=>b.score-a.score);
 const first=ranked[0],second=ranked[1];
 const selected=first&&first.score>=2&&first.score>(second?.score??0)?first.sense:null;
 return {selected,ranked,grade:selected?'tentative':'abstain',probability:null};
}
// Morphology provider is an explicit dependency, not a guessed stemmer.
export function dictionaryQuery({term,language,context='',channel,lookup,analyze}){
 if(!['reader','writer','conversation'].includes(channel))throw Error('Invalid channel');
 if(typeof term!=='string'||!term.trim()||term.length>256)throw Error('Invalid term');
 const analyses=typeof analyze==='function'?analyze(term,language):[];
 const forms=[...new Set([term,...analyses.map(a=>a.lemma).filter(Boolean)])];
 const unique=new Map();
 for(const form of forms)for(const s of lookup(form,language))if(s.source&&s.version&&s.id)unique.set(JSON.stringify([s.source,s.version,s.id]),s);
 return {term,language,channel,forms,...rankSenses([...unique.values()],context)};
}
export function senseFeedback({language,source,version,id,decision,channel}){
 if(![language,source,version,id].every(x=>typeof x==='string'&&x.length>0)||!['correct','incorrect','unsure'].includes(decision)||!['reader','writer','conversation'].includes(channel))throw Error('Invalid feedback');
 return {language,source,version,id,decision,channel};
}
