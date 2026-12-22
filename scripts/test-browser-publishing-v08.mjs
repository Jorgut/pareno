// Synthetic publishing-site shapes, not captured or authenticated live pages.
// Intercept every request; no external site is contacted.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const bundle=await readFile('browser-extension/daily-reader-bundle.js','utf8');
const browser=await chromium.launch();
try{
 for(const config of [
  {host:'medium.com',kind:'medium-story',body:'<article><section id="body" data-testid="storyContent"><p>Empirical methodology.</p><section data-testid="responses">rubric</section><form>anecdote</form></section></article>',duplicate:'<article><section data-testid="storyContent"><p>Hypothesis validation.</p></section></article>'},
  {host:'publication.substack.com',kind:'substack-post',body:'<article><div id="body" class="body markup"><p>Empirical methodology.</p><div class="subscription-widget">rubric</div><div class="comments">anecdote</div></div></article>',duplicate:'<article><div class="body markup"><p>Hypothesis validation.</p></div></article>'}
 ]){
  const context=await browser.newContext({serviceWorkers:'block'});
  try{
   await context.route('**/*',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><main><article id="feed"><p>Provocative nonfiction and inference.</p></article><section id="mount"></section><section id="other"></section></main>'}));
   const page=await context.newPage();
   await page.goto('https://'+config.host+'/');
   await page.evaluate(()=>{
    const settings={parenoDailySites:[location.origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:60,unknownGrades:true}};
    globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]]))},onChanged:{addListener(){}}}});
   });
   await page.addScriptTag({content:bundle});
   const mark='[data-pareno-daily-v051]';
   await page.waitForFunction(()=>globalThis.__parenoDailyStatus?.state==='no-readable-root');
   assert.equal(await page.locator(mark).count(),0);
   await page.evaluate(html=>{document.querySelector('#mount').innerHTML=html},config.body);
   await page.waitForFunction(()=>document.querySelectorAll('#body [data-pareno-daily-v051]').length===2);
   assert.equal(await page.locator(mark).count(),2,'only body text may be annotated');
   assert.equal((await page.evaluate(()=>globalThis.__parenoDailyStatus)).rootKind,config.kind);
   await page.evaluate(()=>{const p=document.createElement('p');p.textContent='A preliminary hypothesis needs validation.';document.querySelector('#body').append(p)});
   await page.waitForFunction(()=>document.querySelectorAll('#body [data-pareno-daily-v051]').length===5);
   await page.evaluate(html=>{document.querySelector('#other').innerHTML=html},config.duplicate);
   await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-readable-root'&&!document.querySelector('[data-pareno-daily-v051]'));
   await page.evaluate(()=>{document.querySelector('#other').hidden=true});
   await page.waitForFunction(()=>document.querySelectorAll('#body [data-pareno-daily-v051]').length===5);
   await page.evaluate(()=>{document.querySelector('#mount').hidden=true});
   await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-readable-root'&&!document.querySelector('[data-pareno-daily-v051]'));
   assert.equal(await page.locator('#feed').textContent(),'Provocative nonfiction and inference.');
   assert.equal(await page.locator('#body p').first().textContent(),'Empirical methodology.');
   await page.evaluate(()=>{document.querySelector('#mount').hidden=false});
   await page.waitForFunction(()=>document.querySelectorAll('#body [data-pareno-daily-v051]').length===5);
   await page.evaluate(()=>globalThis.__parenoDailyControl('paused'));
   assert.equal(await page.locator(mark).count(),0);
   assert.equal(await page.locator('#body p').last().textContent(),'A preliminary hypothesis needs validation.');
   console.log('V0.8 R03 '+config.kind+': feed exclusion, explicit body selection, nested controls, delayed content, multiple-root abstention, visibility cleanup and pause restoration passed.');
  }finally{await context.close()}
 }
}finally{await browser.close()}
