import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {BILINGUAL_PIN} from '../browser-extension/bilingual-store-v010.mjs';
const dir=resolve(process.argv[2]),ext=resolve('browser-extension'),profile=await mkdtemp(join(tmpdir(),'pareno-bilingual-'));let ctx;
const manifest=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));
const files=[join(dir,'manifest.json'),...manifest.shards.map(s=>join(dir,s.file))];
const probe='focus',shard=manifest.shards.find(s=>s.first<=probe&&probe<=s.last),expected=JSON.parse(await readFile(join(dir,shard.file),'utf8'))[probe];assert.ok(expected.length);
try{
 ctx=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');
 const items=manager.locator('extensions-item');await items.first().waitFor({state:'attached'});let id;
 for(let i=0;i<40&&!id;i++){id=await items.evaluateAll(xs=>xs.find(e=>e.data?.name==='PARENO Browser (Beta)')?.data?.id);if(!id)await manager.waitForTimeout(250)}assert.match(id,/^[a-p]{32}$/);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/sidepanel.html');await panel.locator('#bilingual-dictionary summary').click();
 const status=panel.locator('#bilingual-status');await panel.locator('#bilingual-files').setInputFiles(files);const t=performance.now();await panel.locator('#bilingual-install').click();await status.filter({hasText:'80,969 bilingual headwords installed locally'}).waitFor({timeout:120000});const installMs=Math.round(performance.now()-t);
 await panel.locator('#bilingual-files').setInputFiles(files.slice(0,-1));await panel.locator('#bilingual-install').click();await status.filter({hasText:'Select the exact manifest'}).waitFor();
 await panel.locator('#term').fill(probe);await panel.locator('#lookup').click();const cards=panel.locator('[data-bilingual-source]');await cards.first().waitFor();assert.equal(await cards.count(),expected.length);
 assert.deepEqual(await cards.evaluateAll(xs=>xs.map(x=>x.dataset.bilingualSource)),expected.map(r=>manifest.sources[r.source].id));
 // Actual extension-origin IndexedDB and reader, offline; no external corpus requests.
 await ctx.setOffline(true);const result=await panel.evaluate(async({terms})=>{
 const {createBilingualReader}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));const reader=createBilingualReader(),cold=[],warm=[];
 for(const term of terms){const t=performance.now(),rows=await reader.lookup(term);cold.push(performance.now()-t);if(!rows.length)throw Error('Missing term '+term);const w=performance.now(),again=await reader.lookup(term);warm.push(performance.now()-w);if(JSON.stringify(rows)!==JSON.stringify(again))throw Error('Cache parity')}
 const p95=a=>a.sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];return {coldP95Ms:p95(cold),warmP95Ms:p95(warm),...reader.stats()}
 },{terms:manifest.shards.map(s=>s.first)});
 assert.equal(result.forms,BILINGUAL_PIN.forms);assert.ok(result.cachedShards<=3);
 // Failed reimport must preserve previous verified inventory.
 const badDir=join(profile,'corrupt-fixture');await mkdir(badDir);const badPath=join(badDir,manifest.shards.at(-1).file);await writeFile(badPath,Buffer.alloc(manifest.shards.at(-1).bytes));await panel.locator('#bilingual-files').setInputFiles([...files.slice(0,-1),badPath]);await panel.locator('#bilingual-install').click();await status.filter({hasText:'Shard checksum mismatch'}).waitFor({timeout:120000});
 await panel.locator('#lookup').click();await cards.first().waitFor();assert.equal(await cards.count(),expected.length);
 await panel.locator('#bilingual-remove').click();await status.filter({hasText:'not installed'}).waitFor();
 const missing=await panel.evaluate(async()=>{const {createBilingualReader}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return createBilingualReader().lookup('focus')});assert.deepEqual(missing,[]);
 console.log(JSON.stringify({status:'native-bilingual-index-passed',installMs,...result,offline:true,sourceRecords:expected.length,corruptReimportPreserved:true,removed:true,scope:'Chromium extension IndexedDB and sidepanel lookup; not webpage annotation'}));
}finally{await ctx?.close();await rm(profile,{recursive:true,force:true})}
