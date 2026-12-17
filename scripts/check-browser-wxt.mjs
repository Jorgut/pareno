import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const m=JSON.parse(await readFile('browser-wxt/.output/chrome-mv3/manifest.json','utf8'));
assert.equal(m.manifest_version,3);assert.equal(m.action.default_popup,'popup.html');assert.equal(m.side_panel.default_path,'sidepanel.html');
assert.deepEqual([...new Set(m.permissions)].sort(),['activeTab','scripting','sidePanel','storage'].sort());assert.equal(m.host_permissions?.length??0,0);assert.deepEqual(m.optional_host_permissions,['https://*/*']);assert.equal(m.content_scripts?.length??0,0);
console.log('WXT build manifest permission parity verified');

const root='browser-wxt/.output/chrome-mv3/';
assert.equal(m.version,'0.9.0');assert.equal(m.version_name,'0.9.0-beta.1');
assert.equal(m.name,'PARENO Browser (Beta)');
assert.ok(typeof m.background?.service_worker==='string');
assert.equal(m.externally_connectable,undefined);
assert.equal(m.web_accessible_resources?.length??0,0);
const worker=await readFile(root+m.background.service_worker,'utf8');
assert.ok(worker.includes('pareno-bilingual-v010'),'Built background missing bilingual worker');
for(const file of ['daily-reader-bundle.js','bilingual-store-v010.mjs','bilingual-worker-core-v010.mjs','advanced-grade-pack-v010.mjs','shared/language-engine-v010.mjs','shared/grade-evidence-v010.mjs','brand/icon-32.png','brand/icon-128.png','dictionary.json']){
 const original=await readFile('browser-extension/'+file),built=await readFile(root+file);
 assert.ok(original.equals(built),'Build asset mismatch: '+file);
}
for(const file of ['popup.html','sidepanel.html']){
 const html=await readFile(root+file,'utf8');
 for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  const url=match[1];if(url.startsWith('#')||/^[a-z]+:/i.test(url))continue;
  const path=url.split('#')[0].replace(/^\//,'');
  assert.ok(path);await readFile(root+path);
 }
}
console.log('WXT worker, version, runtime assets and HTML references verified');
