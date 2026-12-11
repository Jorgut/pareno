import {createCoreSettings,parseCoreSettings,exportCoreSettings,projectBrowserSettings} from './shared/core-profile-bridge-v05.mjs';
export function bindCoreSettingsPanel(root,{storage,serial,refresh}){
 const el=id=>root.querySelector('#'+id);let pending=null;
 const read=async()=>{const s=await storage.get(['languagePrefs','readingPrefs']);return createCoreSettings({target:s.languagePrefs?.target??'en',support:s.languagePrefs?.support??'zh-Hans',reading:s.readingPrefs},true)};
 const snapshot=async()=>JSON.stringify(await read());
 const reset=()=>{pending=null;el('core-apply').disabled=true;el('core-summary').textContent=''};
 const run=fn=>serial(async()=>{try{await fn()}catch(e){reset();el('core-status').textContent=e.message}});
 el('core-export').onclick=()=>run(async()=>{const raw=exportCoreSettings(await read(),true),url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='pareno-core-settings-v1.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);el('core-status').textContent='Settings export requested.'});
 el('core-file').onchange=()=>{reset();el('core-status').textContent='Preview the selected file before applying.'};
 el('core-preview').onclick=()=>run(async()=>{reset();const f=el('core-file').files?.[0];if(!f||f.size>4096)throw Error('Select a settings JSON under 4 KB.');const incoming=parseCoreSettings(await f.text()),base=await snapshot();pending={incoming,base};el('core-summary').textContent='Target: '+incoming.target+' · Support: '+incoming.support+' · Level: '+incoming.reading.level+' · Limit: '+incoming.reading.density+' · Ungraded: '+(incoming.reading.unknownGrades?'include':'exclude');el('core-apply').disabled=false;el('core-status').textContent='Reviewed settings ready. Learning feedback and saved text are not included.'});
 el('core-apply').onclick=()=>run(async()=>{if(!pending||await snapshot()!==pending.base)throw Error('Settings changed. Preview again.');await storage.set(projectBrowserSettings(pending.incoming,true));reset();el('core-file').value='';await refresh();el('core-status').textContent='Portable settings applied locally.'});
}
