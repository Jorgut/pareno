// Native unpacked MV3 extension smoke in Playwright Chromium, isolated temporary profile.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const dir=resolve('browser-extension'),profile=await mkdtemp(join(tmpdir(),'pareno-native-'));
let context;
try{
 context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
 const manager=context.pages()[0]||await context.newPage();
 await manager.goto('chrome://extensions/');
 const items=manager.locator('extensions-item');
 await items.first().waitFor({timeout:15000,state:'attached'});
 let extensionId;
 for(let i=0;i<40&&!extensionId;i++){extensionId=await items.evaluateAll(xs=>xs.find(el=>el.data?.name==='PARENO Browser (Beta)')?.data?.id);if(!extensionId)await manager.waitForTimeout(250)}
 assert.match(extensionId,/^[a-p]{32}$/);
 const base='chrome-extension://'+extensionId+'/';
 const popup=await context.newPage(),errors=[];
 popup.on('pageerror',e=>errors.push(e.message));
 await popup.goto(base+'popup.html');
 await popup.locator('#setup-guide').waitFor();
 await popup.waitForFunction(()=>document.querySelector('#target').value==='en'&&document.querySelector('#density').value==='30');
 assert.equal(await popup.evaluate(()=>chrome.runtime.getManifest().version),'0.7.0');
 assert.equal(await popup.evaluate(()=>chrome.permissions.contains({origins:['https://example.org/*']})),false);
 await popup.locator('#setup-next').click();await popup.waitForFunction(()=>document.querySelector('#setup-progress').textContent==='Step 2 of 3');
 await popup.reload();await popup.waitForFunction(()=>document.querySelector('#setup-progress').textContent==='Step 2 of 3');
 await popup.locator('#setup-skip').click();await popup.locator('#setup-guide').waitFor({state:'hidden'});
 await popup.locator('#level').selectOption('A2');
 await popup.waitForFunction(async()=>{const r=await chrome.storage.local.get('readingPrefs');return r.readingPrefs?.level==='A2'});
 const panel=await context.newPage();panel.on('pageerror',e=>errors.push(e.message));
 await panel.goto(base+'sidepanel.html');
 await panel.waitForFunction(()=>document.querySelector('#settings-level').value==='A2');
 await panel.locator('#term').fill('spatial perception');await panel.locator('#lookup').click();
 await panel.locator('#results .sense').first().waitFor({timeout:15000});
 assert.match(await panel.locator('#results').textContent(),/空间感知/);
 await panel.locator('#site-settings summary').click();await panel.locator('#sites-list').getByText('No sites enabled for automatic reading.').waitFor();
 assert.equal(await panel.evaluate(()=>chrome.scripting.getRegisteredContentScripts().then(x=>x.length)),0);
 await panel.locator('#settings-density').selectOption('10');await panel.locator('#settings-save').click();
 await panel.waitForFunction(async()=>{const r=await chrome.storage.local.get('readingPrefs');return r.readingPrefs?.density===10});
 await popup.reload();await popup.waitForFunction(()=>document.querySelector('#density').value==='10');
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({status:'native-unpacked-chromium-smoke-passed',version:'0.7.0',checks:['installed MV3 extension','real extension page runtime','guide persistence','popup/sidepanel native storage roundtrip','local sample lookup','no default host grant','no default registered content scripts','zero page errors'],limits:'No toolbar click, live-site grant, real Chrome stable/macOS or external website acceptance'}));
}finally{await context?.close();await rm(profile,{recursive:true,force:true})}
