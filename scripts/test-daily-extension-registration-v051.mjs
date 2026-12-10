import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createServer} from 'node:http';import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
const tmp=await mkdtemp(join(tmpdir(),'pareno-daily-')),root=join(tmp,'extension');
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><article><p>Nonfiction needs a provocative thought and a rubric.</p><textarea>private anecdote</textarea></article>')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,pattern='http://127.0.0.1/*';
let ctx;try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-extension'),root,{recursive:true});
 const mf=join(root,'manifest.json'),m=JSON.parse(await readFile(mf,'utf8'));
 // Test-only permission fixture, never in distributed build. Bypasses native permission dialog.
 m.host_permissions=[pattern];await writeFile(mf,JSON.stringify(m));
 ctx=await chromium.launchPersistentContext(join(tmp,'profile'),{headless:false,args:['--disable-extensions-except='+root,'--load-extension='+root]});
 const manager=await ctx.newPage();await manager.goto('chrome://extensions');
 const id=await manager.evaluate(async()=>{for(let i=0;i<100;i++){const list=document.querySelector('extensions-manager')?.shadowRoot?.querySelector('extensions-item-list');const item=[...(list?.shadowRoot?.querySelectorAll('extensions-item')||[])].find(x=>x.data?.name==='PARENO Browser (Development)');if(item?.data?.id)return item.data.id;await new Promise(r=>setTimeout(r,100))}return null});assert.ok(id);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/popup.html');
 const page=await ctx.newPage();await page.goto(origin);assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);
 await panel.evaluate(async({origin,pattern})=>{await chrome.storage.local.set({parenoDailySites:[origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:30,unknownGrades:true}});await chrome.scripting.registerContentScripts([{id:'fixture-reader',matches:[pattern],js:['daily-reader-bundle.js'],persistAcrossSessions:true,runAt:'document_idle'}])},{origin,pattern});
 await page.reload();await page.locator('[data-pareno-daily-v051]').first().waitFor();assert.equal(await page.locator('[data-pareno-daily-v051]').count(),3);assert.equal(await page.locator('textarea').inputValue(),'private anecdote');
 await page.evaluate(()=>{const p=document.createElement('p');p.id='late';p.textContent='Empirical methodology.';document.querySelector('article').append(p)});await page.locator('#late [data-pareno-daily-v051]').first().waitFor();assert.equal(await page.locator('#late [data-pareno-daily-v051]').count(),2);
 await panel.evaluate(async()=>{await chrome.storage.local.set({parenoDailySites:[]});await chrome.scripting.unregisterContentScripts({ids:['fixture-reader']})});await page.waitForFunction(()=>!document.querySelector('[data-pareno-daily-v051]'));await page.reload();assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);
 console.log('Installed extension registration, reload, dynamic content and opt-out passed (fixture-only host grant; native permission dialog not exercised)');
}finally{await ctx?.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true})}
