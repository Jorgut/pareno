// Controlled webpage bridge fixture. Actual corpus storage covered separately.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
const bundle=await readFile('browser-extension/daily-reader-bundle.js','utf8'),browser=await chromium.launch();
const oldKaikki='parenoDailyFeedbackV1:kaikki-b9798cefa2414888402b00a9fabf5b17fde4bc2e3eef99d4a449dd560d9bbe9a:zygomatic';
const fixtureHtml='<!doctype html><article><p id="body">The zygomatic acoustic impedance juxtaposition.</p></article><aside>unrelated</aside>';
const defaults={'parenoDailySites':['https://example.org'],'languagePrefs':{target:'en',support:'zh-Hans'},'readingPrefs':{density:10,unknownGrades:true}};
async function openFixture(initial=defaults){
 const page=await browser.newPage();
 await page.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:fixtureHtml}));
 await page.goto('https://example.org/fixture');
 await page.evaluate(initial=>{
  const state=structuredClone(initial);
  globalThis.__requests=[];
  globalThis.chrome??={};
  Object.defineProperty(chrome,'storage',{configurable:true,value:{
   local:{
    get:async keys=>Object.fromEntries(keys.filter(k=>k in state).map(k=>[k,state[k]])),
    set:async patch=>Object.assign(state,patch),
    remove:async keys=>{for(const key of Array.isArray(keys)?keys:[keys])delete state[key]}
   },
   onChanged:{addListener(){}}
  }});
  const glosses={'zygomatic':'颧骨的','acoustic impedance':'声阻抗','acoustic':'声学的','impedance':'阻抗'};
  Object.defineProperty(chrome,'runtime',{configurable:true,value:{sendMessage:async msg=>{
   __requests.push(msg);
   if(msg.action==='status')return {ok:true,installed:true};
   return {ok:true,installed:true,rows:msg.terms.filter(t=>t in glosses).map(term=>({term,gloss:glosses[term],source:'Kaikki',definitionLocale:'zh'}))};
  }}});
 },initial);
 await page.addScriptTag({content:bundle});
 return page;
}
try{
 const page=await openFixture();await page.waitForFunction(()=>__parenoDailyStatus.state==='annotated');
 const mark=page.locator('[data-pareno-daily-v051="zygomatic"]');assert.equal(await mark.textContent(),'（颧骨的）');assert.equal(await mark.getAttribute('lang'),'zh');assert.match(await mark.getAttribute('title'),/Kaikki/);
 const phrase=page.locator('[data-pareno-daily-v051="acoustic impedance"]');assert.equal(await phrase.textContent(),'（声阻抗）');assert.equal(await page.locator('[data-pareno-daily-v051="acoustic"],[data-pareno-daily-v051="impedance"]').count(),0);
 const requests=await page.evaluate(()=>__requests);assert.ok(requests.some(m=>m.action==='lookup'&&m.terms.includes('zygomatic')&&m.terms.includes('acoustic impedance')));assert.ok(requests.every(m=>!m.terms||m.terms.length<=256&&!m.terms.includes('unrelated')&&!m.terms.includes('the')));
 await page.evaluate(()=>__parenoDailyControl('paused'));assert.equal(await page.locator('#body').textContent(),'The zygomatic acoustic impedance juxtaposition.');assert.equal(await mark.count(),0);assert.equal(await phrase.count(),0);await page.close();
 // Archive-label-only pin roll-forward: an old edition decision still applies
 // as a read fallback until the user explicitly records/reset a new decision.
 const legacy=await openFixture({...defaults,[oldKaikki]:'known'});
 await legacy.waitForFunction(()=>__parenoDailyStatus.state==='annotated'&&__parenoDailyStatus.annotations===1);
 assert.equal(await legacy.locator('[data-pareno-daily-v051="zygomatic"]').count(),0);
 assert.equal(await legacy.locator('[data-pareno-daily-v051="acoustic impedance"]').count(),1);
 assert.equal(await legacy.evaluate(()=>__parenoDailyStatus.knownTermsSkipped),1);
 await legacy.close();
 console.log(JSON.stringify({status:'unified-reader-bridge-fixture-passed',legacyKaikkiFeedbackFallback:true,scope:'mocked internal messages, not native service worker permission test'}));
}finally{await browser.close()}
