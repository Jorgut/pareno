// Optional browser acceptance: npm install --no-save --package-lock=false playwright-core@1.51.1
// node scripts/test-reader-discovery.mjs (installed Chrome required)
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.goto(new URL('../examples/reader-discovery/index.html',import.meta.url).href);
assert.equal(await page.locator('.brand img').evaluate(e=>e.complete&&e.naturalWidth>0),true);
const before=await page.locator('.chapter').evaluate(e=>{const c=e.cloneNode(true);c.querySelectorAll('rt').forEach(n=>n.remove());return c.textContent});
await page.getByLabel('Assistance density').selectOption('Off');assert.equal(await page.locator('ruby').count(),0);assert.equal(await page.locator('.chapter').textContent(),before);
await page.getByLabel('Assistance density').selectOption('Intensive');assert.ok(await page.locator('ruby').count()>0);
await page.locator('[data-device="iphone"]').click();await page.locator('[data-gloss="evaluate"]').first().click();assert.ok(await page.locator('#sheet').isVisible());await page.locator('#sheet').getByRole('button',{name:'Mark known'}).click();assert.equal(await page.locator('[data-word="evaluate"]').count(),0);
await page.getByRole('button',{name:'Words',exact:true}).click();assert.match(await page.locator('#reader').innerText(),/evaluate/);
await page.getByRole('button',{name:'Library',exact:true}).click();await page.locator('#file').setInputFiles({name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from('Hello design world.')});await page.waitForFunction(()=>document.querySelector('#reader h1').textContent==='sample.txt');assert.match(await page.locator('.chapter').innerText(),/Hello design world/);
for(const d of ['mac','ipad','iphone']){await page.locator('button[data-device="'+d+'"]').click();assert.ok(await page.locator('#device').evaluate(e=>e.scrollWidth<=e.clientWidth+1),d)}
console.log('Reader discovery browser interactions passed (not native/audio).');
}finally{await browser.close()}
