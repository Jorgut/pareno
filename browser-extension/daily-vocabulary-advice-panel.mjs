import {adviseDifficulty,applyDifficultyAdvice} from './daily-vocabulary-advice.mjs';
import {readingPreference} from './shared/reading-policy-v05.mjs';
export function bindDifficultyAdvice(root,{storage,serial,onChanged,loadGlossary}){
 const el=id=>root.querySelector('#'+id),doc=root.ownerDocument||root,status=el('advice-status');let preview=null,generation=0;
 const labels={'language-mismatch':'This pilot supports English with Simplified Chinese assistance only.','choose-manual-level':'Choose a manual reading level first.','install-grade-evidence':'Install grade evidence before requesting advice.','more-support':'Recent reviewed vocabulary suggests more support at your current level.','less-support':'Recent repeated recall at the next level suggests trying less support.','keep-manual-level':'Not enough qualifying evidence for a change. Keep your manual setting.'};
 const invalidate=()=>{generation++;preview=null;el('advice-apply').disabled=true;el('advice-evidence').replaceChildren()};
 const run=fn=>serial(async()=>{try{await fn()}catch(e){invalidate();status.textContent=e.message}});
 el('advice-calculate').onclick=()=>run(async()=>{invalidate();const gen=generation,glossary=await loadGlossary(),data=await storage.get(null),advice=adviseDifficulty(data,glossary,Date.now());if(gen!==generation)return;
 preview={...advice,preference:readingPreference(data.readingPrefs)};status.textContent='Current: '+advice.level+'. '+labels[advice.reason]+(advice.proposal?' Suggested reading preference: '+advice.proposal+'.':'');
 for(const r of advice.evidence){const li=doc.createElement('li');li.textContent=r.level+': '+r.reviewed+' recent reviewed entries; '+r.confirmed+' repeated current recall; '+r.needsHelp+' need help.';el('advice-evidence').append(li)}
 el('advice-apply').disabled=!advice.proposal;
 });
 el('advice-apply').onclick=()=>run(async()=>{if(!preview)throw Error('Calculate a recommendation first.');const chosen=preview,gen=generation,glossary=await loadGlossary(),data=await storage.get(null);if(gen!==generation)throw Error('Evidence changed. Recalculate.');const preference=applyDifficultyAdvice(data,glossary,chosen,Date.now(),true);await storage.set({readingPrefs:preference});invalidate();status.textContent='Reading preference updated to '+preference.level+'. You can change it in the popup.'});
 onChanged?.addListener((changes,area)=>{if(area==='local'&&Object.keys(changes).some(k=>['readingPrefs','languagePrefs','parenoDailyGradesV1','parenoDailyAdvancedGradesV1','parenoDailyBilingualV1'].includes(k)||k.startsWith('parenoDailyFeedbackV1:')||k.startsWith('parenoDailyReviewV1:'))){invalidate();status.textContent='Evidence or settings changed. Calculate again.'}});
}
