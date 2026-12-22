import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {enabledSites,readSiteAccess,revokeSiteAccess} from '../browser-extension/settings-panel-v07.mjs';
function mock(){
 const origin='https://example.com',calls=[];
 let sites=[origin],permitted=true,registered=true;
 const api={storage:{local:{get:async()=>({parenoDailySites:[...sites]}),set:async v=>{calls.push('storage');sites=v.parenoDailySites}}},permissions:{contains:async()=>permitted,remove:async()=>{calls.push('remove');permitted=false;return true},request:async()=>{throw Error('Unexpected permission request')}},scripting:{getRegisteredContentScripts:async()=>registered?[{id:'registered'}]:[],unregisterContentScripts:async()=>{calls.push('unregister');registered=false}}};
 return {api,origin,calls};
}
test('P05 site inventory validates exact HTTPS origins and deduplicates',()=>{
 assert.deepEqual(enabledSites(['https://example.com','https://example.com','http://example.com','https://example.com/path','https://example.com:8080',null]).map(x=>x.origin),['https://example.com']);
 assert.deepEqual(enabledSites(null),[]);
});
test('P05 read access is read-only and revoke uses existing off path',async()=>{
 const {api,origin,calls}=mock();
 const rows=await readSiteAccess(api);assert.equal(rows.length,1);assert.equal(rows[0].permitted,true);assert.equal(rows[0].registered,true);assert.deepEqual(calls,[]);
 await revokeSiteAccess(api,origin);
 assert.deepEqual(calls,['storage','unregister','remove']);assert.deepEqual(await readSiteAccess(api),[]);
 await assert.rejects(()=>revokeSiteAccess(api,origin),/no longer listed/);
});
test('P05 does not claim success when permission survives cleanup',async()=>{
 const {api,origin}=mock();api.permissions.remove=async()=>false;
 await assert.rejects(()=>revokeSiteAccess(api,origin),/cleanup is incomplete/);
});
test('P05 settings preserve distinct controls and shared reading storage schema',()=>{
 const html=readFileSync(new URL('../browser-extension/sidepanel.html',import.meta.url),'utf8');
 const src=readFileSync(new URL('../browser-extension/settings-panel-v07.mjs',import.meta.url),'utf8');
 for(const id of ['settings-level','settings-density','settings-ungraded','settings-save','settings-status','sites-refresh','sites-list','sites-status'])assert.equal(html.split('id="'+id+'"').length,2);
 assert.match(src,/storage\.set\(\{readingPrefs:p\}\)/);
 assert.match(src,/setDailySite\(api,site,null,false\)/);
 assert.doesNotMatch(src,/permissions\.request\s*\(/);
});
