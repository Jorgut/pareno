// Synthetic X-shaped DOM only. Every browser request is intercepted locally; never contact X.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const bundle=await readFile('browser-extension/daily-reader-bundle.js','utf8');
const browser=await chromium.launch();
try{
 const context=await browser.newContext({serviceWorkers:'block'});
 const html='<!doctype html><main data-testid="primaryColumn"><article data-testid="tweet"><p>Empirical methodology and inference.</p></article><section id="mount"></section></main>';
 await context.route('**/*',route=>route.fulfill({status:200,contentType:'text/html',body:html}));
 const page=await context.newPage();
 await page.goto('https://x.com/home');
 await page.evaluate(()=>{
  const settings={parenoDailySites:[location.origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:60,unknownGrades:true}};
  globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]]))},onChanged:{addListener(){}}}});
 });
 await page.addScriptTag({content:bundle});
 const mark='[data-pareno-daily-v051]';
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus?.state==='no-readable-root');
 assert.equal(await page.locator(mark).count(),0,'Timeline must not be annotated');
 await page.evaluate(()=>{
  history.pushState({},'','/i/article/fixture');
  document.querySelector('#mount').innerHTML='<section data-testid="twitterArticleReadView"><header>rubric</header><p>provocative anecdote</p><div id="body" data-testid="twitterArticleRichTextView"><p>Empirical methodology.</p></div></section>';
 });
 await page.waitForFunction(()=>document.querySelectorAll('#body [data-pareno-daily-v051]').length===2);
 assert.equal(await page.locator(mark).count(),2);
 assert.equal((await page.evaluate(()=>globalThis.__parenoDailyStatus)).rootKind,'x-article');
 await page.evaluate(()=>{const p=document.createElement('p');p.textContent='A preliminary hypothesis needs validation.';document.querySelector('#body').append(p)});
 await page.waitForFunction(()=>document.querySelectorAll('#body [data-pareno-daily-v051]').length===5);
 const first=page.locator('#body '+mark).first();await first.focus();await page.keyboard.press('Enter');
 const dialog=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await dialog.waitFor();
 await page.evaluate(()=>{document.querySelector('#mount').hidden=true;history.pushState({},'','/home')});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-readable-root'&&!document.querySelector('[data-pareno-daily-v051]'));
 await dialog.waitFor({state:'detached'});
 assert.equal(await page.locator('#body').textContent(),'Empirical methodology.A preliminary hypothesis needs validation.');
 await page.evaluate(()=>{document.querySelector('#mount').hidden=false;history.pushState({},'','/i/article/fixture2')});
 await page.waitForFunction(()=>document.querySelectorAll('#body [data-pareno-daily-v051]').length===5);
 await page.evaluate(()=>{for(const el of document.querySelectorAll('#mount [data-testid]'))el.removeAttribute('data-testid')});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-readable-root'&&!document.querySelector('[data-pareno-daily-v051]'));
 assert.equal(await page.locator('[data-testid="tweet"]').textContent(),'Empirical methodology and inference.');
 // Current X article HTML (Dec 2026) has no article/main/testid landmarks:
 // only a visible h1 and prose paragraphs inside plain layout divs.
 await page.evaluate(()=>{
  document.querySelector('#mount').innerHTML='<div class="bg-primary min-h-dvh w-full"><div id="x-new"><h1>A frontier without an ecosystem is not stable</h1><p>Empirical methodology and inference remain essential for understanding this architecture and its design.</p><p>A preliminary hypothesis needs validation through careful observation, clear evidence, and thoughtful analysis.</p><p>The interface combines language learning with readable context so that people can study complex ideas every day.</p></div></div>';
  history.pushState({},'','/i/article/123456');
 });
 await page.waitForFunction(()=>document.querySelectorAll('#x-new [data-pareno-daily-v051]').length>=2);
 assert.equal((await page.evaluate(()=>globalThis.__parenoDailyStatus)).rootKind,'x-article');
 await page.evaluate(()=>{history.pushState({},'','/home');window.dispatchEvent(new PopStateEvent('popstate'))});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-readable-root'&&!document.querySelector('[data-pareno-daily-v051]'));
 console.log('V0.8 R02 synthetic X fixture: timeline exclusion, rich body priority, delayed article loading, hidden-root cleanup, pinned dialog dismissal, return, selector-only removal and heading/prose X-article fallback passed. No external site accessed.');
}finally{await browser.close()}
