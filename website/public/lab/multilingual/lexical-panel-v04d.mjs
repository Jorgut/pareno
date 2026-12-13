import {createPortableLearningPanel} from './learning-profile-web-panel.mjs';
import {loadDifficulty,setDifficulty,clearDifficulty,senseKey,difficultyRows,exportDifficulty,parseDifficultyBackup,previewDifficultyMerge,commitDifficultyPreview,previewDifficultyMigration} from './difficulty-v04e.mjs';
import {professionalCatalog,professionalStatus,importProfessionalIndex,lookupProfessional,removeProfessionalIndex} from './professional-index-v04e.mjs';
import {organizeReview,reviewSummary} from './adaptive-review-v04e.mjs';
import {migrationAvailable,previewEditionMigration,applyEditionMigration} from './feedback-migration-v04e.mjs';
import {frequencyCatalog,frequencyStatus,importFrequency,lookupFrequency,removeFrequency} from './frequency-pack-v04e.mjs';
import {importStudyList,studyListStatus,lookupStudyTerm,removeStudyList} from './study-lists-v04e.mjs';
import {fullPackCatalog,fullLanguageStatus,importFullLanguage,removeFullLanguage,lookupFullLanguage,planFullLanguageRepair,repairFullLanguage} from './full-pack-v04e.mjs';
import {FULL_PACK_PIN,fullPackStatus,importFullPack,removeFullPack,lookupFullPack} from './offline-full-v04d.mjs';
import {languagePackCatalog,languagePackStatus,importLanguagePack,removeLanguagePack,lookupLanguagePack,offlineStorageEstimate,requestOfflinePersistence} from './offline-language-v04d.mjs';
import {offlineStarterStatus,importStarter,removeStarter,lookupStarter,enableOfflineShell,disableOfflineShell} from './offline-starter-v04d.mjs';
import {rankContext} from './contextual-v04d.mjs';
import {lookupDomain,DOMAINS,DOMAIN_VERSION} from './domain-lexicon-v04d.mjs';
import {PACK_LOCALES} from './lexical-v04d.mjs';
import {emptyLearning,validateLearning,recordLearning,deleteLearning,exportLearning,parseLearningBackup,previewLearningMerge,mergeLearning} from './learning-v04d.mjs';
const storageKey='pareno.lexical.v04d.feedback.v1';
const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('');
const n=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
const normalized=(s,locale)=>locale==='en'?s.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase():s.normalize('NFC').trim();
let packPromise;
async function generalPack(){
 if(!packPromise)packPromise=(async()=>{const response=await fetch(new URL('./dictionary.json',import.meta.url));if(!response.ok)throw Error('Sample dictionary unavailable');const raw=await response.text(),pack=JSON.parse(raw);return {...pack,digest:await hash(raw)}})().catch(e=>{packPromise=null;throw e});
 return packPromise;
}
function load(){const raw=localStorage.getItem(storageKey);return raw?validateLearning(JSON.parse(raw)):emptyLearning()}
function save(s){localStorage.setItem(storageKey,JSON.stringify(s))}
const same=(a,b)=>['locale','source','version','digest','id'].every(k=>a[k]===b[k]);
export function mountLexicalPanel(anchor,{channel,getSelection=()=>'',defaultTerm='section'}={}){
 if(!['reader','writer','conversation'].includes(channel))throw Error('Unknown channel');
 const host=n('div');host.dataset.lexicalChannel=channel;anchor.append(host);
 const shadow=host.attachShadow({mode:'open'}),style=n('style');
 style.textContent=':host{display:block;min-width:0;margin:16px 0;font:15px/1.5 system-ui;color:inherit}*{box-sizing:border-box}.panel{border:1px solid #8f795980;border-radius:12px;padding:16px;background:transparent;overflow-wrap:anywhere}h2,h3,p{margin:0 0 8px}h2{font:600 22px Georgia}h3{font-size:17px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:8px}label{display:grid;gap:4px;min-width:0}input,select,button{font:inherit;color:inherit;background:transparent;border:1px solid #8f7959;border-radius:6px;padding:8px;min-width:0;max-width:100%;min-height:44px}select option{color:#222;background:#fff}button{cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #b39a66}.actions{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.result{border-top:1px solid #8f795980;padding:12px 0}small{display:block;opacity:.8}input{width:100%}';
 const panel=n('section');panel.className='panel';panel.append(n('h2','Shared dictionary'),n('small','Local research preview · sample dictionary and professional drafts'));
 const grid=n('div');grid.className='grid';
 const field=(title,control)=>{const l=n('label',title);l.append(control);grid.append(l);return control};
 const query=field('Term',n('input'));query.value=defaultTerm;query.maxLength=256;query.dir='auto';
 const select=(title,options)=>{const s=n('select');for(const [value,label]of options){const o=n('option',label);o.value=value;s.append(o)}return field(title,s)};
 const locale=select('Source language',PACK_LOCALES.map(l=>[l,l]));locale.value='en';
 const domain=select('Professional domain',[['','All domains'],...DOMAINS.map(d=>[d,d])]);
 const actions=n('div');actions.className='actions';
 const button=(label,fn,where=actions)=>{const b=n('button',label);b.type='button';b.onclick=fn;where.append(b);return b};
 const local=n('input');local.type='checkbox';local.style.width='auto';local.style.minHeight='0';const localLabel=n('label','Use locally built dictionary and CEFR resources (optional)');localLabel.style.display='flex';localLabel.style.alignItems='center';localLabel.prepend(local);local.disabled=location.hostname!=='127.0.0.1'||location.protocol!=='http:';
 const morph=n('input');morph.type='checkbox';morph.style.width='auto';morph.style.minHeight='0';morph.disabled=true;const morphLabel=n('label','Expand word forms (experimental)');morphLabel.style.display='flex';morphLabel.style.alignItems='center';morphLabel.prepend(morph);
 const advancedControl=n('input');advancedControl.type='checkbox';advancedControl.style.width='auto';advancedControl.style.minHeight='0';advancedControl.disabled=true;const advancedLabel=n('label','Advanced Korean / Arabic analysis (optional local model)');advancedLabel.style.display='flex';advancedLabel.style.alignItems='center';advancedLabel.prepend(advancedControl);
 const contextLabel=n('label','Optional English context for local candidate ranking');const context=n('textarea');context.maxLength=2000;context.rows=2;context.dir='auto';context.style.cssText='width:100%;max-width:100%;font:inherit;color:inherit;background:transparent;border:1px solid #8f7959;border-radius:6px;padding:8px';contextLabel.append(context);
 const semanticControl=n('input');semanticControl.type='checkbox';semanticControl.style.width='auto';semanticControl.style.minHeight='0';semanticControl.disabled=true;const semanticLabel=n('label','Experimental semantic ranking (send only entered context to enabled localhost model)');semanticLabel.style.display='flex';semanticLabel.style.alignItems='center';semanticLabel.prepend(semanticControl);
 const offline=n('details');offline.append(n('summary','Optional offline English starter'));
 const offlineInfo=n('p','Import the locally generated, checksum-pinned WordNet JSON: 143 selected headwords, 1,632 sense records. No full dictionary or level certification. This file is not bundled.');
 const packFile=n('input');packFile.type='file';packFile.accept='.json,application/json';packFile.setAttribute('aria-label','Local starter JSON');
 const offlineState=n('small');offlineState.setAttribute('role','status');offlineState.setAttribute('aria-label','Offline starter status');
 const offlineActions=n('div');offlineActions.className='actions';
 const offlineRun=async fn=>{try{await fn();await refreshOffline();search()}catch(e){offlineState.textContent=e.message}};
 const refreshOffline=async()=>{const packs=await offlineStarterStatus();offlineState.textContent=packs.length?'English starter installed · '+packs[0].senses+' sense records.':'English starter not installed.'};
 button('Import local starter',()=>offlineRun(async()=>{await importStarter(packFile.files?.[0],true);packFile.value=''}),offlineActions);
 button('Remove local starter',()=>offlineRun(()=>removeStarter(true)),offlineActions);
 button('Cache three lab pages offline',async()=>{try{await enableOfflineShell(true);offlineState.textContent='Offline lab pages cached. Test by disconnecting and reloading.'}catch(e){offlineState.textContent=e.message}},offlineActions);
 button('Remove offline page cache',async()=>{try{await disableOfflineShell(true);offlineState.textContent='Offline page cache removed; reload online.'}catch(e){offlineState.textContent=e.message}},offlineActions);
 offline.append(offlineInfo,packFile,offlineActions,offlineState);
 offline.addEventListener('toggle',()=>{if(offline.open)refreshOffline().catch(()=>{offlineState.textContent='Offline storage unavailable.'})});
 const languagePacks=n('details');languagePacks.append(n('summary','Optional offline language packs'));
 const languageCatalog=languagePackCatalog();const packLocale=n('select');packLocale.setAttribute('aria-label','Offline pack language');
 for(const p of languageCatalog){const option=n('option',p.manifest.locale+' · '+p.terms+' selected terms · '+Math.ceil(p.bytes/1024)+' KiB');option.value=p.manifest.locale;packLocale.append(option)}
 const languageInfo=n('p','Locally generated, pinned starter subsets. Not full dictionaries or CEFR grades. Import independently for each language.');
 const languageFile=n('input');languageFile.type='file';languageFile.accept='.json,application/json';languageFile.setAttribute('aria-label','Local language pack JSON');
 const languageState=n('small');languageState.setAttribute('role','status');languageState.setAttribute('aria-label','Offline language pack status');
 const storageState=n('small');storageState.setAttribute('role','status');storageState.setAttribute('aria-label','Offline storage status');
 const storageRefresh=async()=>{const e=await offlineStorageEstimate();storageState.textContent=e.available?'Browser origin usage: '+Math.ceil(e.usage/1024)+' KiB / estimated quota '+Math.ceil(e.quota/1024)+' KiB. '+(e.persistent===true?'Persistent storage granted.':e.persistent===false?'Storage subject to eviction.':'Persistence status unknown.'):'Storage estimate unavailable.'};
 const languageActions=n('div');languageActions.className='actions';let packGeneration=0;
 const refreshLanguage=async()=>{const g=++packGeneration,l=packLocale.value,p=languageCatalog.find(x=>x.manifest.locale===l);if(!p){languageState.textContent='No verified language pack available.';return}try{const list=await languagePackStatus(l);if(g!==packGeneration)return;languageState.textContent=l+(list.length?' installed · '+list[0].senses+' sense records.':' not installed.')+' '+p.manifest.license+' · '+p.attribution}catch(e){if(g===packGeneration)languageState.textContent=l+' unavailable: '+e.message}};
 const performLanguage=async(action)=>{const l=packLocale.value;try{await action(l);languageFile.value='';await refreshLanguage();search()}catch(e){languageState.textContent=l+' · '+e.message}};
 button('Import language pack',()=>performLanguage(l=>importLanguagePack(l,languageFile.files?.[0],true)),languageActions);
 button('Remove language pack',()=>performLanguage(l=>removeLanguagePack(l,true)),languageActions);
 button('Check offline storage',storageRefresh,languageActions);
 button('Request persistent storage',async()=>{try{const r=await requestOfflinePersistence(true);await storageRefresh();storageState.textContent+=' '+(r.granted?'Persistence granted by browser.':r.supported?'Persistence not granted.':'Persistence request unsupported.')}catch{storageState.textContent='Storage permission request failed.'}},languageActions);
 packLocale.onchange=()=>{languageFile.value='';refreshLanguage()};languagePacks.addEventListener('toggle',()=>{if(languagePacks.open)refreshLanguage()});
 languagePacks.append(languageInfo,packLocale,languageFile,languageActions,languageState,storageState);if(!languageCatalog.length){packLocale.disabled=true;languageFile.disabled=true;for(const b of languageActions.querySelectorAll('button'))b.disabled=true;}
 const fullPack=n('details');fullPack.append(n('summary','Optional full offline English dictionary'));
 const fullFile=n('input');fullFile.type='file';fullFile.multiple=true;fullFile.accept='.json,application/json';fullFile.setAttribute('aria-label','Full dictionary manifest and shards');
 const fullState=n('small');fullState.setAttribute('role','status');fullState.setAttribute('aria-label','Full offline dictionary status');
 const fullActions=n('div');fullActions.className='actions';
 const refreshFull=async()=>{try{const r=await fullPackStatus();fullState.textContent=r.state==='ready'?'Full dictionary manifest installed · '+r.forms+' exact forms · '+Math.ceil(r.bytes/1024)+' KiB. Shards verified on lookup.':r.state==='missing'?'Full dictionary not installed.':'Full dictionary manifest not yet approved.'}catch(e){fullState.textContent=e.message}};
 button('Import full English dictionary',async()=>{try{fullState.textContent='Verifying all local shards…';await importFullPack(fullFile.files,true);fullFile.value='';await refreshFull();search()}catch(e){fullState.textContent=e.message}},fullActions);
 button('Remove full English dictionary',async()=>{try{await removeFullPack(true);await refreshFull();search()}catch(e){fullState.textContent=e.message}},fullActions);
 fullPack.append(n('p','Local research only. Select the generated manifest and 64 JSON shards together. Each query loads one verified shard. Full and starter feedback identities remain separate.'),fullFile,fullActions,fullState);
 fullPack.addEventListener('toggle',()=>{if(fullPack.open)refreshFull()});
 if(!FULL_PACK_PIN){fullFile.disabled=true;for(const b of fullActions.querySelectorAll('button'))b.disabled=true}
 const fullLanguages=n('details');fullLanguages.append(n('summary','Complete language dictionaries (V0.4e research)'));
 const fullCatalog=fullPackCatalog(),fullLocale=n('select');fullLocale.setAttribute('aria-label','Complete dictionary language');
 for(const p of fullCatalog){const option=n('option',p.locale+' · '+p.forms.toLocaleString('en-US')+' exact forms · '+(p.totalShardBytes/1000000).toFixed(1)+' MB');option.value=p.locale;fullLocale.append(option)}
 const fullLanguageFile=n('input');fullLanguageFile.type='file';fullLanguageFile.multiple=true;fullLanguageFile.accept='.json,application/json';fullLanguageFile.setAttribute('aria-label','Complete language manifest and shards');
 const fullLanguageState=n('small');fullLanguageState.setAttribute('role','status');fullLanguageState.setAttribute('aria-label','Complete dictionary status');
 const fullLanguageActions=n('div');fullLanguageActions.className='actions';let fullLanguageGeneration=0;
 const refreshFullLanguage=async()=>{const g=++fullLanguageGeneration,l=fullLocale.value;if(!l){fullLanguageState.textContent='No verified complete resource available.';return}try{const r=await fullLanguageStatus(l);if(g!==fullLanguageGeneration)return;fullLanguageState.textContent=l+' '+r.state+(r.version?' · '+r.version:'')+(r.forms?' · '+r.forms+' exact forms · '+r.shards+' shards.':'')}catch(e){if(g===fullLanguageGeneration)fullLanguageState.textContent=e.message}};
 const importComplete=button('Import complete dictionary',async()=>{const l=fullLocale.value;importComplete.disabled=true;removeComplete.disabled=true;fullLocale.disabled=true;fullLanguageState.textContent='Verifying all local shards…';try{await importFullLanguage(l,fullLanguageFile.files,true);fullLanguageFile.value='';await refreshFullLanguage();search()}catch(e){fullLanguageState.textContent=e.message}finally{importComplete.disabled=false;removeComplete.disabled=false;fullLocale.disabled=false}},fullLanguageActions);
 const removeComplete=button('Remove complete dictionary',async()=>{const l=fullLocale.value;try{await removeFullLanguage(l,true);await refreshFullLanguage();search()}catch(e){fullLanguageState.textContent=e.message}},fullLanguageActions);
 const repairPlan=button('Check reusable shards',async()=>{const l=fullLocale.value;try{const p=await planFullLanguageRepair(l,Array.from(fullLanguageFile.files||[]).find(f=>f.name==='manifest.json'));if(l!==fullLocale.value)return;fullLanguageState.textContent='Reuse '+(p.reusableBytes/1000000).toFixed(2)+' MB; required '+p.required.length+' shards ('+(p.requiredBytes/1000000).toFixed(2)+' MB). '+(p.required.map(s=>s.file).join(', ')||'No damaged or missing shards.')}catch(e){fullLanguageState.textContent=e.message}},fullLanguageActions);
 const repairComplete=button('Apply verified shard repair',async()=>{const l=fullLocale.value;try{await repairFullLanguage(l,fullLanguageFile.files,true);fullLanguageFile.value='';await refreshFullLanguage();search()}catch(e){fullLanguageState.textContent=e.message}},fullLanguageActions);
 fullLocale.onchange=()=>{fullLanguageFile.value='';refreshFullLanguage()};fullLanguages.addEventListener('toggle',()=>{if(fullLanguages.open)refreshFullLanguage()});
 fullLanguages.append(n('p','Select a pinned package revision manifest and its shards. For upgrades or repairs, check reusable shards first; applying a different pinned revision requires explicit action. Complete resources stay local. Only a bounded range shard is read during lookup; no proficiency inference.'),fullLocale,fullLanguageFile,fullLanguageActions,fullLanguageState);
 if(!fullCatalog.length){fullLocale.disabled=true;fullLanguageFile.disabled=true;importComplete.disabled=true;removeComplete.disabled=true;repairPlan.disabled=true;repairComplete.disabled=true}
 const study=n('details');study.append(n('summary','English frequency study lists (5k / 20k / 50k)'));
 const studyFile=n('input');studyFile.type='file';studyFile.accept='.json,application/json';studyFile.setAttribute('aria-label','Local English study list JSON');
 const studyState=n('small');studyState.setAttribute('role','status');studyState.setAttribute('aria-label','Study list status');
 const studyActions=n('div');studyActions.className='actions';
 const refreshStudy=async()=>{try{const s=await studyListStatus();studyState.textContent=s?s.forms+' frequency-ranked forms installed.':'No study list installed.'}catch(e){studyState.textContent=e.message}};
 const studyImport=button('Import study list',async()=>{studyImport.disabled=true;studyRemove.disabled=true;try{await importStudyList(studyFile.files?.[0],true);studyFile.value='';await refreshStudy();search()}catch(e){studyState.textContent=e.message}finally{studyImport.disabled=false;studyRemove.disabled=false}},studyActions);
 const studyRemove=button('Remove study list',async()=>{try{await removeStudyList(true);await refreshStudy();search()}catch(e){studyState.textContent=e.message}},studyActions);
 study.append(n('p','Frequency-ranked forms matched to WordNet; optional exact CEFR-J headword/POS records. Frequency rank is not a proficiency level. This list supplements a dictionary and contains no definitions.'),studyFile,studyActions,studyState);
 study.addEventListener('toggle',()=>{if(study.open)refreshStudy()});
 const freqBox=n('details');freqBox.append(n('summary','Multilingual frequency learning lists'));
 const freqCatalog=frequencyCatalog(),freqLocale=n('select');freqLocale.setAttribute('aria-label','Frequency list language');
 for(const p of freqCatalog){const option=n('option',p.locale+' · '+p.matchedForms.toLocaleString('en-US')+' available forms');option.value=p.locale;freqLocale.append(option)}
 const freqTier=n('select');freqTier.setAttribute('aria-label','Frequency list size');
 for(const t of [5000,20000,50000]){const option=n('option',t.toLocaleString('en-US')+' forms (up to available)');option.value=String(t);freqTier.append(option)}
 const freqFile=n('input');freqFile.type='file';freqFile.accept='.json,application/json';freqFile.setAttribute('aria-label','Local frequency list JSON');
 const freqStatus=n('small');freqStatus.setAttribute('role','status');freqStatus.setAttribute('aria-label','Frequency list status');
 const freqActions=n('div');freqActions.className='actions';let freqGeneration=0;
 const refreshFreq=async()=>{const g=++freqGeneration,l=freqLocale.value;if(!l){freqStatus.textContent='No verified frequency list available.';return}try{const r=await frequencyStatus(l);if(g!==freqGeneration)return;freqStatus.textContent=l+(r?' · '+r.forms+' frequency-ranked forms installed. Selected tier: '+r.tier+'.':' · not installed.')}catch(e){if(g===freqGeneration)freqStatus.textContent=e.message}};
 const freqImport=button('Import frequency list',async()=>{const l=freqLocale.value;freqImport.disabled=true;freqRemove.disabled=true;freqLocale.disabled=true;freqTier.disabled=true;try{await importFrequency(l,freqFile.files?.[0],Number(freqTier.value),true);freqFile.value='';await refreshFreq();search()}catch(e){freqStatus.textContent=e.message}finally{freqImport.disabled=false;freqRemove.disabled=false;freqLocale.disabled=false;freqTier.disabled=false}},freqActions);
 const freqRemove=button('Remove frequency list',async()=>{try{await removeFrequency(freqLocale.value,true);await refreshFreq();search()}catch(e){freqStatus.textContent=e.message}},freqActions);
 freqLocale.onchange=()=>{freqFile.value='';refreshFreq()};freqBox.addEventListener('toggle',()=>{if(freqBox.open)refreshFreq()});
 freqBox.append(n('p','Exact forms matched to an existing dictionary. Choose up to 5k, 20k or 50k per language. No inferred CEFR levels; Chinese scripts share a source frequency list.'),freqLocale,freqTier,freqFile,freqActions,freqStatus);
 if(!freqCatalog.length){freqLocale.disabled=true;freqTier.disabled=true;freqFile.disabled=true;freqImport.disabled=true;freqRemove.disabled=true}
 const migration=n('details');migration.append(n('summary','English edition feedback migration (2024 → 2025)'));
 const migrationFile=n('input');migrationFile.type='file';migrationFile.accept='.json,application/json';migrationFile.setAttribute('aria-label','Verified edition difference JSON');
 const migrationState=n('small');migrationState.setAttribute('role','status');migrationState.setAttribute('aria-label','Edition migration status');
 const migrationActions=n('div');migrationActions.className='actions';let migrationBytes=null,migrationBase=null,migrationGeneration=0;
 const resetMigration=()=>{migrationGeneration++;migrationBytes=null;migrationBase=null;migrate.disabled=true};
 const previewMigration=button('Preview edition migration',async()=>{resetMigration();const g=migrationGeneration;try{
  const file=migrationFile.files?.[0];if(!file||file.size>8000000)throw Error('Select the pinned edition difference JSON');
  const target=await fullLanguageStatus('en');if(!['v04e-1','v04e-2'].includes(target.version))throw Error('Install the verified 2025 target dictionary first');
  const bytes=await file.arrayBuffer(),current=load(),base=exportLearning(current,true),p=await previewEditionMigration(current,bytes);
  if(g!==migrationGeneration)return;migrationBytes=bytes;migrationBase=base;
  migrationState.textContent='Eligible '+p.eligible+' · add '+p.added+' · existing '+p.unchanged+' · conflicts kept '+p.conflicts+' · changed '+p.changed+' · old-only '+p.oldOnly+' · unknown '+p.unknown+'. Old records retained.';
  migrate.disabled=p.added===0;
 }catch(e){if(g===migrationGeneration)migrationState.textContent=e.message}},migrationActions);
 const migrate=button('Apply reviewed edition migration',async()=>{const g=migrationGeneration,bytes=migrationBytes,base=migrationBase;migrate.disabled=true;try{
  if(!bytes||exportLearning(load(),true)!==base)throw Error('Feedback changed; preview again');
  const target=await fullLanguageStatus('en');if(!['v04e-1','v04e-2'].includes(target.version))throw Error('Install the verified 2025 target dictionary first');
  const p=await applyEditionMigration(load(),bytes,true);
  if(g!==migrationGeneration||exportLearning(load(),true)!==base)throw Error('Feedback changed; preview again');
  save(p.merged);resetMigration();migrationFile.value='';migrationState.textContent='Migrated '+p.added+' unchanged senses; old records and conflicts retained.';search();
 }catch(e){if(g===migrationGeneration){resetMigration();migrationState.textContent=e.message}}},migrationActions);
 migrate.disabled=true;migrationFile.onchange=()=>{resetMigration();migrationState.textContent='Preview required.'};
 migration.append(n('p','Explicit local migration only. Same source sense ID and exact definitions, forms and metadata required. Changed and old-only senses remain in the original feedback history. No proficiency inference.'),migrationFile,migrationActions,migrationState);
 if(!migrationAvailable()){migrationFile.disabled=true;previewMigration.disabled=true}
 const proBox=n('details');proBox.append(n('summary','Professional terminology sources (research)'));
 const proCatalog=professionalCatalog(),proSource=n('select');proSource.setAttribute('aria-label','Professional terminology source');
 for(const p of proCatalog){const o=n('option',p.source.toUpperCase()+' · '+p.concepts.toLocaleString('en-US')+' candidates');o.value=p.source;proSource.append(o)}
 const proFile=n('input');proFile.type='file';proFile.accept='.json,application/json';proFile.setAttribute('aria-label','Local professional index JSON');
 const proState=n('small');proState.setAttribute('role','status');proState.setAttribute('aria-label','Professional index status');
 const proActions=n('div');proActions.className='actions';let proGeneration=0;
 const refreshPro=async()=>{const g=++proGeneration,s=proSource.value;if(!s){proState.textContent='No verified index available.';return}try{const p=await professionalStatus(s);if(g===proGeneration)proState.textContent=s+(p?' · '+p.concepts+' candidate concepts installed.':' · not installed.')}catch(e){if(g===proGeneration)proState.textContent=e.message}};
 const proImport=button('Import professional index',async()=>{const s=proSource.value;proImport.disabled=true;proRemove.disabled=true;proSource.disabled=true;try{await importProfessionalIndex(s,proFile.files?.[0],true);proFile.value='';await refreshPro();search()}catch(e){proState.textContent=e.message}finally{proImport.disabled=false;proRemove.disabled=false;proSource.disabled=false}},proActions);
 const proRemove=button('Remove professional index',async()=>{try{await removeProfessionalIndex(proSource.value,true);await refreshPro();search()}catch(e){proState.textContent=e.message}},proActions);
 proSource.onchange=()=>{proFile.value='';refreshPro()};proBox.addEventListener('toggle',()=>{if(proBox.open)refreshPro()});
 proBox.append(n('p','Exact source-attested English names only. These are unreviewed terminology candidates, not bilingual definitions or learning grades. Source links require a connection.'),proSource,proFile,proActions,proState);
 if(!proCatalog.length){proSource.disabled=true;proFile.disabled=true;proImport.disabled=true;proRemove.disabled=true}
 const backup=n('details');backup.append(n('summary','Learning feedback backup'));
 const backupInfo=n('p','Export or merge sense-specific feedback on this device. Imports preserve existing decisions when they conflict. No text, dictionary definitions, account data or automatic cross-version migration.');
 const backupFile=n('input');backupFile.type='file';backupFile.accept='.json,application/json';backupFile.setAttribute('aria-label','Learning backup JSON');
 const backupState=n('small');backupState.setAttribute('role','status');backupState.setAttribute('aria-label','Learning backup status');
 const backupActions=n('div');backupActions.className='actions';
 let pendingBackup=null,previewBase=null,previewGeneration=0;
 const resetPreview=()=>{previewGeneration++;pendingBackup=null;previewBase=null;commitBackup.disabled=true};
 button('Export learning feedback',()=>{try{const raw=exportLearning(load(),true);const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=n('a');a.href=url;a.download='pareno-learning-feedback-v1.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);backupState.textContent='Local backup export requested.'}catch(e){backupState.textContent=e.message}},backupActions);
 button('Preview backup merge',async()=>{resetPreview();const generation=previewGeneration;try{const file=backupFile.files?.[0];if(!file||file.size>12_000_000)throw Error('Select a valid learning backup JSON under 12 MB.');const incoming=parseLearningBackup(await file.text());if(generation!==previewGeneration)return;const current=load();const preview=previewLearningMerge(current,incoming);pendingBackup=incoming;previewBase=exportLearning(current,true);commitBackup.disabled=false;backupState.textContent='Preview: '+preview.added+' new, '+preview.unchanged+' unchanged, '+preview.conflicts+' conflicts (existing decisions kept).'}catch(e){if(generation===previewGeneration)backupState.textContent=e.message}},backupActions);
 const commitBackup=button('Merge reviewed backup',()=>{try{if(!pendingBackup)throw Error('Preview a backup first.');const current=load();if(exportLearning(current,true)!==previewBase){resetPreview();throw Error('Local feedback changed. Preview again.')}const merged=mergeLearning(current,pendingBackup,true);save(merged.merged);resetPreview();backupFile.value='';backupState.textContent='Merged '+merged.added+' new records; '+merged.conflicts+' conflicts kept unchanged.';search()}catch(e){backupState.textContent=e.message}},backupActions);commitBackup.disabled=true;
 backupFile.onchange=()=>{resetPreview();backupState.textContent='Preview the selected backup before merging.'};
 const clearConsent=n('input');clearConsent.type='checkbox';clearConsent.style.width='auto';clearConsent.style.minHeight='0';
 const clearLabel=n('label','Confirm deletion of all shared dictionary learning feedback');clearLabel.style.display='flex';clearLabel.style.alignItems='center';clearLabel.prepend(clearConsent);
 const clearButton=button('Clear all learning feedback',()=>{if(!clearConsent.checked)return;try{localStorage.removeItem(storageKey);resetPreview();clearConsent.checked=false;clearButton.disabled=true;backupState.textContent='Shared dictionary learning feedback cleared on this browser origin.';search()}catch(e){backupState.textContent=e.message}},backupActions);clearButton.disabled=true;clearConsent.onchange=()=>{clearButton.disabled=!clearConsent.checked};
 backup.append(backupInfo,backupFile,clearLabel,backupActions,backupState);
 const adaptive=n('details');adaptive.append(n('summary','Adaptive review assistance'));
 const reviewMode=n('select');reviewMode.setAttribute('aria-label','Review presentation');for(const [v,t] of [['source','Original dictionary order'],['review','Prioritize saved unfamiliar and unsure senses']]){const option=n('option',t);option.value=v;reviewMode.append(option)}
 const reviewState=n('small');reviewState.setAttribute('role','status');reviewState.setAttribute('aria-label','Review summary');
 const refreshReview=()=>{try{const r=reviewSummary(load(),locale.value);reviewState.textContent='Saved decisions: '+r.unfamiliar+' unfamiliar · '+r.unsure+' unsure · '+r.known+' known. Includes historical senses; not a proficiency score.'}catch{reviewState.textContent='Learning feedback unavailable.'}};
 adaptive.append(n('p','Optional review ordering changes presentation only. All candidates remain visible, including known senses. No assumed mastery or automatic sense selection.'),reviewMode,reviewState);
 const difficulty=n('details');difficulty.append(n('summary','Personal difficulty ratings'));
 const difficultyEnabled=n('input');difficultyEnabled.type='checkbox';difficultyEnabled.setAttribute('aria-label','Show personal difficulty controls');
 const difficultyLabel=n('label','Show optional difficulty controls on dictionary senses ');difficultyLabel.append(difficultyEnabled);
 const difficultyStatus=n('small');difficultyStatus.setAttribute('role','status');difficultyStatus.setAttribute('aria-label','Personal difficulty status');
 const difficultyActions=n('div');difficultyActions.className='actions';
 const difficultyConsent=n('input');difficultyConsent.type='checkbox';difficultyConsent.setAttribute('aria-label','Confirm deletion of all difficulty ratings');
 const consentLabel=n('label','Delete all difficulty ratings on this browser origin ');consentLabel.append(difficultyConsent);
 const clearRatings=button('Clear difficulty ratings',async()=>{if(!difficultyConsent.checked)return;try{await clearDifficulty(true);difficultyConsent.checked=false;clearRatings.disabled=true;await search();difficultyStatus.textContent='Difficulty ratings cleared. Familiarity feedback retained.'}catch(e){difficultyStatus.textContent=e.message}},difficultyActions);
 clearRatings.disabled=true;difficultyConsent.onchange=()=>{clearRatings.disabled=!difficultyConsent.checked};
 let currentRatings=new Map();let ratingsAvailable=false;
 difficultyEnabled.onchange=()=>search();
 const difficultyBackup=n('details');difficultyBackup.append(n('summary','Difficulty backup and edition migration'));
 const dbFile=n('input');dbFile.type='file';dbFile.accept='.json,application/json';dbFile.setAttribute('aria-label','Difficulty backup or edition map JSON');
 const dbStatus=n('small');dbStatus.setAttribute('role','status');dbStatus.setAttribute('aria-label','Difficulty backup status');
 const dbActions=n('div');dbActions.className='actions';let dbPending=null,dbGeneration=0;
 const resetDB=()=>{dbGeneration++;dbPending=null;dbApply.disabled=true};
 button('Export difficulty backup',async()=>{try{const raw=exportDifficulty(await difficultyRows(),true);const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=n('a');a.href=url;a.download='pareno-difficulty-v1.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);dbStatus.textContent='Local difficulty export requested.'}catch(e){dbStatus.textContent=e.message}},dbActions);
 const previewDB=async(migrateEdition)=>{resetDB();const g=dbGeneration;try{
  const file=dbFile.files?.[0];if(!file||file.size>12000000)throw Error('Select a valid local JSON file');
  if(migrateEdition){const target=await fullLanguageStatus('en');if(!['v04e-1','v04e-2'].includes(target.version))throw Error('Install the verified 2025 target dictionary first')}
  const current=await difficultyRows(),p=migrateEdition?await previewDifficultyMigration(current,await file.arrayBuffer()):previewDifficultyMerge(current,parseDifficultyBackup(await file.text()));
  if(g!==dbGeneration)return;dbPending={current,merged:p.merged,migrateEdition,added:p.added};
  dbStatus.textContent='Preview: '+p.added+' new, '+p.unchanged+' unchanged, '+p.conflicts+' conflicts kept.'+(migrateEdition?' Changed '+p.changed+'; old-only '+p.oldOnly+'; unknown '+p.unknown+'.':'');
  dbApply.disabled=p.added===0;
 }catch(e){if(g===dbGeneration)dbStatus.textContent=e.message}};
 button('Preview difficulty backup',()=>previewDB(false),dbActions);
 button('Preview difficulty edition migration',()=>previewDB(true),dbActions);
 const dbApply=button('Apply reviewed difficulty changes',async()=>{const p=dbPending;if(!p)return;dbApply.disabled=true;try{
  if(p.migrateEdition){const target=await fullLanguageStatus('en');if(!['v04e-1','v04e-2'].includes(target.version))throw Error('Install the verified 2025 target dictionary first')}
  if(p!==dbPending)throw Error('Preview changed; preview again');
  await commitDifficultyPreview(p.current,p.merged,true);resetDB();dbFile.value='';await search();dbStatus.textContent='Applied '+p.added+' ratings; familiarity and existing decisions retained.';
 }catch(e){resetDB();dbStatus.textContent=e.message}},dbActions);
 dbApply.disabled=true;dbFile.onchange=()=>{resetDB();dbStatus.textContent='Preview required.'};
 difficultyBackup.append(n('p','Separate local backup; conflicts retain current ratings. Edition migration requires the pinned WordNet comparison and only copies unchanged senses.'),dbFile,dbActions,dbStatus);
 difficulty.append(n('p','Optional self-reported effort, separate from familiarity and CEFR. Stored on this browser origin only.'),difficultyLabel,consentLabel,difficultyActions,difficultyStatus,difficultyBackup);
 const status=n('p');status.setAttribute('role','status');const results=n('div');results.setAttribute('aria-live','polite');let generation=0;
 let reviewCards=[];
 function applyReview(){
  refreshReview();
  if(reviewMode.value!=='review')return;
  try{
   const ranked=organizeReview(load(),reviewCards.map(r=>r.ref),'review');
   // Only reorder existing sense cards; metadata/grade cards remain separate.
   const fragment=document.createDocumentFragment();for(const r of ranked)fragment.append(reviewCards[r.index].card);
   results.prepend(fragment);
  }catch{reviewState.textContent='Review ordering unavailable; dictionary results retained.'}
 }
 reviewMode.onchange=()=>{if(reviewMode.value==='source')search();else applyReview()};
 adaptive.addEventListener('toggle',()=>{if(adaptive.open)refreshReview()});
 function renderRow(row,ref){
  const card=n('article');card.className='result';const title=n('h3',row.term+' · '+row.gloss);title.dir='auto';card.append(title,n('small',row.scope),n('p',row.definition),n('small','Sense-specific CEFR: not assigned'));
  const state=n('small');const refresh=()=>{try{state.textContent='Feedback: '+(load().items.find(x=>same(x,ref))?.state??'not recorded')}catch{state.textContent='Local storage unavailable; feedback not saved'}};refresh();card.append(state);
  const buttons=n('div');buttons.className='actions';for(const [label,value]of [['Save as known','known'],['Save as unfamiliar','unfamiliar'],['Save as unsure','unsure'],['Remove feedback',null]])button(label,()=>{try{const old=load();save(value?recordLearning(old,ref,value,true):deleteLearning(old,ref,true));refresh();applyReview();status.textContent='Explicit feedback saved on this browser origin only.'}catch{status.textContent='Feedback could not be saved.'}},buttons);
  card.append(buttons);
  if(difficultyEnabled.checked){
   const rating=n('select');rating.setAttribute('aria-label','Experienced difficulty for this sense');
   for(const [value,label]of [['','Not rated'],['easy','Easy'],['effortful','Effortful'],['hard','Hard']]){const option=n('option',label);option.value=value;rating.append(option)}
   const k=senseKey(ref);rating.value=currentRatings.get(k)||'';rating.disabled=!ratingsAvailable;
   rating.onchange=async()=>{const value=rating.value,previous=currentRatings.get(k)||'';rating.disabled=true;try{await setDifficulty(ref,value||null,true);if(value)currentRatings.set(k,value);else currentRatings.delete(k);difficultyStatus.textContent='Explicit difficulty rating saved. Familiarity unchanged.'}catch(e){rating.value=previous;difficultyStatus.textContent=e.message}finally{rating.disabled=!ratingsAvailable}};
   const label=n('label','Experienced difficulty ');label.append(rating);card.append(label);
  }
  results.append(card);reviewCards.push({card,ref});
 }
 async function search(){
  const g=++generation,term=query.value.trim(),lang=locale.value,selected=domain.value;results.replaceChildren();reviewCards=[];refreshReview();status.textContent='';if(!term){status.textContent='Enter a word or phrase.';return}
  try{
   if(difficultyEnabled.checked){try{const r=await loadDifficulty();if(g!==generation)return;currentRatings=r;ratingsAvailable=true;difficultyStatus.textContent=r.size+' saved sense difficulty ratings.'}catch(e){if(g!==generation)return;currentRatings=new Map();ratingsAvailable=false;difficultyStatus.textContent='Difficulty ratings unavailable.'}}
   let general=null;try{general=await generalPack()}catch{}
   const professional=['en','zh-Hans'].includes(lang)?lookupDomain({term,locale:lang,domain:selected||null}):[];
   const matches=selected||!general?[]:general.entries.filter(e=>e.lang===lang&&normalized(e.term,lang)===normalized(term,lang));
   const prepared=await Promise.all(professional.map(async e=>({row:{...e,scope:'Professional draft · '+e.domain+' · unreviewed'},ref:{locale:'en',source:e.source,version:DOMAIN_VERSION,digest:await hash(JSON.stringify([e.id,e.term,e.gloss,e.definition,e.version])),id:e.id}})));
   if(g!==generation)return;
   for(const e of matches)renderRow({term:e.term,gloss:e.glosses['zh-Hans']||e.glosses.en||e.term,definition:e.definition,scope:'Original general sample · unreviewed'}, {locale:e.lang,source:general.id,version:general.version,digest:general.digest,id:e.senseId});
   for(const {row,ref}of prepared)renderRow(row,ref);
   status.textContent=(matches.length+prepared.length)+' candidate senses. '+(!general?'General sample unavailable. ':'')+'No automatic sense selection or proficiency inference.';
   if(!selected&&lang==='en'){
    try{
     const starter=await lookupStarter(channel,lang,term);if(g!==generation)return;
     for(const s of starter)renderRow({term,gloss:'English definition',definition:s.definitions.join(' / '),scope:'Offline starter · '+s.source+' · '+s.license+' · '+s.attribution},{locale:s.locale,source:s.source,version:s.version,digest:s.digest,id:s.id});
     if(starter.length)status.textContent+=' Offline starter: '+starter.length+' candidates.';
    }catch(e){if(g!==generation)return;status.textContent+=' Offline starter storage unavailable.'}
   }
   if(!selected&&lang==='en'){
    try{
     const full=await lookupFullPack(term);if(g!==generation)return;
     for(const s of full)renderRow({term,gloss:s.reading||'English definition',definition:s.definitions.join(' / '),scope:'Full offline dictionary · '+s.source+' · '+s.license+' · '+s.attribution},{locale:s.locale,source:s.source,version:s.version,digest:s.digest,id:s.id});
     if(full.length)status.textContent+=' Full offline dictionary: '+full.length+' candidates.';
    }catch(e){if(g===generation)status.textContent+=' Full offline dictionary unavailable.'}
   }
   if(!selected&&lang!=='en'){
    try{
     const pack=await lookupLanguagePack(channel,lang,term);if(g!==generation)return;
     for(const s of pack)renderRow({term,gloss:s.reading||'English definition',definition:s.definitions.join(' / '),scope:'Offline language pack · '+s.source+' · '+s.license+' · '+s.attribution},{locale:s.locale,source:s.source,version:s.version,digest:s.digest,id:s.id});
     if(pack.length)status.textContent+=' Offline language pack: '+pack.length+' candidates.';
    }catch(e){if(g!==generation)return;status.textContent+=' Offline language pack storage unavailable.'}
   }
   if(!selected){
    try{
     const complete=await lookupFullLanguage(lang,term);if(g!==generation)return;
     for(const s of complete.slice(0,100))renderRow({term:s.term,gloss:s.gloss||s.reading||(s.kind==='translation'?'English translation equivalents':'English definition'),definition:s.definitions.join(' / '),scope:'Complete offline dictionary · '+s.source+' · '+s.license+' · '+s.attribution+(s.kind==='translation'?' · Translation equivalents, not definitions':'')},{locale:s.locale,source:s.source,version:s.version,digest:s.feedbackDigest||s.packDigest,id:s.id});
     if(complete.length)status.textContent+=' Complete offline dictionary: '+complete.length+' candidates.'+(complete.length>100?' First 100 displayed.':'');
    }catch(e){if(g!==generation)return;status.textContent+=' Complete offline dictionary unavailable.'}
   }
   if(lang==='en'&&!selected){
    try{const item=await lookupStudyTerm(term);if(g!==generation)return;if(item){const info=n('article');info.className='result';info.append(n('h3','English study list'),n('p','Matched frequency rank: '+item.rank+' · Zipf frequency: '+item.zipf),n('small','wordfreq 3.1.1 · Robyn Speer · CC BY-SA 4.0'));if(item.grades.length){for(const grade of item.grades)info.append(n('p','CEFR-J 1.6 · '+grade.pos+' · '+grade.level));info.append(n('small','The CEFR-J Wordlist Version 1.6. Compiled by Yukio Tono, Tokyo University of Foreign Studies. Headword/POS records only.'))}else info.append(n('small','No exact CEFR-J grade record.'));results.append(info)}}catch(e){if(g===generation)status.textContent+=' Study list storage unavailable.'}
   }
   if(lang!=='en'&&!selected){
    try{const item=await lookupFrequency(lang,term);if(g!==generation)return;if(item){const info=n('article');info.className='result';info.append(n('h3','Multilingual frequency list'),n('p','Matched frequency rank: '+item.rank+' · Zipf frequency: '+item.zipf),n('small',item.source+' '+item.version+' · Robyn Speer · CC BY-SA 4.0'),n('small',item.scriptScope+' · Not a CEFR level.'));results.append(info)}}catch(e){if(g!==generation)return;status.textContent+=' Frequency list storage unavailable.'}
   }
   if(lang==='en'&&!selected){
    try{const candidates=await lookupProfessional(term);if(g!==generation)return;
     for(const item of candidates.slice(0,50)){const card=n('article');card.className='result';const link=n('a','Source record');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';card.append(n('h3',item.term),n('p','Source-attested professional name · '+item.source.toUpperCase()),n('small',item.domains.join(' / ')+' · Unreviewed; no definition or CEFR grade assigned.'),link);results.append(card)}
     if(candidates.length)status.textContent+=' Professional name candidates: '+candidates.length+(candidates.length>50?' (first 50 displayed).':'.');
    }catch(e){if(g!==generation)return;status.textContent+=' Professional index unavailable.'}
   }
   if(local.checked&&!local.disabled){
    try{
     const response=await fetch('/api/lexical',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({term,locale:lang,expand:morph.checked&&!morph.disabled,...(advancedControl.checked&&!advancedControl.disabled?{advanced:true}:{}),...(semanticControl.checked&&!semanticControl.disabled&&context.value.trim()?{semantic:true,semanticContext:context.value}:{})}),credentials:'omit',cache:'no-store',redirect:'error'});
     if(!response.ok)throw Error('Local index unavailable or rejected');const data=await response.json();if(g!==generation)return;
     const ranked=rankContext(data.senses,context.value,term);
     const order=data.semanticOrder;const semanticValid=Array.isArray(order)&&order.length===data.senses.length&&new Set(order).size===order.length&&order.every(i=>Number.isInteger(i)&&i>=0&&i<order.length)&&data.semanticStatus==='experimental similarity ordering';
     if(semanticValid){ranked.ranked=order.map(i=>({sense:data.senses[i],evidence:[]}));ranked.grade='experimental model ordering';}
     if(data.semanticStatus)status.textContent+=' Semantic model: '+data.semanticStatus+'.';
     if(!selected)for(const {sense:s,evidence} of ranked.ranked)renderRow({term:s.term,gloss:s.gloss||s.reading||(s.kind==='translation'?'English translation equivalents':'English definitions'),definition:s.definitions.join(' / '),scope:'Local research · '+s.source+' · '+s.license+' · '+s.attribution+(s.kind==='translation'?' · Translation equivalents, not definitions':s.kind==='definition'?' · Learner dictionary definition':'')+(s.match?.method==='expanded'?' · Expanded form: '+s.match.form+' ('+s.match.evidence.map(e=>e.method).join(', ')+')':'')+(ranked.grade!=='abstain'&&evidence.length?' · Context overlap: '+evidence.join(', '):'')},{locale:s.locale,source:s.source,version:s.version,digest:s.digest,id:s.id});
     if(data.grades.length){const grades=n('article');grades.className='result';grades.append(n('h3','CEFR-J 1.6 · headword/POS records'));for(const v of data.grades)grades.append(n('p',v.term+' · '+v.pos+' · '+v.level),n('small',v.attribution));grades.append(n('small','Wordlist levels, not a sense grade or learner proficiency.'));results.append(grades)}
     if(data.advancedStatus){const analysis=n('div');analysis.append(n('h3','Advanced morphology'),n('small',data.advancedStatus+' · model candidates, not confirmed lemmas or roots'));for(const a of data.advancedAnalysis||[]){const line=n('p',[a.surface,a.form,a.lemmaCandidate,a.rootCandidate,a.pos].filter(Boolean).join(' · '));line.dir='auto';analysis.append(line,n('small',a.source+' '+a.version+' · '+(a.modelVersion||'')))}results.prepend(analysis)}
     if(data.morphology?.length){const info=n('div');info.append(n('small','Candidate forms: '+data.morphology.map(m=>m.form+' ['+m.method+']').join(' · ')));results.prepend(info)}
     if(context.value.trim())status.textContent+=' Context ranking: '+ranked.grade+' (not a probability).';
     if(data.expansionTruncated)status.textContent+=' Expansion limited.';
     status.textContent+=' Local sources: '+(data.resources.join(', ')||'none')+'. '+(data.unavailable.length?'Unavailable: '+data.unavailable.join(', ')+'. ':'')+(data.sensesTruncated||data.gradesTruncated?'Results limited to 100 per source. ':'');
    }catch(e){if(g===generation)status.textContent+=' Local research resources unavailable; samples retained.'}
   }
  }catch(e){if(g===generation)status.textContent=e.message}
  finally{if(g===generation)applyReview()}
 }
 button('Look up',search);button('Use selected text',()=>{const selected=getSelection().trim();if(!selected||selected.length>256){status.textContent='Select a word or phrase in the source first.';return}query.value=selected;search()});
 query.addEventListener('keydown',e=>{if(e.key==='Enter')search()});function advancedAvailability(){advancedControl.disabled=!local.checked||!['ko','ar'].includes(locale.value);if(advancedControl.disabled)advancedControl.checked=false}
 locale.onchange=()=>{advancedAvailability();search()};domain.onchange=morph.onchange=advancedControl.onchange=search;local.onchange=()=>{morph.disabled=!local.checked;if(morph.disabled)morph.checked=false;advancedAvailability();semanticControl.disabled=!local.checked;if(semanticControl.disabled)semanticControl.checked=false;search()};semanticControl.onchange=search;
 panel.append(grid,actions,offline,languagePacks,fullPack,fullLanguages,study,freqBox,migration,adaptive,difficulty,proBox,backup,createPortableLearningPanel({load,save,refresh:search}),localLabel,morphLabel,advancedLabel,contextLabel,semanticLabel,n('small','Feedback is stored only after you select a Save button. Shared across these lab pages on the same browser origin; no cloud sync.'),status,results);shadow.append(style,panel);search();return host;
}
