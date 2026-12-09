import {IndexedPackStore,PackRuntime,productLexicalAdapter} from './pack-runtime-v04d.mjs';
export const STARTER_MANIFEST=Object.freeze({source:'oewn-starter-v1',version:'2025-1',locale:'en',sha256:'8650f5ef783db8e453e279e51a17e92b5e75c7f43549007ee0c235c08333f5b6',license:'CC-BY-4.0'});
const registry=[{...STARTER_MANIFEST,id:STARTER_MANIFEST.source,locales:['en'],status:'approved-local',attribution:'Open English WordNet Community; derived from Princeton WordNet. PARENO locally generated fixed starter subset; not reviewed for learner coverage.',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'}];
const KEY=JSON.stringify(['en',STARTER_MANIFEST.source]);
const CACHE='pareno-v04d-offline-shell-12';
const workerUrl=new URL('../offline-v04d-sw.js',import.meta.url);
let runtime;
async function instance(){
 if(!runtime)runtime=IndexedPackStore.open('pareno-lexical-offline-starter-v04d').then(store=>new PackRuntime(registry,store)).catch(e=>{runtime=null;throw e});
 return runtime;
}
async function current(){const r=await instance();await r.restore();return r}
export async function offlineStarterStatus(){return (await current()).list()}
export async function importStarter(file,consent){
 if(consent!==true||!file||file.size!==193722)throw Error('Select the exact locally generated starter JSON file.');
 const r=await instance();return r.install(new Uint8Array(await file.arrayBuffer()),STARTER_MANIFEST,true);
}
export async function removeStarter(consent){if(consent!==true)throw Error('Explicit removal required');const r=await instance();return r.remove(KEY,true)}
export async function lookupStarter(channel,locale,term){const r=await current();return productLexicalAdapter(r,channel).lookup(locale,term)}
async function activeCache(worker){
 if(!worker||worker.state!=='activated')return null;
 return new Promise(resolve=>{
  const channel=new MessageChannel();const timer=setTimeout(()=>{channel.port1.close();resolve(null)},1000);
  channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data?.cache||null)};
  try{worker.postMessage({type:'pareno-offline-status'},[channel.port2])}catch{clearTimeout(timer);channel.port1.close();resolve(null)}
 });
}
export async function enableOfflineShell(consent){
 if(consent!==true||!isSecureContext||!navigator.serviceWorker||!globalThis.caches)throw Error('Secure-context offline cache unavailable.');
 const scope=new URL('../',import.meta.url).href;
 const existing=await navigator.serviceWorker.getRegistration(scope);
 if(existing&&(existing.scope!==scope||[existing.active,existing.waiting,existing.installing].some(w=>w&&w.scriptURL!==workerUrl.href)))throw Error('Existing service worker would be replaced; offline cache not enabled.');
 const registration=await navigator.serviceWorker.register(workerUrl,{scope,updateViaCache:'none'});
 const deadline=Date.now()+30000;
 while(Date.now()<deadline){
  if(await activeCache(registration.active)===CACHE&&await caches.has(CACHE))return;
  if(!registration.installing&&!registration.waiting&&!registration.active)throw Error('Offline shell installation failed.');
  await new Promise(r=>setTimeout(r,150));
 }
 throw Error('Offline shell installation not confirmed.');
}
export async function disableOfflineShell(consent){
 if(consent!==true)throw Error('Explicit removal required');
 const scope=new URL('../',import.meta.url).href,registration=await navigator.serviceWorker?.getRegistration(scope);
 if(registration?.scope===scope&&registration.active?.scriptURL===workerUrl.href)await registration.unregister();
 if(globalThis.caches){await caches.delete(CACHE);await caches.delete('pareno-v04d-offline-shell-1');await caches.delete('pareno-v04d-offline-shell-2');await caches.delete('pareno-v04d-offline-shell-3');await caches.delete('pareno-v04d-offline-shell-4');await caches.delete('pareno-v04d-offline-shell-5');await caches.delete('pareno-v04d-offline-shell-6');await caches.delete('pareno-v04d-offline-shell-7');await caches.delete('pareno-v04d-offline-shell-8');await caches.delete('pareno-v04d-offline-shell-9');await caches.delete('pareno-v04d-offline-shell-10');await caches.delete('pareno-v04d-offline-shell-11')}
}
