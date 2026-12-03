// Optional browser acceptance: npm install --no-save --package-lock=false playwright-core@1.51.1
// node scripts/test-reader-discovery.mjs (installed Chrome required)
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const out=process.env.READER_CAPTURE_DIR; if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.goto(new URL('../examples/reader-discovery/index.html',import.meta.url).href);
assert.equal(await page.locator('.brand img').evaluate(e=>e.complete&&e.naturalWidth>0),true);
const sourceText=()=>page.locator('.chapter').evaluate(e=>{const c=e.cloneNode(true);c.querySelectorAll('rt').forEach(n=>n.remove());return c.textContent});
const before=await sourceText();
await page.locator('.annotation-controls summary').click();
await page.getByLabel('Assistance density').selectOption('Intensive');
for(const pos of ['Above','Below','Hybrid']){
 await page.getByLabel('Annotation position').selectOption(pos);
 for(const lang of ['Chinese','English','Bilingual']){
  await page.getByLabel('Gloss language').selectOption(lang);
  assert.equal(await sourceText(),before);
  assert.ok(await page.locator('ruby').count()>0);
  const selector=pos==='Below'?'rt.below':'rt.above';
  assert.ok(await page.locator(selector).count()>0);
  const css=await page.locator(selector).first().evaluate(e=>getComputedStyle(e).rubyPosition);
  assert.equal(css,pos==='Below'?'under':'over');
 }
}
for(const mark of ['Color','Highlight','Underline']){
 await page.getByLabel('Visual marking').selectOption(mark);
 assert.equal(await page.locator('.chapter').getAttribute('data-mark'),mark);
}
await page.getByLabel('Reading preset').selectOption('Learning');
assert.equal(await page.getByLabel('Annotation position').inputValue(),'Below');
assert.equal(await page.getByLabel('Gloss language').inputValue(),'Bilingual');
assert.match(await page.locator('rt').first().innerText(),/^(v\.|n\.|adj\.)/);
await page.getByLabel('Appearance').selectOption('light');
assert.equal(await page.locator('#device').getAttribute('data-theme'),'light');
if(out)await page.locator('#device').screenshot({path:join(out,'annotation-learning-light.png')});
await page.getByLabel('Reading preset').selectOption('Professional');
if(out)await page.locator('#device').screenshot({path:join(out,'annotation-professional-light.png')});
await page.getByLabel('Assistance density').selectOption('Off');
assert.equal(await page.locator('ruby,.word,.gloss').count(),0);
assert.equal(await sourceText(),before);
await page.getByLabel('Appearance').selectOption('dark');
await page.getByLabel('Reading preset').selectOption('Immersive');
await page.getByLabel('Assistance density').selectOption('Adaptive');
await page.getByLabel('Reading preset').selectOption('Immersive');
await page.getByLabel('Assistance density').selectOption('Adaptive');
await page.locator('.annotation-controls summary').click();

for(const d of ['mac','ipad','iphone','duo-closed','duo-open','duo-book']){await page.locator('button[data-device="'+d+'"]').click();assert.equal(await sourceText(),before);assert.ok(await page.locator('#device').evaluate(e=>e.scrollWidth<=e.clientWidth+1),d);if(out)await page.locator('#device').screenshot({path:join(out,'reader-'+d+'.png')})}
// Chapter and assistance continuity across simulated folding states.
await page.locator('button[data-device="duo-closed"]').click();
await page.getByRole('button',{name:'Next chapter'}).click();
const chapter2=await sourceText();
await page.getByLabel('Assistance density').selectOption('Intensive');
for(const d of ['duo-open','duo-book','duo-closed']){
 await page.locator('button[data-device="'+d+'"]').click();
 assert.equal(await sourceText(),chapter2);
 assert.equal(await page.getByLabel('Assistance density').inputValue(),'Intensive');
}
await page.getByRole('button',{name:'Previous'}).click();
await page.locator('button[data-device="duo-open"]').click();
await page.locator('[data-gloss="evaluate"]').first().click();
assert.ok(await page.locator('#inspector').isVisible());
assert.equal(await page.locator('#inspector .dictword').innerText(),'evaluate');
assert.equal(await page.locator('#sheet').isVisible(),false);
await page.locator('button[data-device="mac"]').click();
await page.getByLabel('Assistance density').selectOption('Off');assert.equal(await page.locator('ruby').count(),0);assert.equal(await page.locator('.chapter').textContent(),before);
await page.getByLabel('Assistance density').selectOption('Intensive');assert.ok(await page.locator('ruby').count()>0);
await page.locator('[data-device="iphone"]').click();await page.locator('[data-gloss="evaluate"]').first().click();assert.ok(await page.locator('#sheet').isVisible());await page.locator('#sheet').getByRole('button',{name:'Mark known'}).click();assert.equal(await page.locator('[data-word="evaluate"]').count(),0);
await page.getByRole('button',{name:'Words',exact:true}).click();assert.match(await page.locator('#reader').innerText(),/evaluate/);
await page.getByRole('button',{name:'Library',exact:true}).click();await page.locator('#file').setInputFiles({name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from('Hello design world.')});await page.waitForFunction(()=>document.querySelector('#reader h1').textContent==='sample.txt');assert.equal(await sourceText(),'Hello design world.');
for(const d of ['mac','ipad','iphone','duo-closed','duo-open','duo-book']){await page.locator('button[data-device="'+d+'"]').click();assert.ok(await page.locator('#device').evaluate(e=>e.scrollWidth<=e.clientWidth+1),d)}
await page.setViewportSize({width:390,height:844});
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'actual narrow viewport');
console.log('Reader discovery browser interactions passed (not native/audio).');
}finally{await browser.close()}
