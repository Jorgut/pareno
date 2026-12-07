import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {FULL_PACK_PIN} from '../website/public/lab/multilingual/offline-full-v04d.mjs';
const root='artifacts/lexical-v04d/oewn-full-v1',manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'));
assert.equal(createHash('sha256').update(await readFile(root+'/manifest.json')).digest('hex'),FULL_PACK_PIN);
const files=await Promise.all((await readdir(root)).filter(n=>n.endsWith('.json')).sort().map(async name=>({name,mimeType:'application/json',buffer:await readFile(root+'/'+name)})));
assert.equal(files.length,65);
const port=8773,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port',String(port)],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server startup timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();const errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 const routes=[['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']];
 await page.goto(origin+routes[0][1]);let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Optional full offline English dictionary',{exact:true}).click();
 const input=panel.getByLabel('Full dictionary manifest and shards'),status=panel.getByLabel('Full offline dictionary status');
 await input.setInputFiles(files.slice(0,2));await panel.getByRole('button',{name:'Import full English dictionary'}).click();await status.filter({hasText:'Select exactly'}).waitFor();
 // File paths avoid Playwright's in-memory file-payload ceiling for the complete 25 MB inventory.
 const paths=files.map(f=>root+'/'+f.name);
 await input.setInputFiles(paths);const start=Date.now();await panel.getByRole('button',{name:'Import full English dictionary'}).click();await status.filter({hasText:'manifest installed'}).waitFor({timeout:90000});const importMs=Date.now()-start;
 await panel.getByText('Optional offline English starter',{exact:true}).click();
 await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);
 const results=[];
 for(const [channel,path]of routes){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  for(const term of ['bank','architecture','cat']){
   const digest=createHash('sha256').update(term).digest()[0]%64,shard=JSON.parse(files.find(f=>f.name==='shard-'+String(digest).padStart(2,'0')+'.json').buffer.toString('utf8'));
   const expected=shard[term].length;
   await panel.getByRole('textbox',{name:'Term'}).fill(term);const t=Date.now();await panel.getByRole('button',{name:'Look up',exact:true}).click();
   const cards=panel.locator('article').filter({hasText:'Full offline dictionary · oewn-full-v1'});await cards.first().waitFor();
   assert.equal(await cards.count(),expected);
   if(term==='bank'){if(channel==='reader')await cards.first().getByRole('button',{name:'Save as unfamiliar'}).click();await cards.first().getByText('Feedback: unfamiliar',{exact:true}).waitFor()}
   results.push({channel,term,records:expected,lookupRenderMs:Date.now()-t});
  }
  await panel.getByRole('textbox',{name:'Term'}).fill('zzzznonwordzzzz');await panel.getByRole('button',{name:'Look up',exact:true}).click();
  await panel.getByRole('status').filter({hasText:'0 candidate senses'}).waitFor();assert.equal(await panel.locator('article').filter({hasText:'Full offline dictionary ·'}).count(),0);
 }
 // Tamper with one shard in the test browser, preserve other files, reject it on read, explicitly repair.
 const badName='shard-'+String(createHash('sha256').update('bank').digest()[0]%64).padStart(2,'0')+'.json';
 await page.evaluate(name=>new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-offline-full-en-v04d',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('files','readwrite'),s=tx.objectStore('files'),get=s.get(name);get.onsuccess=()=>s.put(new Blob([new Uint8Array(get.result.size)]),name);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}}}),badName);
 await panel.getByRole('textbox',{name:'Term'}).fill('bank');await panel.getByRole('button',{name:'Look up',exact:true}).click();await panel.getByRole('status').filter({hasText:'Full offline dictionary unavailable'}).waitFor();
 await panel.getByText('Optional full offline English dictionary',{exact:true}).click();await panel.getByLabel('Full dictionary manifest and shards').setInputFiles(paths);
 await panel.getByRole('button',{name:'Import full English dictionary'}).click();await panel.getByLabel('Full offline dictionary status').filter({hasText:'manifest installed'}).waitFor({timeout:90000});
 await panel.locator('article').filter({hasText:'Full offline dictionary · oewn-full-v1'}).first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();
 await panel.getByRole('button',{name:'Remove full English dictionary'}).click();await panel.getByLabel('Full offline dictionary status').filter({hasText:'not installed'}).waitFor();
 assert.deepEqual(api,[]);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({scope:'full real English dictionary offline Chromium; not physical mobile benchmark',forms:manifest.forms,shards:manifest.shards.length,importMs,results,corruptionRejected:true,repairPreservedFeedback:true,removed:true,apiRequests:0}));
}finally{await browser?.close();server.kill()}
