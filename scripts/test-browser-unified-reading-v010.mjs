// Controlled webpage bridge fixture. Actual corpus storage covered separately.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
const bundle=await readFile('browser-extension/daily-reader-bundle.js','utf8'),browser=await chromium.launch();
try{
 const page=await browser.newPage();await page.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><article><p id="body">The zygomatic juxtaposition.</p></article><aside>unrelated</aside>'}));await page.goto('https://example.org/fixture');
 await page.evaluate(()=>{const state={parenoDailySites:[location.origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:10,unknownGrades:true}};globalThis.__requests=[];globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in state).map(k=>[k,state[k]])),set:async patch=>Object.assign(state,patch)},onChanged:{addListener(){}}}});Object.defineProperty(chrome,'runtime',{configurable:true,value:{sendMessage:async msg=>{__requests.push(msg);if(msg.action==='status')return {ok:true,installed:true};return {ok:true,installed:true,rows:msg.terms.filter(t=>t==='zygomatic').map(term=>({term,gloss:'颧骨的',source:'Kaikki',definitionLocale:'zh'}))}}}})});
 await page.addScriptTag({content:bundle});await page.waitForFunction(()=>__parenoDailyStatus.state==='annotated');
 const mark=page.locator('[data-pareno-daily-v051="zygomatic"]');assert.equal(await mark.textContent(),'（颧骨的）');assert.equal(await mark.getAttribute('lang'),'zh');assert.match(await mark.getAttribute('title'),/Kaikki/);
 const requests=await page.evaluate(()=>__requests);assert.ok(requests.some(m=>m.action==='lookup'&&m.terms.includes('zygomatic')));assert.ok(requests.every(m=>!m.terms||m.terms.length<=256&&!m.terms.includes('unrelated')&&!m.terms.includes('the')));
 await page.evaluate(()=>__parenoDailyControl('paused'));assert.equal(await page.locator('#body').textContent(),'The zygomatic juxtaposition.');assert.equal(await mark.count(),0);
 console.log(JSON.stringify({status:'unified-reader-bridge-fixture-passed',scope:'mocked internal messages, not native service worker permission test'}));
}finally{await browser.close()}
