import {readingPreference} from './shared/reading-policy-v05.mjs';
import {dailySite,setDailySite} from './daily-site.mjs';

export function enabledSites(value){
 if(!Array.isArray(value))return [];
 const out=new Map();
 for(const origin of value){
  if(typeof origin!=='string')continue;
  try{const site=dailySite(origin);if(site.origin===origin)out.set(origin,site)}catch{}
 }
 return [...out.values()].sort((a,b)=>a.origin.localeCompare(b.origin));
}
export async function readSiteAccess(api){
 const stored=await api.storage.local.get('parenoDailySites');
 return Promise.all(enabledSites(stored.parenoDailySites).map(async site=>{
  let permitted=null,registered=null;
  try{permitted=await api.permissions.contains({origins:[site.pattern]})}catch{}
  try{registered=(await api.scripting.getRegisteredContentScripts({ids:[site.id]})).length>0}catch{}
  return {...site,permitted,registered};
 }));
}
export async function revokeSiteAccess(api,origin){
 const site=enabledSites([origin])[0];if(!site)throw Error('Invalid site origin.');
 const stored=await api.storage.local.get('parenoDailySites');
 if(!enabledSites(stored.parenoDailySites).some(s=>s.origin===origin))throw Error('Site is no longer listed. Refresh the list.');
 // Use the existing off path, never the permission-request path.
 await setDailySite(api,site,null,false);
 const permitted=await api.permissions.contains({origins:[site.pattern]});
 const registered=(await api.scripting.getRegisteredContentScripts({ids:[site.id]})).length>0;
 if(permitted||registered)throw Error('Reading disabled, but access cleanup is incomplete. Review Chrome extension site access.');
}
export async function bindReadingSettings(doc,api){
 const el=id=>doc.getElementById(id),storage=api.storage.local;
 const level=el('settings-level'),density=el('settings-density'),ungraded=el('settings-ungraded'),save=el('settings-save'),status=el('settings-status');
 let loaded=false,dirty=false,saving=false,siteBusy=false,siteGeneration=0;
 const controls=[level,density,ungraded,save];
 function lock(v){for(const c of controls)c.disabled=v}
 async function refreshPrefs(force=false){
  if(dirty&&!force){status.textContent='Reading preferences changed elsewhere. Save your current choices to apply them.';return}
  try{const r=await storage.get('readingPrefs');const p=readingPreference(r.readingPrefs);level.value=p.level;density.value=String(p.density);ungraded.checked=p.unknownGrades;dirty=false;loaded=true;lock(false)}
  catch{loaded=false;lock(true);status.textContent='Reading preferences could not be loaded.'}
 }
 for(const c of [level,density,ungraded])c.addEventListener('change',()=>{dirty=true;status.textContent='Unsaved reading preferences.'});
 save.addEventListener('click',async()=>{
  if(!loaded||saving)return;saving=true;lock(true);
  try{const p=readingPreference({schema:1,level:level.value,density:Number(density.value),unknownGrades:ungraded.checked});await storage.set({readingPrefs:p});dirty=false;status.textContent='Reading preferences saved locally.'}
  catch{status.textContent='Reading preferences could not be saved.'}
  finally{saving=false;lock(!loaded)}
 });
 const list=el('sites-list'),siteStatus=el('sites-status'),refresh=el('sites-refresh');
 async function refreshSites(){
  const g=++siteGeneration;
  try{
   const rows=await readSiteAccess(api);if(g!==siteGeneration)return;
   list.replaceChildren();
   if(!rows.length){list.textContent='No sites enabled for automatic reading.';return}
   for(const row of rows){
    const item=doc.createElement('div');item.className='site-access-row';
    const name=doc.createElement('strong');name.textContent=row.origin;
    const note=doc.createElement('p');note.textContent=row.permitted===true&&row.registered===true?'Access granted · reader registered':row.permitted===null||row.registered===null?'Access status unavailable':'Access or reader registration incomplete';
    const remove=doc.createElement('button');remove.type='button';remove.textContent='Disable and revoke access';remove.disabled=siteBusy;remove.setAttribute('aria-label','Disable and revoke access for '+row.origin);
    remove.addEventListener('click',async()=>{
     if(siteBusy)return;siteBusy=true;refresh.disabled=true;for(const b of list.querySelectorAll('button'))b.disabled=true;
     try{await revokeSiteAccess(api,row.origin);siteStatus.textContent='Automatic reading and site access removed for '+row.origin+'.'}
     catch(e){siteStatus.textContent=e.message||'Site access could not be removed.'}
     finally{siteBusy=false;refresh.disabled=false;await refreshSites();refresh.focus()}
    });item.append(name,note,remove);list.append(item);
   }
  }catch{if(g===siteGeneration)siteStatus.textContent='Site access could not be checked.'}
 }
 refresh.addEventListener('click',()=>refreshSites());
 api.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local')return;
  if('readingPrefs' in changes&&!saving)refreshPrefs();
  if('parenoDailySites' in changes&&!siteBusy)refreshSites();
 });
 await Promise.all([refreshPrefs(true),refreshSites()]);
}
