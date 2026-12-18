// User-granted exact HTTPS host; no default broad access.
export function dailySite(url){const u=new URL(url);if(u.protocol!=='https:'||u.port||!u.hostname||u.username||u.password)throw Error('Open a standard HTTPS article first.');return {origin:u.origin,pattern:u.origin+'/*',id:'pareno-daily-'+Array.from(u.hostname,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')}}
// Change only this origin, preserving unrelated sites read at the point of mutation.
async function updateEnabled(api,site,on){
 const {parenoDailySites=[]}=await api.storage.local.get('parenoDailySites');
 const sites=Array.isArray(parenoDailySites)?parenoDailySites:[];
 await api.storage.local.set({parenoDailySites:on?[...new Set([...sites,site.origin])]:sites.filter(x=>x!==site.origin)});
}
async function unregisterIfPresent(api,site){
 if((await api.scripting.getRegisteredContentScripts({ids:[site.id]})).length)
  await api.scripting.unregisterContentScripts({ids:[site.id]});
}
export async function setDailySite(api,site,tabId,on){
 const origins={origins:[site.pattern]};
 if(on){
  // Start the permission request synchronously in the user gesture; do not await
  // storage or permission probes first. The preceding contains probe captures
  // prior access without removing an already-authorized origin on rollback.
  const prior=Promise.resolve(api.permissions.contains(origins)).then(Boolean,()=>null);
  const grant=api.permissions.request(origins);
  if(!(await grant))throw Error('Site permission not granted.');
  const hadPermission=await prior;
  let hadSite=null,hadScript=null,changedSite=false;
  try{
   const {parenoDailySites=[]}=await api.storage.local.get('parenoDailySites');
   hadSite=Array.isArray(parenoDailySites)&&parenoDailySites.includes(site.origin);
   hadScript=(await api.scripting.getRegisteredContentScripts({ids:[site.id]})).length>0;
   if(!hadScript)await api.scripting.registerContentScripts([{id:site.id,matches:[site.pattern],js:['daily-reader-bundle.js'],runAt:'document_idle',persistAcrossSessions:true}]);
   changedSite=!hadSite;
   await updateEnabled(api,site,true);
   await api.scripting.executeScript({target:{tabId},files:['daily-reader-bundle.js']});
  }catch{
   let incomplete=hadPermission===null;
   const attempt=async fn=>{try{await fn()}catch{incomplete=true}};
   if(changedSite)await attempt(()=>updateEnabled(api,site,false));
   if(hadScript===false)await attempt(async()=>{
    await unregisterIfPresent(api,site);
    if((await api.scripting.getRegisteredContentScripts({ids:[site.id]})).length)throw Error('registration remains');
   });
   if(hadPermission===false)await attempt(async()=>{
    await api.permissions.remove(origins);
    if(await api.permissions.contains(origins))throw Error('permission remains');
   });
   throw Error(incomplete?'Reading could not start; access cleanup is incomplete. Review Chrome extension site access.':'Reading could not start. New site access was rolled back; reload the article and try again.');
  }
 }else{
  let incomplete=false;
  const attempt=async fn=>{try{await fn()}catch{incomplete=true}};
  // Attempt every cleanup step even if an earlier operation fails.
  await attempt(()=>updateEnabled(api,site,false));
  await attempt(()=>unregisterIfPresent(api,site));
  await attempt(()=>api.permissions.remove(origins));
  await attempt(async()=>{
   const {parenoDailySites=[]}=await api.storage.local.get('parenoDailySites');
   if(parenoDailySites.includes(site.origin))throw Error('site remains');
  });
  await attempt(async()=>{if((await api.scripting.getRegisteredContentScripts({ids:[site.id]})).length)throw Error('registration remains')});
  await attempt(async()=>{if(await api.permissions.contains(origins))throw Error('permission remains')});
  if(incomplete)throw Error('Site access cleanup is incomplete. Review Chrome extension site access and retry.');
 }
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
 case 'no-readable-root':case 'no-readable-text':return '0 annotations. No supported readable article region found. Select a paragraph and use Read selection in the page HUD, or open a long article.';
 case 'language-mismatch':return 'The saved language pair is not supported by automatic reading. English → Simplified Chinese is available; Traditional Chinese needs the normalized FreeDict pack.';
 case 'page-language-unsupported':return 'The detected source language has no active graded vocabulary resource. Use on-demand local selection translation if supported.';
 case 'page-language-mixed':case 'page-language-unknown':return 'Source language is mixed or uncertain. Choose the page source manually in the reading HUD.';
 case 'same-language':return 'Source and support language match; no translation is required.';
 case 'ungraded-disabled':return 'Site enabled, but ungraded vocabulary is disabled. Enable it in Reading preferences.';
 case 'permission-missing':return 'Site permission missing. Enable automatic reading again.';
 case 'registration-missing':return 'Site script registration missing. Enable automatic reading again.';
 case 'script-unavailable':return 'Site enabled; reader not responding or older script loaded. Reload this page, then check again.';
 case 'page-paused':return 'Original text restored. Reading paused in this document; use the page HUD or Annotate this page to resume.';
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
