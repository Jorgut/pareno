import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root=resolve('website/public/lab'), allowed=new Set(['/conversation/v03.html','/conversation/v03.mjs','/conversation/protocol.mjs','/conversation/field-tests.json','/conversation/quick-start.en.md','/pareno-app-icon.svg']);
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.md':'text/plain; charset=utf-8','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(!allowed.has(p)){res.writeHead(404);res.end();return}try{const body=await readFile(root+p);res.writeHead(200,{'Content-Type':types[extname(p)]});res.end(body)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const out='artifacts/conversation-v03';await mkdir(out,{recursive:true});
try{browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1280,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:'+server.address().port+'/conversation/v03.html');await page.waitForFunction(()=>document.querySelectorAll('#matrix tr').length===10&&document.querySelector('#prompt').value.includes('Enable only'));
await page.selectOption('#sample','bank');assert.match(await page.locator('#answer').innerText(),/银行.*河岸/s);
await page.getByRole('button',{name:'bank 银行 known',exact:true}).click();assert.doesNotMatch(await page.locator('#answer').innerText(),/银行/);assert.match(await page.locator('#answer').innerText(),/河岸/);
await page.selectOption('#level','C2');assert.doesNotMatch(await page.locator('#answer').innerText(),/河岸/);
await page.getByRole('button',{name:'bank 河岸 unfamiliar',exact:true}).click();assert.match(await page.locator('#answer').innerText(),/河岸/);
await page.getByRole('button',{name:'Reset session feedback'}).click();await page.selectOption('#level','B1');
await page.selectOption('#placement','Glossary');assert.equal(await page.locator('#answer').innerText(),'She works at a bank. They sat on the river bank.');assert.equal(await page.locator('#gloss p').count(),2);
await page.selectOption('#placement','Hybrid');assert.equal(await page.locator('#gloss p').count(),1);
await page.selectOption('#style','Expanded');assert.match(await page.locator('#answer').innerText(),/financial institution/);
await page.selectOption('#visuals','On demand');assert.equal(await page.locator('#visual').isVisible(),false);await page.locator('#visualRequest').click();assert.equal(await page.locator('#visual svg').count(),1);
await page.screenshot({path:out+'/bank-desktop.png',fullPage:true});
await page.selectOption('#sample','code');assert.equal(await page.locator('#answer').innerText(),'npm run build');assert.equal(await page.locator('#visual').isVisible(),false);assert.equal(await page.locator('#gloss p').count(),0);
await page.selectOption('#sample','professional');await page.selectOption('#style','Developer');await page.selectOption('#placement','Inline');await page.selectOption('#visuals','Off');for(const width of [390,768,1024,1280]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'viewport '+width);await page.screenshot({path:out+'/professional-'+width+'.png',fullPage:true})}
assert.deepEqual(errors,[]);console.log('PASS: local browser interaction, four viewport widths, exact-output, sense feedback, level, glossary, hybrid, visuals, evidence table. No live host/model/audio.');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
