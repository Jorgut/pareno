import {IndexedPackStore,PackRuntime,productLexicalAdapter} from './pack-runtime-v04d.mjs';
import {LANGUAGE_PACKS} from './offline-language-registry-v04d.mjs';
// Separate stores isolate a broken locale from other installed packs. The existing English starter is untouched.
const instances=new Map();
export const languagePackCatalog=()=>LANGUAGE_PACKS.map(x=>structuredClone(x));
export async function offlineStorageEstimate(){
 if(!globalThis.navigator?.storage?.estimate)return {available:false};
 try{const e=await navigator.storage.estimate();return {available:Number.isFinite(e.usage)&&Number.isFinite(e.quota),usage:e.usage,quota:e.quota,persistent:typeof navigator.storage.persisted==='function'?await navigator.storage.persisted():null}}catch{return {available:false}}
}
export async function requestOfflinePersistence(consent){
 if(consent!==true)throw Error('Explicit storage permission request required');
 if(!globalThis.navigator?.storage?.persist)return {supported:false,granted:false};
 return {supported:true,granted:await navigator.storage.persist()};
}
const spec=locale=>{const row=LANGUAGE_PACKS.find(x=>x.manifest.locale===locale);if(!row)throw Error('No approved local pack for this language.');return row};
async function instance(locale){
 const row=spec(locale),m=row.manifest;
 if(!instances.has(locale)){
  const registry=[{...m,id:m.source,locales:[m.locale],status:'approved-local',attribution:row.attribution,licenseUrl:row.licenseUrl}];
  instances.set(locale,IndexedPackStore.open('pareno-offline-language-v04d-'+locale).then(store=>new PackRuntime(registry,store)).catch(e=>{instances.delete(locale);throw e}));
 }
 return instances.get(locale);
}
export async function languagePackStatus(locale){
 const r=await instance(locale);await r.restore();return r.list();
}
export async function importLanguagePack(locale,file,consent){
 const row=spec(locale);
 if(consent!==true||!file||file.size!==row.bytes)throw Error('Select the exact locally generated language pack JSON.');
 const r=await instance(locale);
 return r.install(new Uint8Array(await file.arrayBuffer()),row.manifest,true);
}
export async function removeLanguagePack(locale,consent){
 if(consent!==true)throw Error('Explicit removal required');
 const row=spec(locale),r=await instance(locale);
 return r.remove(JSON.stringify([locale,row.manifest.source]),true);
}
export async function lookupLanguagePack(channel,locale,term){
 if(!LANGUAGE_PACKS.some(x=>x.manifest.locale===locale))return [];
 const r=await instance(locale);await r.restore();
 return productLexicalAdapter(r,channel).lookup(locale,term);
}
