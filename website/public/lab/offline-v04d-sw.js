/* Explicit offline web lab shell. Only fixed public static assets; no API, user data or dictionary imports. */
const CACHE='pareno-v04d-offline-shell-12';
const assets=['reader/index.html','writer/index.html','conversation/v03.html','conversation/v03.mjs','conversation/protocol.mjs','conversation/quick-start.en.md','conversation/field-tests.json','pareno-app-icon.svg','multilingual/engine.mjs','multilingual/language.mjs','multilingual/lexical-panel-v04d.mjs','multilingual/contextual-v04d.mjs','multilingual/domain-lexicon-v04d.mjs','multilingual/lexical-v04d.mjs','multilingual/learning-v04d.mjs','multilingual/pack-runtime-v04d.mjs','multilingual/offline-starter-v04d.mjs','multilingual/dictionary.json','multilingual/offline-language-v04d.mjs','multilingual/offline-language-registry-v04d.mjs','multilingual/offline-full-v04d.mjs','multilingual/full-pack-v04e.mjs','multilingual/full-pack-registry-v04e.mjs','multilingual/study-lists-v04e.mjs','multilingual/frequency-pack-v04e.mjs','multilingual/frequency-registry-v04e.mjs','multilingual/feedback-migration-v04e.mjs','multilingual/adaptive-review-v04e.mjs','multilingual/reading-support-v04e.mjs','multilingual/difficulty-v04e.mjs','multilingual/professional-index-v04e.mjs'];
const urls=assets.map(p=>new URL(p,self.registration.scope).href);
const allowed=new Set(urls);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{await cache.addAll(urls.map(url=>new Request(url,{cache:'reload',credentials:'omit',redirect:'error'})));}
 catch(e){await caches.delete(CACHE);throw e}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await caches.delete('pareno-v04d-offline-shell-1');await caches.delete('pareno-v04d-offline-shell-2');await caches.delete('pareno-v04d-offline-shell-3');await caches.delete('pareno-v04d-offline-shell-4');await caches.delete('pareno-v04d-offline-shell-5');await caches.delete('pareno-v04d-offline-shell-6');await caches.delete('pareno-v04d-offline-shell-7');await caches.delete('pareno-v04d-offline-shell-8');await caches.delete('pareno-v04d-offline-shell-9');await caches.delete('pareno-v04d-offline-shell-10');await caches.delete('pareno-v04d-offline-shell-11');await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!allowed.has(event.request.url))return;
 // Only fallback on network failure; never intercept POST, external requests, or other lab routes.
 event.respondWith((async()=>{try{const response=await fetch(event.request);if(response.ok)return response;}catch{}
 const cache=await caches.open(CACHE);return await cache.match(event.request.url)||Response.error()})());
});

self.addEventListener('message',event=>{if(event.data?.type==='pareno-offline-status'&&event.ports[0])event.ports[0].postMessage({cache:CACHE})});
