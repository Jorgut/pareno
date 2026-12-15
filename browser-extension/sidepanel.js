import {bindPersonalData} from './personal-data-panel.mjs';
import {bindGuide} from './onboarding-v063.mjs';
import {bindPanelNavigation} from './panel-navigation-v062.mjs';
import {bindLearningIntegrity} from './learning-integrity-panel.mjs';
import {learningWrite} from './learning-client.mjs';
import {bindLearningProfile} from './learning-profile-panel.mjs';
import {bindDifficultyAdvice} from './daily-vocabulary-advice-panel.mjs';
import {bindDailyVocabulary} from './daily-vocabulary-panel.mjs';
import {bindAdvancedGrades} from './daily-advanced-grade-pack.mjs';
import {bindMorphology} from './daily-morphology-import.mjs';
import {bindGradePack} from './daily-grade-pack.mjs';
import {bindDailyPack} from './daily-pack-panel.mjs';
import {registerShardedResources} from './sharded-resource-adapters.mjs';
import {bindShardedPanel} from './sharded-resource-panel.mjs';
import {bindCoreSettingsPanel} from './core-settings-panel.mjs';
import {bindParallelPanel} from './parallel-panel.mjs';
import {createBrowserRegistry,ENGLISH_ID,CHINESE_ID,JAPANESE_ID} from './resource-adapters.mjs';
const resources=registerShardedResources(createBrowserRegistry());
import {localVoices,speakLocal} from './speech.mjs';
import {lookup,localeOptions} from './lookup.mjs';
import {offlineStarterStatus,importStarter,removeStarter,lookupStarter} from './shared/offline-starter-v04d.mjs';
import {lookupDomain} from './shared/domain-lexicon-v04d.mjs';
import {rankContext} from './shared/contextual-v04d.mjs';
import {emptyLearning,validateLearning,recordLearning,deleteLearning,exportLearning,parseLearningBackup,previewLearningMerge,mergeLearning} from './shared/learning-v04d.mjs';
const el=id=>document.getElementById(id),n=(tag,t)=>{const x=document.createElement(tag);if(t!==undefined)x.textContent=t;return x};
const digest=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');
const key='parenoLearningV1';let queue=Promise.resolve(),generation=0,pending=null;
const serial=fn=>{const p=queue.then(fn);queue=p.catch(()=>{});return p};
const load=async()=>{const r=await chrome.storage.local.get(key);return r[key]?validateLearning(r[key]):emptyLearning()};

for(const id of ['target','support'])for(const lang of localeOptions){const o=n('option',lang);o.value=lang;el(id).append(o)}
el('target').value='en';el('support').value='zh-Hans';
const ready=(async()=>{const response=await fetch(chrome.runtime.getURL('dictionary.json'));if(!response.ok)throw Error('Dictionary unavailable');const raw=await response.text();return {d:JSON.parse(raw),hash:await digest(raw)}})();
ready.catch(()=>{el('results').textContent='Local resource unavailable.'});
async function refresh(){const {selections=[],languagePrefs}=await chrome.storage.local.get(['selections','languagePrefs']);if(languagePrefs)for(const k of ['target','support'])if(localeOptions.includes(languagePrefs[k]))el(k).value=languagePrefs[k];el('items').replaceChildren(...selections.map(s=>n('li',s)))}
async function packStatus(){const p=await offlineStarterStatus();el('pack-status').textContent=p.length?'English starter installed · '+p[0].senses+' sense records.':'English starter not installed.'}
function packAction(fn){return serial(async()=>{el('install').disabled=el('remove').disabled=true;try{await fn();await packStatus()}catch(e){el('pack-status').textContent=e.message}finally{el('install').disabled=el('remove').disabled=false}})}
el('install').onclick=()=>packAction(async()=>{await importStarter(el('pack').files?.[0],true);el('pack').value=''});
el('remove').onclick=()=>packAction(()=>removeStarter(true));
const same=(a,b)=>['locale','source','version','digest','id'].every(k=>a[k]===b[k]);
async function search(){const g=++generation,term=el('term').value.trim(),locale=el('target').value,support=el('support').value;el('results').replaceChildren();if(!term){el('results').textContent='Enter a word or phrase.';return}try{const {d,hash}=await ready;
const demo=lookup(d,term,locale,support).map(r=>({definitions:[r.definition],gloss:r.gloss,scope:'Original demo dictionary',ref:{locale,source:d.id,version:d.version,digest:hash,id:r.senseId}}));
const full=await resources.lookup({locale,term});const offline=term&&!full.length?await lookupStarter('reader',locale,term):[];const rows=[...demo,...full,...offline.map(r=>({...r,scope:'Open English WordNet · local starter · English definitions · '+r.license,ref:{locale,source:r.source,version:r.version,digest:r.digest,id:r.id}}))];
const professional=term&&['en','zh-Hans'].includes(locale)?lookupDomain({term,locale}):[];const ranked=rankContext(rows,el('context').value,term);const state=await load();if(g!==generation)return;
for(const {sense:r} of ranked.ranked){const a=n('article');a.className='sense';a.dir='auto';a.append(n('strong',r.gloss||term));if(r.reading)a.append(n('p',r.reading));a.append(n('p',r.definitions.join(' · ')),n('small',r.scope));const status=n('p','Feedback: '+(state.items.find(x=>same(x,r.ref))?.state??'not recorded'));a.append(status);for(const v of ['known','unfamiliar','unsure','remove']){const b=n('button',v);b.onclick=()=>serial(async()=>{try{await learningWrite('sense-edit',{ref:r.ref,decision:v,expected:state.items.find(x=>same(x,r.ref))?.state??null});status.textContent='Feedback: '+(v==='remove'?'not recorded':v);await search()}catch(e){status.textContent=e.message}});a.append(b)}el('results').append(a)}
for(const r of professional){const a=n('article');a.className='sense';a.append(n('strong',r.term),n('p',r.gloss||''),n('p',r.definition||''),n('small','Professional editorial draft · unreviewed'));el('results').append(a)}
if(!rows.length&&!professional.length)el('results').textContent='No exact entry in the local demo dictionary.';else if(el('context').value)el('results').prepend(n('small','English context ranking: '+ranked.grade+'; no automatic sense selection.'));
}catch(e){if(g===generation)el('results').textContent='Local resource unavailable: '+e.message}}
el('lookup').onclick=search;el('term').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search()}});
for(const k of ['target','support'])el(k).onchange=()=>{generation++;el('results').replaceChildren();chrome.storage.local.set({languagePrefs:{target:el('target').value,support:el('support').value}}).catch(()=>{el('results').textContent='Preferences not saved.'})};
el('export').onclick=()=>serial(async()=>{try{const raw=exportLearning(await load(),true);const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=n('a');a.href=url;a.download='pareno-learning-feedback-v1.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);el('backup-status').textContent='Export requested.'}catch(e){el('backup-status').textContent=e.message}});
el('backup').onchange=()=>{pending=null;el('merge').disabled=true};
el('preview').onclick=()=>serial(async()=>{pending=null;el('merge').disabled=true;try{const file=el('backup').files?.[0];if(!file||file.size>12_000_000)throw Error('Select backup under 12 MB.');const incoming=parseLearningBackup(await file.text()),current=await load(),p=previewLearningMerge(current,incoming);pending={incoming,base:exportLearning(current,true)};el('merge').disabled=false;el('backup-status').textContent=p.added+' new, '+p.conflicts+' conflicts (existing kept).'}catch(e){el('backup-status').textContent=e.message}});
el('merge').onclick=()=>serial(async()=>{try{const current=await load();if(!pending||exportLearning(current,true)!==pending.base)throw Error('Preview again; feedback changed.');await learningWrite('sense-merge',{base:pending.base,raw:exportLearning(pending.incoming,true)});el('backup-status').textContent='Reviewed backup merged.'}catch(e){el('backup-status').textContent=e.message}finally{pending=null;el('merge').disabled=true}});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.selections||changes.languagePrefs))refresh().catch(()=>{})});refresh().catch(()=>{el('results').textContent='Storage unavailable.'});packStatus().catch(e=>{el('pack-status').textContent=e.message});

function refreshVoices(){const list=localVoices(globalThis.speechSynthesis,el('target').value),prior=el('voice').value;el('voice').replaceChildren(...list.map(v=>{const o=n('option',v.name+' · '+v.lang);o.value=v.voiceURI;return o}));if(list.some(v=>v.voiceURI===prior))el('voice').value=prior;el('speak').disabled=!list.length;el('speech-status').textContent=list.length?'Local system voices only.':'No compatible local voice available.'}
globalThis.speechSynthesis?.addEventListener('voiceschanged',refreshVoices);el('target').addEventListener('change',refreshVoices);refreshVoices();
el('speak').onclick=()=>{try{const u=speakLocal(el('term').value,el('target').value,el('voice').value);u.onstart=()=>el('speech-status').textContent='Playing local voice.';u.onend=()=>el('speech-status').textContent='Finished.';u.onerror=()=>el('speech-status').textContent='System voice could not play.'}catch(e){el('speech-status').textContent=e.message}};
el('stop-speech').onclick=()=>{globalThis.speechSynthesis?.cancel();el('speech-status').textContent='Stopped.'};

function bindResource(prefix,id,installedText,missingText){
 const manifest=resources.catalog().find(r=>r.id===id);
 const status=async()=>{const m=await resources.status(id);el(prefix+'-status').textContent=m?installedText(m.count):missingText};
 const action=fn=>serial(async()=>{el(prefix+'-install').disabled=el(prefix+'-remove').disabled=true;try{await fn();await status()}catch(e){el(prefix+'-status').textContent=e.message}finally{el(prefix+'-install').disabled=el(prefix+'-remove').disabled=false}});
 el(prefix+'-install').onclick=()=>action(async()=>{const input=el(prefix+'-pack'),f=input.files?.[0];if(!f||f.size!==manifest.bytes)throw Error('Select the exact pinned resource JSON.');const p=el(prefix+'-progress');p.hidden=false;p.value=0;el(prefix+'-status').textContent='Verifying local resource.';try{await resources.install(id,new Uint8Array(await f.arrayBuffer()),true,(done,total)=>{p.max=total;p.value=done;el(prefix+'-status').textContent='Indexing '+Math.floor(done/total*100)+'% · saving locally.'});input.value=''}finally{p.hidden=true}});
 el(prefix+'-remove').onclick=()=>action(async()=>{await resources.remove(id,true);generation++;el('results').replaceChildren()});
 status().catch(e=>{el(prefix+'-status').textContent=e.message});
}
bindResource('full',ENGLISH_ID,n=>'Full English dictionary installed · '+n+' sense records.','Full English dictionary not installed.');
bindResource('chinese',CHINESE_ID,n=>'Chinese dictionary installed · '+n+' shared records.','Chinese dictionary not installed.');

bindResource('japanese',JAPANESE_ID,n=>'Japanese dictionary installed · '+n+' sense records.','Japanese dictionary not installed.');

bindParallelPanel(document,localeOptions);

bindCoreSettingsPanel(document,{storage:chrome.storage.local,serial,refresh:async()=>{generation++;el('results').replaceChildren();await refresh();refreshVoices()}});

bindShardedPanel(document,{registry:resources,serial,onChange:()=>{generation++;el('results').replaceChildren()}});

bindDailyPack(document,chrome.storage.local,serial);



bindGradePack(document,chrome.storage.local,serial);

bindMorphology(document,chrome.storage.local,serial,async()=>{const r=await fetch(chrome.runtime.getURL('daily-glossary.json'));if(!r.ok)throw Error('Bundled glossary unavailable');return r.json()});

bindAdvancedGrades(document,chrome.storage.local,serial);

bindDailyVocabulary(document,{storage:chrome.storage.local,serial,onChanged:chrome.storage.onChanged,loadGlossary:async()=>{const r=await fetch(chrome.runtime.getURL('daily-glossary.json'));if(!r.ok)throw Error('Bundled glossary unavailable');return r.json()}});

bindDifficultyAdvice(document,{storage:chrome.storage.local,serial,onChanged:chrome.storage.onChanged,loadGlossary:async()=>{const r=await fetch(chrome.runtime.getURL('daily-glossary.json'));if(!r.ok)throw Error('Bundled glossary unavailable');return r.json()}});

bindLearningProfile(document,{storage:chrome.storage.local,serial,onChanged:chrome.storage.onChanged});

bindLearningIntegrity(document,{storage:chrome.storage.local,serial});

bindPanelNavigation(document,window);

bindGuide(document,{storage:chrome.storage.local,onChanged:chrome.storage.onChanged,loadGlossary:async()=>{const r=await fetch(chrome.runtime.getURL('daily-glossary.json'));if(!r.ok)throw Error('Glossary unavailable');return r.json()},openPanel:route=>{location.hash=route}});

bindPersonalData(document,{storage:chrome.storage.local,serial,onChanged:chrome.storage.onChanged,onDeleted:async()=>{generation++;pending=null;el('merge').disabled=true;el('backup').value='';el('results').replaceChildren();await refresh()}});
