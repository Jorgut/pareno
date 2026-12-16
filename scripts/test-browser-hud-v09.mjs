// Controlled Notes-like page, not a captured Substack DOM.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const bundle=await readFile('browser-extension/daily-reader-bundle.js','utf8');
const browser=await chromium.launch();
try{
 const context=await browser.newContext({viewport:{width:1024,height:768},serviceWorkers:'block'});
 await context.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><main><div id="note"><p id="body">Empirical methodology and inference.</p></div><div id="reply"><p>Provocative nonfiction.</p><textarea>rubric</textarea></div></main>'}));
 const page=await context.newPage();await page.goto('https://substack.com/note/c-123');
 await page.evaluate(()=>{const state=globalThis.__settings={parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:30,unknownGrades:true}};globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in state).map(k=>[k,state[k]]))},onChanged:{addListener(fn){globalThis.__change=fn}}}})});
 await page.addScriptTag({content:bundle});
 const hud=page.locator('[data-pareno-hud-v09]'),mark='[data-pareno-daily-v051]';
 await page.waitForFunction(()=>__parenoDailyStatus.state==='site-off');assert.equal(await hud.count(),0);
 await page.evaluate(()=>__parenoDailyControl('once'));await hud.waitFor();
 await hud.getByText('No supported article region. Select text to read.').waitFor();
 assert.equal(await page.locator(mark).count(),0);
 await page.evaluate(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#body'));const s=getSelection();s.removeAllRanges();s.addRange(r)});
 await hud.getByRole('button',{name:'Read selection'}).click();
 await page.waitForFunction(()=>__parenoDailyStatus.rootKind==='manual-region'&&__parenoDailyStatus.annotations===3);
 assert.equal(await page.locator('#reply '+mark).count(),0);
 await hud.getByRole('button',{name:'Pause',exact:true}).click();
 await hud.getByText('Reading paused · original text').waitFor();assert.equal(await page.locator(mark).count(),0);assert.equal(await page.locator('#body').textContent(),'Empirical methodology and inference.');
 await hud.getByRole('button',{name:'Resume',exact:true}).click();await page.waitForFunction(()=>__parenoDailyStatus.annotations===3);
 await hud.getByRole('button',{name:'Auto region'}).click();await page.waitForFunction(()=>__parenoDailyStatus.state==='no-readable-root');assert.equal(await page.locator(mark).count(),0);
 await hud.getByRole('button',{name:'Hide',exact:true}).click();assert.equal(await hud.count(),0);
 await page.evaluate(()=>__parenoDailyControl('once'));await hud.waitFor();
 await page.evaluate(()=>__parenoDailyControl('auto'));await page.waitForFunction(()=>__parenoDailyStatus.state==='site-off');assert.equal(await hud.count(),0);
 await page.evaluate(()=>{__settings.parenoDailySites=[location.origin];return __parenoDailyControl('auto')});await hud.waitFor();
 await hud.getByRole('button',{name:'Pause',exact:true}).click();await hud.getByText('Reading paused · original text').waitFor();
 await page.evaluate(()=>{__settings.parenoDailySites=[];__change({parenoDailySites:{}},'local')});await page.waitForFunction(()=>__parenoDailyStatus.state==='site-off');assert.equal(await hud.count(),0);
 console.log('P02 HUD fixture: explicit activation, no feed fallback, manual paragraph reading, pause/resume, restore, hide/reopen, site-off cleanup passed.');
}finally{await browser.close()}
