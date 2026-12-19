// Controlled webpage bridge fixture. Actual corpus storage covered separately.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
const bundle=await readFile('browser-extension/daily-reader-bundle.js','utf8'),browser=await chromium.launch();
try{
 const page=await browser.newPage();await page.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><article><p id="body">The zygomatic acoustic impedance juxtaposition.</p></article><aside>unrelated</aside>'}));await page.goto('https://example.org/fixture');
 await page.evaluate(()=>{const state={parenoDailySites:[location.origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:10,unknownGrades:true}};globalThis.__requests=[];globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in state).map(k=>[k,state[k]])),set:async patch=>Object.assign(state,patch)},onChanged:{addListener(){}}}});Object.defineProperty(chrome,'runtime',{configurable:true,value:{sendMessage:async msg=>{__requests.push(msg);if(msg.action==='status')return {ok:true,installed:true};return {ok:true,installed:true,rows:msg.terms.filter(t=>['zygomatic','acoustic impedance','acoustic','impedance'].includes(t)).map(term=>({term,gloss:({'zygomatic':'颧骨的','acoustic impedance':'声阻抗','acoustic':'声学的','impedance':'阻抗'})[term],source:'Kaikki',definitionLocale:'zh'}))}}}})});
 await page.addScriptTag({content:bundle});await page.waitForFunction(()=>__parenoDailyStatus.state==='annotated');
 const mark=page.locator('[data-pareno-daily-v051="zygomatic"]');assert.equal(await mark.textContent(),'（颧骨的）');assert.equal(await mark.getAttribute('lang'),'zh');assert.match(await mark.getAttribute('title'),/Kaikki/);
 const phrase=page.locator('[data-pareno-daily-v051="acoustic impedance"]');assert.equal(await phrase.textContent(),'（声阻抗）');assert.equal(await page.locator('[data-pareno-daily-v051="acoustic"],[data-pareno-daily-v051="impedance"]').count(),0);
 const requests=await page.evaluate(()=>__requests);assert.ok(requests.some(m=>m.action==='lookup'&&m.terms.includes('zygomatic')&&m.terms.includes('acoustic impedance')));assert.ok(requests.every(m=>!m.terms||m.terms.length<=256&&!m.terms.includes('unrelated')&&!m.terms.includes('the')));
 await page.evaluate(()=>__parenoDailyControl('paused'));assert.equal(await page.locator('#body').textContent(),'The zygomatic acoustic impedance juxtaposition.');assert.equal(await mark.count(),0);assert.equal(await phrase.count(),0);
 console.log(JSON.stringify({status:'unified-reader-bridge-fixture-passed',scope:'mocked internal messages, not native service worker permission test'}));
}finally{await browser.close()}
