import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {FREE_KEY,FREE_COUNT,FREE_BYTES,FREE_DIGEST,NORMALIZED_DIGEST,NORMALIZED_BYTES} from '../browser-extension/freedict-pack-v010.mjs';
const path=resolve(process.argv[2]),normalizedPath=resolve(process.argv[3]),dir=resolve('browser-extension'),profile=await mkdtemp(join(tmpdir(),'pareno-freedict-'));let ctx;
try{
 ctx=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');
 const items=manager.locator('extensions-item');await items.first().waitFor({state:'attached'});
 let id;for(let i=0;i<40&&!id;i++){id=await items.evaluateAll(xs=>xs.find(e=>e.data?.name==='PARENO Browser (Beta)')?.data?.id);if(!id)await manager.waitForTimeout(250)}assert.match(id,/^[a-p]{32}$/);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/sidepanel.html');
 const stored=()=>panel.evaluate(async k=>(await chrome.storage.local.get(k))[k]??null,FREE_KEY);
 const poll=async(fn)=>{for(let i=0;i<300;i++){if(await fn())return;await new Promise(r=>setTimeout(r,100))}throw Error('FreeDict import/status timeout')};
 await panel.locator('#freedict-dictionary summary').click();
 await panel.locator('#freedict-file').setInputFiles(path);const t=performance.now();await panel.locator('#freedict-install').click();
 await poll(async()=> (await stored())?.digest===FREE_DIGEST);const pack=await stored();assert.equal(pack.entries.length,FREE_COUNT);const installMs=Math.round(performance.now()-t);
 await panel.locator('#freedict-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.alloc(FREE_BYTES)});await panel.locator('#freedict-install').click();await poll(async()=> (await panel.locator('#freedict-status').textContent()).includes('checksum mismatch'));assert.deepEqual(await stored(),pack);
 const glossary=JSON.parse(await readFile(join(dir,'daily-glossary.json'),'utf8')),built=new Set(glossary.entries.map(e=>e.term)),terms=pack.entries.filter(e=>/^[a-z]{5,15}$/.test(e.term)&&!built.has(e.term)).slice(0,6).map(e=>e.term);assert.equal(terms.length,6);
 await panel.locator('#term').fill(terms[0]);await panel.locator('#lookup').click();await panel.locator('#results .sense').filter({hasText:'FreeDict / WikDict'}).waitFor();assert.match(await panel.locator('#results').textContent(),/CC BY-SA 4.0/);
 await ctx.route('https://example.org/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><article><p id="body"></p></article>'}));const page=await ctx.newPage();await page.goto('https://example.org/fixture');
 await page.evaluate(({pack,terms,key})=>{document.querySelector('#body').textContent=terms.join(' ');const settings={parenoDailySites:[location.origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:30,unknownGrades:true},[key]:pack};globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]]))},onChanged:{addListener(){}}}})},{pack,terms,key:FREE_KEY});
 await page.addScriptTag({content:await readFile(join(dir,'daily-reader-bundle.js'),'utf8')});await page.waitForFunction(()=>__parenoDailyStatus.state==='annotated');
 const marks=page.locator('[data-pareno-daily-v051]');assert.deepEqual(await marks.evaluateAll(xs=>xs.map(e=>e.getAttribute('data-pareno-daily-v051'))),terms);assert.equal(await marks.first().getAttribute('lang'),'zh');assert.match(await marks.first().getAttribute('title'),/CC BY-SA 4.0/);const union=await page.evaluate(()=>__parenoDailyStatus.dictionaryEntries);assert.equal(union,18207);
 await page.evaluate(()=>__parenoDailyControl('paused'));assert.equal(await page.locator('#body').textContent(),terms.join(' '));
 await panel.bringToFront();
 const feedbackKey='parenoDailyFeedbackV1:freedict-'+FREE_DIGEST+':'+terms[0];await panel.evaluate(async k=>chrome.storage.local.set({[k]:'known'}),feedbackKey);
 await panel.locator('#freedict-file').setInputFiles(normalizedPath);const convertedStart=performance.now();await panel.locator('#freedict-install').click();await poll(async()=> (await stored())?.normalizedDigest===NORMALIZED_DIGEST);
 const converted=await stored();assert.equal(converted.digest,FREE_DIGEST);assert.equal(converted.entries.length,FREE_COUNT);const convertedInstallMs=Math.round(performance.now()-convertedStart);
 assert.equal(await panel.evaluate(async k=>(await chrome.storage.local.get(k))[k],feedbackKey),'known');
 await panel.locator('#freedict-file').setInputFiles({name:'bad-normalized.json',mimeType:'application/json',buffer:Buffer.alloc(NORMALIZED_BYTES)});await panel.locator('#freedict-install').click();await poll(async()=> (await panel.locator('#freedict-status').textContent()).includes('checksum mismatch'));assert.deepEqual(await stored(),converted);
 const chosen=converted.entries.find(e=>/^[a-z]{5,15}$/.test(e.term)&&!built.has(e.term)&&e.hans!==e.hant);assert.ok(chosen);
 for(const support of ['zh-Hans','zh-Hant']){
  await page.goto('https://example.org/fixture');
  await page.evaluate(({pack,row,key,support})=>{document.querySelector('#body').textContent=row.term;const settings={parenoDailySites:[location.origin],languagePrefs:{target:'en',support},readingPrefs:{density:30,unknownGrades:true},[key]:pack};globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]]))},onChanged:{addListener(){}}}})},{pack:converted,row:chosen,key:FREE_KEY,support});
  await page.addScriptTag({content:await readFile(join(dir,'daily-reader-bundle.js'),'utf8')});await page.waitForFunction(()=>__parenoDailyStatus.state==='annotated');
  const mark=page.locator('[data-pareno-daily-v051]');assert.equal(await mark.count(),1);assert.equal(await mark.getAttribute('lang'),support);assert.equal(await mark.textContent(),'（'+(support==='zh-Hans'?chosen.hans:chosen.hant)+'）');
  await page.evaluate(()=>__parenoDailyControl('paused'));assert.equal(await page.locator('#body').textContent(),chosen.term);
 }
 await panel.bringToFront();await panel.locator('#support').selectOption('zh-Hant');await panel.locator('#term').fill(chosen.term);await panel.locator('#lookup').click();await panel.locator('#results .sense p[lang="zh-Hant"]').waitFor();assert.equal(await panel.locator('#results .sense p[lang="zh-Hant"]').textContent(),chosen.hant);
 await panel.locator('#freedict-remove').click();await poll(async()=>!(await stored()));
 console.log(JSON.stringify({status:'freedict-real-local-import-passed',headwords:FREE_COUNT,union,installMs,fixtureMatches:terms.length,corruptRejected:true,restored:true,removed:true,registryLookup:true,normalizedInstallMs:convertedInstallMs,scriptVariantsPassed:true,feedbackPreserved:true,scope:'native file import; intercepted article with verified storage snapshot, not live site'}));
}finally{await ctx?.close();await rm(profile,{recursive:true,force:true})}
