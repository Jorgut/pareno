// Advisory-only reading support recommendation. Not a language proficiency estimate.
import './daily-grade-policy.js';
import {LEVELS,readingPreference} from './shared/reading-policy-v05.mjs';
import {collectVocabulary} from './daily-vocabulary.mjs';
import {collectReview,DAY} from './daily-vocabulary-review.mjs';
import {PACK_KEY,PACK_DIGEST} from './daily-bilingual-pack.mjs';
const MIN=12,RECENT=90*DAY;
const g=globalThis.__parenoGradePolicy;
function activeEntries(glossary,pack){
 const rows=new Map();
 if(pack?.schema===1&&pack.digest===PACK_DIGEST&&pack.entries?.length===10000)for(const e of pack.entries)rows.set(e.term,{term:e.term,source:'ecdict-'+PACK_DIGEST});
 for(const e of glossary.entries)rows.set(e.term,{term:e.term,source:'editorial-'+(e.sourceVersion||glossary.version),domain:e.domain});
 return rows;
}
export function adviseDifficulty(storage,glossary,now){
 if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid local clock');
 const preference=readingPreference(storage.readingPrefs),level=preference.level;
 const result={level,proposal:null,reason:'',evidence:[],policy:'manual-advice-v1'};
 if((storage.languagePrefs?.target??'en')!=='en'||(storage.languagePrefs?.support??'zh-Hans')!=='zh-Hans')return {...result,reason:'language-mismatch'};
 if(level==='unset')return {...result,reason:'choose-manual-level'};
 const basic=g.index(storage.parenoDailyGradesV1),advanced=g.advancedIndex(storage.parenoDailyAdvancedGradesV1),grades=g.combine(basic,advanced);
 if(!grades.size)return {...result,reason:'install-grade-evidence'};
 const dictionary=activeEntries(glossary,storage[PACK_KEY]),seen=new Set(),buckets=new Map(LEVELS.map(l=>[l,{level:l,reviewed:0,confirmed:0,needsHelp:0,other:0}]));
 for(const row of collectReview(collectVocabulary(storage),storage,now)){
  const e=dictionary.get(row.term),grade=grades.get(row.term),s=row.schedule;
  if(!e||e.source!==row.source||e.domain||!grade||seen.has(row.term)||!s||s.reviewedAt>now||now-s.reviewedAt>RECENT)continue;
  seen.add(row.term);const b=buckets.get(grade);b.reviewed++;
  if(s.state==='known'&&s.stage>=2&&s.dueAt>now)b.confirmed++;
  else if(s.state!=='known')b.needsHelp++;
  else b.other++;
 }
 result.evidence=[...buckets.values()];
 const i=LEVELS.indexOf(level),current=buckets.get(level),next=i<LEVELS.length-1?buckets.get(LEVELS[i+1]):null;
 // The sample is self-selected. Counts are minimum guardrails, not confidence or test scores.
 if(i>0&&current.reviewed>=MIN&&current.needsHelp/current.reviewed>=.5)return {...result,proposal:LEVELS[i-1],reason:'more-support'};
 if(next&&next.reviewed>=MIN&&next.confirmed>=10&&next.confirmed/next.reviewed>=.8&&next.needsHelp===0&&current.needsHelp===0)return {...result,proposal:next.level,reason:'less-support'};
 return {...result,reason:'keep-manual-level'};
}
export function applyDifficultyAdvice(storage,glossary,preview,now,consent){
 if(consent!==true||!preview?.proposal)throw Error('Explicit reviewed recommendation required');
 const fresh=adviseDifficulty(storage,glossary,now);
 if(fresh.proposal!==preview.proposal||fresh.level!==preview.level||fresh.reason!==preview.reason||JSON.stringify(fresh.evidence)!==JSON.stringify(preview.evidence))throw Error('Evidence changed. Recalculate before applying.');
 const p=readingPreference(storage.readingPrefs);if(JSON.stringify(p)!==JSON.stringify(preview.preference))throw Error('Reading settings changed. Recalculate before applying.');
 return readingPreference({...p,level:fresh.proposal});
}
