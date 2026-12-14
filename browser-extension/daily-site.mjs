// User-granted exact HTTPS host; no default broad access.
export function dailySite(url){const u=new URL(url);if(u.protocol!=='https:'||u.port||!u.hostname||u.username||u.password)throw Error('Open a standard HTTPS article first.');return {origin:u.origin,pattern:u.origin+'/*',id:'pareno-daily-'+Array.from(u.hostname,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')}}
// Start request in the user gesture task, before awaiting any storage or permission query.
export async function setDailySite(api,site,tabId,on){
 const scope={origins:[site.pattern]},ids={ids:[site.id]};
 const readSites=async()=>{const {parenoDailySites}=await api.storage.local.get('parenoDailySites');return Array.isArray(parenoDailySites)?parenoDailySites:[]};
 const writeSite=async enabled=>{const sites=await readSites();await api.storage.local.set({parenoDailySites:enabled?[...new Set([...sites,site.origin])]:sites.filter(x=>x!==site.origin)})};
 const revoke=async()=>{await api.permissions.remove(scope);if(await api.permissions.contains(scope))throw Error('Site access remains granted. Remove it in browser extension settings.')};
 if(on){
  // Both permission calls are initiated synchronously. Do not await before request.
  const priorGrant=api.permissions.contains(scope).catch(()=>null);
  const request=api.permissions.request(scope);
  if(!(await request))throw Error('Site permission not granted.');
  const hadGrant=await priorGrant;let wasEnabled=null,createdScript=false,wroteSite=false;
  try{
   wasEnabled=(await readSites()).includes(site.origin);
   const scripts=await api.scripting.getRegisteredContentScripts(ids);
   if(!scripts.length){await api.scripting.registerContentScripts([{id:site.id,matches:[site.pattern],js:['daily-reader-bundle.js'],runAt:'document_idle',persistAcrossSessions:true}]);createdScript=true}
   await writeSite(true);wroteSite=true;
   await api.scripting.executeScript({target:{tabId},files:['daily-reader-bundle.js']});
  }catch(e){
   const failures=[];
   if(wroteSite&&!wasEnabled)try{await writeSite(false)}catch{failures.push('site preference')}
   if(createdScript)try{await api.scripting.unregisterContentScripts(ids)}catch{failures.push('script registration')}
   if(hadGrant===false)try{await revoke()}catch{failures.push('site permission')}
   else if(hadGrant===null)failures.push('prior permission unknown');
   if(failures.length)throw Error('Reading setup failed; cleanup incomplete ('+failures.join(', ')+'). Disable on this site or check browser permissions.');
   throw Error('Reading setup failed. Reload the article and try again. '+(e?.message||''));
  }
 }else{
  // Fail closed in local preference first; attempt both cleanup operations independently.
  await writeSite(false);
  const failures=[];
  try{const scripts=await api.scripting.getRegisteredContentScripts(ids);if(scripts.length)await api.scripting.unregisterContentScripts(ids)}catch{failures.push('script registration')}
  try{await revoke()}catch{failures.push('site permission')}
  if(failures.length)throw Error('Reading disabled locally; cleanup incomplete ('+failures.join(', ')+'). Retry Disable or remove access in browser settings.');
 }
}

// Read-only aggregate diagnostic from the extension's isolated world. No text or URL exported.
export async function readDailyStatus(api,site,tabId){
 const {parenoDailySites=[]}=await api.storage.local.get('parenoDailySites');
 if(!parenoDailySites.includes(site.origin)){
  try{const [r]=await api.scripting.executeScript({target:{tabId},func:()=>globalThis.__parenoDailyStatus??null});if(r?.result?.revision==='v067-diagnostics-1'&&['once','paused'].includes(r.result.pageMode))return r.result}catch{}
  if(await api.permissions.contains({origins:[site.pattern]}))return {state:'site-off-with-access'};
  return {state:'site-off'};
 }
 if(!(await api.permissions.contains({origins:[site.pattern]})))return {state:'permission-missing'};
 const scripts=await api.scripting.getRegisteredContentScripts({ids:[site.id]});
 if(!scripts.length)return {state:'registration-missing'};
 try{const [result]=await api.scripting.executeScript({target:{tabId},func:()=>globalThis.__parenoDailyStatus??null});const s=result?.result;if(s?.schema!==1||s.revision!=='v067-diagnostics-1')return {state:'script-unavailable'};return s}catch{return {state:'script-unavailable'}}
}
export function dailyStatusText(s){
 const total=Number.isInteger(s.dictionaryEntries)?s.dictionaryEntries:0;
 const gradeStatus=s.gradeHeadwords?' Grade evidence: CEFR-J '+(s.basicGradeHeadwords||0)+', Octanove '+(s.advancedGradeHeadwords||0)+' headwords; '+s.gradeHeadwords+' combined; preference '+s.preferredLevel+'. Conflicts remain ungraded.':' No grade resource installed.';
 const coverage=s.packInstalled?'Local bilingual pack active · '+total.toLocaleString()+' unique entries.':'Editorial sample only · '+total.toLocaleString()+' entries. Import the optional bilingual pack in the reading panel.';
 switch(s.state){
 case 'annotated':return s.annotations+' annotations on this page. '+coverage+gradeStatus;
 case 'no-matches':{const detail=Number.isInteger(s.matchedTerms)?(s.matchedTerms===0?'No dictionary matches in the scanned text.':s.matchedTerms+' distinct matches: '+s.knownFiltered+' known, '+s.levelFiltered+' filtered by level, '+s.ungradedFiltered+' ungraded excluded, '+s.eligibleTerms+' eligible.'):'No eligible unlearned matches.';return '0 annotations. Scanned '+s.scannedChars+' characters. '+detail+' '+coverage+gradeStatus;}
 case 'no-readable-root':case 'no-readable-text':return '0 annotations. No supported readable article region found. Open the article or reload, then check again.';
 case 'language-mismatch':return 'Site enabled, but the pilot requires English → Simplified Chinese.';
 case 'ungraded-disabled':return 'Ungraded vocabulary is disabled and no grade resource is installed. '+(Number.isInteger(s.ungradedFiltered)?s.ungradedFiltered+' distinct ungraded matches excluded in the scanned text. ':'')+'Enable ungraded vocabulary in Reading preferences or install level evidence.';
 case 'site-off-with-access':return 'Automatic reading is off, but site access remains granted. Choose Disable on this site to remove access.';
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
 if(r?.result?.revision==='v067-diagnostics-1')return r.result;
 if(mode==='paused')return {state:'page-paused'};
 return {state:'script-unavailable'};
}

// Explicitly allowlist aggregate evidence. Never include text, term, URL, origin, raw errors or identifiers.
export function diagnosticReport(s){
 const states=['annotated','no-matches','no-readable-root','no-readable-text','language-mismatch','ungraded-disabled','site-off-with-access','permission-missing','registration-missing','script-unavailable','page-paused','starting','scan-error','configuration-error','site-off'];
 const out={schema:1,state:states.includes(s?.state)?s.state:'unknown'};
 if(s?.revision==='v067-diagnostics-1')out.revision=s.revision;
 for(const [k,values] of Object.entries({pageMode:['auto','once','paused'],rootKind:['none','x-rich-text','article','primary-column','main'],preferredLevel:['unset','A1','A2','B1','B2','C1','C2']}))if(values.includes(s?.[k]))out[k]=s[k];
 for(const k of ['annotations','scannedNodes','scannedChars','dictionaryEntries','gradeHeadwords','basicGradeHeadwords','advancedGradeHeadwords','morphologyAliases','matchedTerms','knownFiltered','levelFiltered','ungradedFiltered','eligibleTerms'])if(Number.isSafeInteger(s?.[k])&&s[k]>=0)out[k]=s[k];
 for(const k of ['packInstalled','includeUngraded','budgetReached'])if(typeof s?.[k]==='boolean')out[k]=s[k];
 return out
}
