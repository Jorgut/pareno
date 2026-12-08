import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
const root='artifacts/lexical-v04d/v04e/en',m=JSON.parse(await readFile(root+'/manifest.json','utf8'));
const origin='http://127.0.0.1:8781',server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port','8781'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const ctx=await browser.newContext({viewport:{width:390,height:844}}),page=await ctx.newPage(),errors=[],api=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 const routes=[['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']];
 await page.goto(origin+routes[0][1]);let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Complete language dictionaries (V0.4e research)',{exact:true}).click();
 await panel.getByLabel('Complete dictionary language').selectOption('en');
 await panel.getByLabel('Complete language manifest and shards').setInputFiles([root+'/manifest.json',...m.shards.map(s=>root+'/'+s.file)]);
 await panel.getByRole('button',{name:'Import complete dictionary',exact:true}).click();await panel.getByLabel('Complete dictionary status').filter({hasText:'v04e-1'}).waitFor({timeout:90000});
 await panel.getByRole('textbox',{name:'Term'}).fill('bank');await panel.getByRole('button',{name:'Look up',exact:true}).click();
 const cards=()=>panel.locator('article').filter({hasText:'Complete offline dictionary ·'});
 await cards().first().waitFor();await page.waitForFunction(()=>document.querySelector('[data-lexical-channel]').shadowRoot.querySelectorAll('article').length>=18);
 const count=await cards().count();assert.ok(count>=3);const original=await cards().locator('h3').allTextContents();
 // Label three distinct real sense cards; no user proficiency claim.
 await cards().first().getByRole('button',{name:'Save as known',exact:true}).click();
 await cards().nth(1).getByRole('button',{name:'Save as unsure',exact:true}).click();
 await cards().last().getByRole('button',{name:'Save as unfamiliar',exact:true}).click();
 await panel.getByText('Adaptive review assistance',{exact:true}).click();
 await panel.getByLabel('Review summary').filter({hasText:'1 unfamiliar · 1 unsure · 1 known'}).waitFor();
 await panel.getByLabel('Review presentation').selectOption('review');
 await cards().first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();await cards().last().getByText('Feedback: known',{exact:true}).waitFor();
 assert.equal(await cards().count(),count);
 await panel.getByLabel('Review presentation').selectOption('source');
 await cards().first().getByText('Feedback: known',{exact:true}).waitFor();assert.deepEqual(await cards().locator('h3').allTextContents(),original);
 await panel.getByText('Optional offline English starter',{exact:true}).click();await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await ctx.setOffline(true);
 for(const [channel,path] of routes){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  await panel.getByText('Adaptive review assistance',{exact:true}).click();await panel.getByLabel('Review presentation').selectOption('review');
  await panel.getByRole('textbox',{name:'Term'}).fill('bank');await panel.getByRole('button',{name:'Look up',exact:true}).click();
  await cards().first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();await cards().last().getByText('Feedback: known',{exact:true}).waitFor();assert.equal(await cards().count(),count);
  await panel.getByLabel('Review summary').filter({hasText:'1 unfamiliar · 1 unsure · 1 known'}).waitFor();
  assert.ok(await panel.evaluate(e=>{const p=e.shadowRoot.querySelector('.panel');return p.scrollWidth<=p.clientWidth+1}));
 }
 assert.deepEqual(api,[]);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({scope:'real WordNet bank senses; offline feedback-based review presentation',channels:routes.map(r=>r[0]),candidateCount:count,allCandidatesPreserved:true,sourceOrderRestored:true,apiRequests:0,proficiencyInferred:false}));
}finally{await browser?.close();server.kill()}
