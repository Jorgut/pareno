// Full local build: fresh profile, no imported dictionary, real offline worker and webpage.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdtemp,rm,writeFile,cp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
const profile=await mkdtemp(join(tmpdir(),'pareno-full-')),ext=join(profile,'extension');
let ctx,server;
try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-wxt/.output/chrome-mv3'),ext,{recursive:true});
 const mf=join(ext,'manifest.json'),config=JSON.parse(await readFile(mf,'utf8'));
 config.host_permissions=['http://127.0.0.1/*'];await writeFile(mf,JSON.stringify(config));
 ctx=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');
 const id=await manager.evaluate(async name=>{for(let i=0;i<100;i++){const list=document.querySelector('extensions-manager')?.shadowRoot?.querySelector('extensions-item-list');const item=[...(list?.shadowRoot?.querySelectorAll('extensions-item')||[])].find(x=>x.data?.name===name);if(item?.data?.id)return item.data.id;await new Promise(r=>setTimeout(r,100))}return null},config.name);assert.match(id,/^[a-p]{32}$/);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/sidepanel.html');await panel.locator('#bilingual-dictionary summary').click();
 await panel.locator('#bilingual-status').filter({hasText:'80,969 bilingual headwords built in'}).waitFor();
 assert.equal(await panel.locator('#bilingual-install').isDisabled(),true);
 await ctx.setOffline(true);
 const initial=await panel.evaluate(async()=>{
  const {bilingualStatus,createBilingualReader}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));
  const status=await bilingualStatus(),reader=createBilingualReader(),before=reader.stats(),t=performance.now(),rows=await reader.lookup('aahing');
  return {status,before,after:reader.stats(),rows,lookupMs:performance.now()-t};
 });
 assert.equal(initial.status.embedded,true);assert.equal(initial.status.count,80969);assert.equal(initial.before.shardReads,0);assert.equal(initial.after.shardReads,1);
 assert.ok(initial.rows.some(r=>r.source==='kaikki-zhwiktionary'));
 const bridge=await panel.evaluate(()=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'lookup',terms:['aahing']}));
 assert.equal(bridge.ok,true);assert.equal(bridge.rows[0].term,'aahing');assert.equal(bridge.rows[0].source,'Kaikki');
 server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><article><p>The aahing appears in this research example.</p></article>')});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 await ctx.setOffline(false);
 await panel.evaluate(async origin=>chrome.storage.local.set({parenoDailySites:[origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:60,unknownGrades:true}}),origin);
 const page=await ctx.newPage();await page.goto(origin);await ctx.setOffline(true);
 const tab=await panel.evaluate(async origin=>(await chrome.tabs.query({})).find(t=>t.url?.startsWith(origin))?.id,origin);assert.ok(tab);
 const begin=performance.now();await panel.evaluate(tab=>chrome.scripting.executeScript({target:{tabId:tab},files:['daily-reader-bundle.js']}),tab);
 const mark=page.locator('[data-pareno-daily-v051="aahing"]');await mark.waitFor();
 assert.equal(await mark.textContent(),'（'+bridge.rows[0].gloss+'）');
 console.log('Full embedded dictionary native acceptance',JSON.stringify({forms:80969,noImport:true,offline:true,initialShardReads:initial.before.shardReads,firstLookupShardReads:initial.after.shardReads,lookupMs:initial.lookupMs,nativePageMs:performance.now()-begin,distributionApproved:false}));
}finally{await ctx?.close();if(server)await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true})}
