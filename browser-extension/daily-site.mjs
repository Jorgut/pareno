// User-granted exact HTTPS host; no default broad access.
export function dailySite(url){const u=new URL(url);if(u.protocol!=='https:'||u.port||!u.hostname||u.username||u.password)throw Error('Open a standard HTTPS article first.');return {origin:u.origin,pattern:u.origin+'/*',id:'pareno-daily-'+Array.from(u.hostname,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')}}
export async function setDailySite(api,site,tabId,on){
 if(on){if(!(await api.permissions.request({origins:[site.pattern]})))throw Error('Site permission not granted.');const {parenoDailySites=[]}=await api.storage.local.get('parenoDailySites');await api.storage.local.set({parenoDailySites:[...new Set([...parenoDailySites,site.origin])]});try{const scripts=await api.scripting.getRegisteredContentScripts({ids:[site.id]});if(!scripts.length)await api.scripting.registerContentScripts([{id:site.id,matches:[site.pattern],js:['daily-reader-bundle.js'],runAt:'document_idle',persistAcrossSessions:true}]);await api.scripting.executeScript({target:{tabId},files:['daily-reader-bundle.js']})}catch(e){await api.storage.local.set({parenoDailySites:parenoDailySites});throw e}}
 else{const {parenoDailySites=[]}=await api.storage.local.get('parenoDailySites');await api.storage.local.set({parenoDailySites:parenoDailySites.filter(x=>x!==site.origin)});const scripts=await api.scripting.getRegisteredContentScripts({ids:[site.id]});if(scripts.length)await api.scripting.unregisterContentScripts({ids:[site.id]});await api.permissions.remove({origins:[site.pattern]})}
}

// Read-only aggregate diagnostic from the extension's isolated world. No text or URL exported.
export async function readDailyStatus(api,site,tabId){
 const {parenoDailySites=[]}=await api.storage.local.get('parenoDailySites');
 if(!parenoDailySites.includes(site.origin)){
  try{const [r]=await api.scripting.executeScript({target:{tabId},func:()=>globalThis.__parenoDailyStatus??null});if(r?.result?.revision==='v052-phrase-1'&&['once','paused'].includes(r.result.pageMode))return r.result}catch{}
  return {state:'site-off'};
 }
 if(!(await api.permissions.contains({origins:[site.pattern]})))return {state:'permission-missing'};
 const scripts=await api.scripting.getRegisteredContentScripts({ids:[site.id]});
 if(!scripts.length)return {state:'registration-missing'};
 try{const [result]=await api.scripting.executeScript({target:{tabId},func:()=>globalThis.__parenoDailyStatus??null});const s=result?.result;if(s?.schema!==1||s.revision!=='v052-phrase-1')return {state:'script-unavailable'};return s}catch{return {state:'script-unavailable'}}
}
export function dailyStatusText(s){
 const total=Number.isInteger(s.dictionaryEntries)?s.dictionaryEntries:0;
 const coverage=s.packInstalled?'Local bilingual pack active · '+total.toLocaleString()+' unique entries.':'Editorial sample only · '+total.toLocaleString()+' entries. Import the optional bilingual pack in the reading panel.';
 switch(s.state){
 case 'annotated':return s.annotations+' annotations on this page. '+coverage+(s.frequencyEntries>0?' '+s.frequencyEntries.toLocaleString()+' entries have source frequency ranks (not CEFR grades).':'')+(s.studyGradeEntries>0?' CEFR-J headword/POS evidence installed: '+s.studyGradeEntries.toLocaleString()+' forms; contextual sense grades unverified.':'');
 case 'no-matches':return '0 annotations. Scanned '+s.scannedChars+' characters; '+(s.knownTermsSkipped>0?s.knownTermsSkipped+' known terms skipped; no eligible new matches. ':'no eligible unlearned matches. ')+coverage;
 case 'no-readable-root':case 'no-readable-text':return '0 annotations. No supported readable article region found. Open the article or reload, then check again.';
 case 'language-mismatch':return 'Site enabled, but the pilot requires English → Simplified Chinese.';
 case 'ungraded-disabled':return 'Site enabled, but ungraded vocabulary is disabled. Enable it in Reading preferences.';
 case 'permission-missing':return 'Site permission missing. Enable automatic reading again.';
 case 'registration-missing':return 'Site script registration missing. Enable automatic reading again.';
 case 'script-unavailable':return 'Site enabled; reader not responding or older script loaded. Reload this page, then check again.';
 case 'page-paused':return 'Original text restored. Reading paused in this document; use Annotate this page to resume.';
 case 'starting':return 'Reader initializing. Check reading status again.';
 case 'scan-error':case 'configuration-error':return 'Reader encountered an internal error. Reload and report this status if it persists.';
 default:return 'Automatic reading is off on this site.';
 }
}

export async function controlDailyPage(api,tabId,mode){
 if(!['once','auto','paused'].includes(mode))throw Error('Unsupported reading action');
 if(mode!=='paused')await api.scripting.executeScript({target:{tabId},files:['daily-reader-bundle.js']});
 const [r]=await api.scripting.executeScript({target:{tabId},func:async action=>typeof globalThis.__parenoDailyControl==='function'?await globalThis.__parenoDailyControl(action):null,args:[mode]});
 if(r?.result?.revision==='v052-phrase-1')return r.result;
 if(mode==='paused')return {state:'page-paused'};
 return {state:'script-unavailable'};
}
