import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
const root='artifacts/lexical-v04d/v04e/en',manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'));
const origin='http://127.0.0.1:8783',server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port','8783'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext({viewport:{width:390,height:844}}),page=await ctx.newPage(),errors=[],api=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 const routes=[['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']];
 await page.goto(origin+routes[0][1]);let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Complete language dictionaries (V0.4e research)',{exact:true}).click();
 await panel.getByLabel('Complete dictionary language').selectOption('en');await panel.getByLabel('Complete language manifest and shards').setInputFiles([root+'/manifest.json',...manifest.shards.map(s=>root+'/'+s.file)]);
 await panel.getByRole('button',{name:'Import complete dictionary',exact:true}).click();await panel.getByLabel('Complete dictionary status').filter({hasText:'v04e-1'}).waitFor({timeout:90000});
 const enable=async()=>{await panel.getByText('Personal difficulty ratings',{exact:true}).click();await panel.getByLabel('Show personal difficulty controls').check()};
 const lookup=async()=>{await panel.getByRole('combobox',{name:'Source language'}).selectOption('en');await panel.getByRole('textbox',{name:'Term'}).fill('bank');await panel.getByRole('button',{name:'Look up',exact:true}).click();const cards=panel.locator('article').filter({hasText:'Complete offline dictionary ·'});await cards.first().waitFor();return cards};
 await enable();let cards=await lookup();
 await cards.first().getByRole('button',{name:'Save as known',exact:true}).click();
 await cards.first().getByLabel('Experienced difficulty for this sense').selectOption('hard');
 await panel.getByLabel('Personal difficulty status').filter({hasText:'Explicit difficulty rating saved'}).waitFor();
 await cards.first().getByText('Feedback: known',{exact:true}).waitFor();
 assert.equal(await cards.nth(1).getByLabel('Experienced difficulty for this sense').inputValue(),'');
 await panel.getByText('Optional offline English starter',{exact:true}).click();await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await ctx.setOffline(true);
 for(const [channel,path] of routes){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  await enable();cards=await lookup();
  assert.equal(await cards.first().getByLabel('Experienced difficulty for this sense').inputValue(),'hard');
  assert.equal(await cards.nth(1).getByLabel('Experienced difficulty for this sense').inputValue(),'');
  await cards.first().getByText('Feedback: known',{exact:true}).waitFor();
 }
 // Reader uses a hard rating even with a manually high support preference, without inferring a CEFR grade.
 await page.goto(origin+routes[0][1]);panel=page.locator('[data-lexical-channel="reader"]');
 const passage='bank bank.';
 await page.locator('#file').setInputFiles({name:'difficulty.txt',mimeType:'text/plain',buffer:Buffer.from(passage)});
 await page.getByLabel('Verified reading support').selectOption('C2');
 await page.getByRole('button',{name:'Analyze current English passage'}).click();
 await page.getByLabel('Verified reading status').filter({hasText:'1 review suggestions'}).waitFor({timeout:90000});
 await page.getByText('self-rated hard candidate sense',{exact:true}).waitFor();
 assert.equal(await page.locator('#reader .chapter').evaluate(e=>{const c=e.cloneNode(true);c.querySelectorAll('rt,rp').forEach(n=>n.remove());return c.textContent}),passage);
 await enable();cards=await lookup();await panel.getByLabel('Confirm deletion of all difficulty ratings').check();
 await panel.getByRole('button',{name:'Clear difficulty ratings',exact:true}).click();
 await panel.getByLabel('Personal difficulty status').filter({hasText:'Difficulty ratings cleared. Familiarity feedback retained.'}).waitFor();
 await cards.first().getByText('Feedback: known',{exact:true}).waitFor();
 assert.equal(await cards.first().getByLabel('Experienced difficulty for this sense').inputValue(),'');
 await page.getByRole('button',{name:'Analyze current English passage'}).click();
 await page.getByLabel('Verified reading status').filter({hasText:'0 review suggestions'}).waitFor({timeout:90000});
 assert.deepEqual(errors,[]);assert.deepEqual(api,[]);
 console.log(JSON.stringify({scope:'real WordNet sense difficulty, three offline products and Reader policy',channels:routes.map(r=>r[0]),knownButHardSupported:true,distinctSenseIsolation:true,independentDeletion:true,familiarityPreserved:true,sourceUnchanged:true,apiRequests:0}));
}finally{await browser?.close();server.kill()}
