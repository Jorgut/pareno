// Complete WXT build out-of-box acceptance: no manual dictionary edit key,
// file chooser, or HUD mode selection for ja/ko/ru/es. Each language page must
// auto-install the bundled Chinese-gloss dictionary, auto-enable candidate
// preview, and support four-level in-place marking by click.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdtemp,rm,writeFile,cp,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {MULTILINGUAL_PINS} from '../browser-extension/multilingual-zh-v011.mjs';

const pages={
 ja:'日本語の文章を読むことを学習するために図書館で設計について学びましょう。',
 ko:'읽다 공부 도서관 설계',
 ru:'читать обучение библиотека архитектура',
 es:'Este artículo en español examina la historia de la arquitectura y las ciudades. El estudio permite comprender muchas ideas importantes de la cultura española. Podemos leer, aprendizaje y biblioteca.'
};
const server=createServer((req,res)=>{const locale=req.url.slice(1).split('?')[0];const text=pages[locale];if(!text){res.statusCode=404;res.end('not found');return}res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><article id="lang-page" lang="'+locale+'"><p>'+text+'</p></article>')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,profile=await mkdtemp(join(tmpdir(),'pareno-outofbox-')),ext=join(profile,'extension');
let ctx;const report={schema:1,testedAt:new Date().toISOString(),scope:'full built WXT extension, fresh profile, local test articles; real browser and chrome.storage/IndexedDB; no manual dictionary import or mode selection',languages:{}};
try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-wxt/.output/chrome-mv3'),ext,{recursive:true});
 const mf=join(ext,'manifest.json'),config=JSON.parse(await readFile(mf,'utf8'));config.host_permissions=['http://127.0.0.1/*'];await writeFile(mf,JSON.stringify(config));
 ctx=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');
 const id=await manager.evaluate(async name=>{for(let i=0;i<100;i++){const list=document.querySelector('extensions-manager')?.shadowRoot?.querySelector('extensions-item-list');const item=[...(list?.shadowRoot?.querySelectorAll('extensions-item')||[])].find(x=>x.data?.name===name);if(item?.data?.id)return item.data.id;await new Promise(r=>setTimeout(r,100))}return null},config.name);assert.match(id,/^[a-p]{32}$/);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/sidepanel.html');
 const initial=await panel.evaluate(async locales=>{const m=await import(chrome.runtime.getURL('multilingual-zh-v011.mjs'));return Object.fromEntries(await Promise.all(locales.map(async l=>[l,Boolean(await m.multilingualStatus(l))])))},Object.keys(pages));
 assert.deepEqual(initial,Object.fromEntries(Object.keys(pages).map(l=>[l,false])),'no manual dictionaries before the test');
 await panel.evaluate(async origin=>{await chrome.storage.local.set({parenoDailySites:[origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:30,unknownGrades:true}});await chrome.scripting.registerContentScripts([{id:'v019-out-of-box',matches:['http://127.0.0.1/*'],js:['daily-reader-bundle.js'],runAt:'document_idle',persistAcrossSessions:true}])},origin);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const readStatus=tabId=>panel.evaluate(async tabId=>(await chrome.scripting.executeScript({target:{tabId},func:()=>globalThis.__parenoDailyStatus??null}))[0].result,tabId);
 const beforeStatus=tabId=>panel.evaluate(async tabId=>chrome.scripting.executeScript({target:{tabId},func:()=>{globalThis.__outBefore=globalThis.__parenoDailyStatus}}),tabId);
 const stableStatus=tabId=>panel.evaluate(async tabId=>(await chrome.scripting.executeScript({target:{tabId},func:()=>globalThis.__outBefore===globalThis.__parenoDailyStatus}))[0].result,tabId);
 const waitUntil=async(fn,label,ms)=>{const end=Date.now()+ms;while(Date.now()<end){const got=await fn();if(got)return got;await sleep(200)}throw Error('Timed out: '+label)};
 await mkdir('artifacts/out-of-box-languages-v019',{recursive:true});
 for(const locale of Object.keys(pages)){
  const url=origin+'/'+locale,page=await ctx.newPage();await page.goto(url);
  const tab=await panel.evaluate(async url=>(await chrome.tabs.query({})).find(t=>t.url===url)?.id,url);assert.ok(tab);
  let status;try{status=await waitUntil(async()=>{const s=await readStatus(tab);if(s&&['multi-annotated','multi-no-matches','multi-missing'].includes(s.state))return s;return null},'first status '+locale,240000)}catch(error){console.log('STATUS DIAGNOSTIC',locale,JSON.stringify(await readStatus(tab)));console.log('REGISTRATIONS',JSON.stringify(await panel.evaluate(async()=>await chrome.scripting.getRegisteredContentScripts())));throw error}
  assert.equal(status.multiInline,'preview',locale+' auto-selected candidate preview');
  assert.ok(status.annotations>0,locale+' automatic candidate hints');
  assert.equal(status.dictionaryEntries,MULTILINGUAL_PINS[locale].headwords,locale+' bundled dictionary headwords');
  const installed=await panel.evaluate(async locale=>{const m=await import(chrome.runtime.getURL('multilingual-zh-v011.mjs'));return await m.multilingualStatus(locale)},locale);
  assert.equal(installed?.headwords,MULTILINGUAL_PINS[locale].headwords,locale+' dictionary installed by bundled page path');
  await beforeStatus(tab);
  const marks=page.locator('[data-pareno-multi-inline="'+locale+'"][data-pareno-daily-v051]');const count=await marks.count();assert.ok(count>0,locale+' marks');
  const first=marks.first(),term=await first.getAttribute('data-pareno-daily-v051'),gloss=await first.textContent();assert.ok(gloss.startsWith('（'));assert.ok(term);
  await first.click();let dialog=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await dialog.waitFor();
  for(const label of ['不认识','比较模糊','感觉熟悉','认识'])assert.equal(await dialog.getByRole('button',{name:label,exact:true}).count(),1,locale+' four states');
  await dialog.getByRole('button',{name:'认识',exact:true}).click();
  await page.waitForFunction(({locale,term})=>!document.querySelector('[data-pareno-multi-inline="'+locale+'"][data-pareno-daily-v051="'+term+'"]'),{locale,term});
  await sleep(350);assert.equal(await stableStatus(tab),true,locale+' known transition did not rescan');
  const afterKnown=await readStatus(tab);assert.equal(afterKnown.annotations,count-1,locale+' only clicked mark removed');
  const point=await page.evaluate(({term,rootSel})=>{const root=document.querySelector(rootSel);const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.parentElement?.closest('[data-pareno-daily-v051]'))continue;const at=n.data.indexOf(term);if(at<0)continue;const r=document.createRange();r.setStart(n,at);r.setEnd(n,at+term.length);const b=[...r.getClientRects()][0];if(b)return{x:b.left+b.width/2,y:b.top+b.height/2}}return null},{term,rootSel:'#lang-page'});
  if(point){await page.mouse.click(point.x,point.y);const prompt=page.getByRole('dialog',{name:'PARENO word check'});await prompt.waitFor();for(const label of ['不认识','比较模糊','感觉熟悉','认识'])assert.equal(await prompt.getByRole('button',{name:label,exact:true}).count(),1,locale+' manual four states');await prompt.getByRole('button',{name:'不认识',exact:true}).click();await page.locator('[data-pareno-multi-inline="'+locale+'"][data-pareno-daily-v051="'+term+'"]').waitFor();await sleep(300);assert.equal(await stableStatus(tab),true,locale+' manual inline update did not rescan')}
  report.languages[locale]={state:status.state,multiInline:status.multiInline,annotations:status.annotations,dictionaryEntries:status.dictionaryEntries,autoInstalled:true,clickedWord:term,inline:gloss,fourStateDialog:true,knownRemovedOnlyOne:true,manualFourStateAfterKnown:Boolean(point),noRescan:true};
  console.log('OUT-OF-BOX',locale,JSON.stringify(report.languages[locale]));
  await page.close();
 }
 // Regression: an old stored Candidate glosses preference with no dictionary
 // must still reach the bundled pack. This is not a fresh-profile undefined pref.
 await panel.evaluate(async()=>{const m=await import(chrome.runtime.getURL('multilingual-zh-v011.mjs'));await m.removeMultilingual('ru',true);await chrome.storage.local.set({'parenoMultiInlineV012:ru':'preview'})});
 const reUrl=origin+'/ru?stored-preview',page=await ctx.newPage();await page.goto(reUrl);
 const tab=await panel.evaluate(async url=>(await chrome.tabs.query({})).find(t=>t.url===url)?.id,reUrl);assert.ok(tab);
 const recovered=await waitUntil(async()=>{const s=await readStatus(tab);if(s&&['multi-annotated','multi-no-matches','multi-missing'].includes(s.state))return s;return null},'stored preview auto-install',240000);
 assert.equal(recovered.state,'multi-annotated');assert.equal(recovered.multiInline,'preview');assert.equal(recovered.dictionaryEntries,MULTILINGUAL_PINS.ru.headwords);assert.ok(recovered.annotations>0);
 report.storedPreviewAutoInstalled={state:recovered.state,annotations:recovered.annotations,dictionaryEntries:recovered.dictionaryEntries};
 console.log('STORED PREVIEW AUTO-INSTALL',JSON.stringify(report.storedPreviewAutoInstalled));
 await page.close();
 await writeFile('artifacts/out-of-box-languages-v019/report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({status:'out-of-box-languages-passed',...report},null,2));
}finally{await ctx?.close();await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true})}
