import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
const root=new URL('../browser-extension/',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const manifest=JSON.parse(read('manifest.json'));
const files=readdirSync(root,{recursive:true}).filter(name=>/\.(?:m?js)$/.test(name)&&!name.includes('/node_modules/'));
const fetches=[],networkApis=[];
for(const file of files){
 const source=read(file);
 if(/\b(?:XMLHttpRequest|WebSocket|sendBeacon|EventSource)\b/.test(source))networkApis.push(file);
 const count=(source.match(/\bfetch\s*\(/g)||[]).length;
 if(count)fetches.push({file,count});
}
test('V0.18 manifest keeps least privilege and no remote-code CSP',()=>{
 assert.deepEqual(manifest.permissions,['activeTab','scripting','storage','sidePanel']);
 assert.equal(manifest.host_permissions,undefined);
 assert.deepEqual(manifest.optional_host_permissions,['https://*/*']);
 assert.equal(manifest.content_security_policy.extension_pages,"script-src 'self'; object-src 'none'");
 assert.equal(manifest.background.service_worker,'bilingual-worker-v010.mjs');
 assert.equal(manifest.side_panel.default_path,'sidepanel.html');
 for(const file of ['popup.html','sidepanel.html']){
  const src=[...read(file).matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(x=>x[1]);
  assert.ok(src.length);assert.ok(src.every(x=>!/^(?:https?:)?\/\//i.test(x)),file+' remote script');
 }
});
test('V0.18 runtime network APIs are limited to extension-bundled resources',()=>{
 assert.deepEqual(networkApis,[]);
 assert.deepEqual(fetches,[{file:'bilingual-store-v010.mjs',count:2},{file:'multilingual-zh-v011.mjs',count:2},{file:'popup.js',count:1},{file:'sidepanel.js',count:1}].sort((a,b)=>a.file.localeCompare(b.file)));
 for(const file of ['popup.js','sidepanel.js'])assert.match(read(file),/fetch\(chrome\.runtime\.getURL\('dictionary\.json'\)\)/);
 const store=read('bilingual-store-v010.mjs');
 assert.match(store,/const root=chrome\.runtime\.getURL\('embedded-dictionary-v010\/'\);/);
 assert.match(store,/fetch\(root\+'manifest\.json'\)/);assert.match(store,/fetch\(root\+name\)/);
 const multilingual=read('multilingual-zh-v011.mjs');
 assert.match(multilingual,/fetch\(chrome\.runtime\.getURL\('bundled-multilingual\/manifest\.json'\)\)/);
 assert.match(multilingual,/fetch\(chrome\.runtime\.getURL\('bundled-multilingual\/'\+locale\+'\.json'\)\)/);
});
test('V0.18 reader has no network API and only uses local Chrome extension APIs',()=>{
 const source=read('daily-reader.js');
 assert.doesNotMatch(source,/\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bsendBeacon\b|\bEventSource\b/);
 const chromeApis=[...new Set([...source.matchAll(/chrome\.[A-Za-z0-9_?.]+/g)].map(m=>m[0]))].sort();
 assert.deepEqual(chromeApis,['chrome.i18n.detectLanguage','chrome.i18n?.detectLanguage','chrome.runtime.sendMessage','chrome.runtime?.sendMessage']);
 assert.doesNotMatch(source,/indexedDB|localStorage|sessionStorage|document\.cookie/);
});
