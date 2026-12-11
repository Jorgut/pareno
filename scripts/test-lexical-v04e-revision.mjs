import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
const root='artifacts/lexical-v04d/v04e',old=root+'/en',next=root+'/en-revision2';
const a=JSON.parse(await readFile(old+'/manifest.json','utf8')),b=JSON.parse(await readFile(next+'/manifest.json','utf8'));
const diff=(from,to)=>to.shards.filter(s=>!from.shards.some(x=>x.sha256===s.sha256));
const origin='http://127.0.0.1:8777',server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port','8777'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 await page.goto(origin+'/reader/index.html');let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Complete language dictionaries (V0.4e research)',{exact:true}).click();
 await panel.getByLabel('Complete dictionary language').selectOption('en');
 let input=panel.getByLabel('Complete language manifest and shards'),status=panel.getByLabel('Complete dictionary status');
 await input.setInputFiles([old+'/manifest.json',...a.shards.map(s=>old+'/'+s.file)]);
 await panel.getByRole('button',{name:'Import complete dictionary'}).click();await status.filter({hasText:'v04e-1'}).waitFor({timeout:90000});
 await panel.getByRole('textbox',{name:'Term'}).fill('bank');await panel.getByRole('button',{name:'Look up',exact:true}).click();
 let card=panel.locator('article').filter({hasText:'Complete offline dictionary ·'}).first();
 await card.getByRole('button',{name:'Save as unfamiliar'}).click();await card.getByText('Feedback: unfamiliar',{exact:true}).waitFor();
 await panel.getByText('Optional offline English starter',{exact:true}).click();await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);
 const required=diff(a,b);assert.equal(required.length,2);
 await input.setInputFiles(next+'/manifest.json');await panel.getByRole('button',{name:'Check reusable shards'}).click();await status.filter({hasText:'required 2 shards'}).waitFor({timeout:90000});
 await panel.getByRole('button',{name:'Apply verified shard repair'}).click();await status.filter({hasText:'Missing or invalid repair shard'}).waitFor();
 // Failed update must leave the previous manifest and sense feedback intact.
 await page.reload({waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Complete language dictionaries (V0.4e research)',{exact:true}).click();await panel.getByLabel('Complete dictionary language').selectOption('en');
 input=panel.getByLabel('Complete language manifest and shards');status=panel.getByLabel('Complete dictionary status');await status.filter({hasText:'v04e-1'}).waitFor();
 await input.setInputFiles([next+'/manifest.json',...required.map(s=>next+'/'+s.file)]);
 await panel.getByRole('button',{name:'Apply verified shard repair'}).click();await status.filter({hasText:'v04e-2'}).waitFor({timeout:90000});
 const results=[];
 for(const [channel,path]of [['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']]){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  await panel.getByRole('textbox',{name:'Term'}).fill('bank');await panel.getByRole('button',{name:'Look up',exact:true}).click();
  card=panel.locator('article').filter({hasText:'Complete offline dictionary ·'}).first();await card.getByText('Feedback: unfamiliar',{exact:true}).waitFor();results.push(channel);
 }
 await panel.getByText('Complete language dictionaries (V0.4e research)',{exact:true}).click();await panel.getByLabel('Complete dictionary language').selectOption('en');
 input=panel.getByLabel('Complete language manifest and shards');status=panel.getByLabel('Complete dictionary status');await status.filter({hasText:'v04e-2'}).waitFor();
 const rollback=diff(b,a);assert.equal(rollback.length,1);
 await input.setInputFiles([old+'/manifest.json',...rollback.map(s=>old+'/'+s.file)]);await panel.getByRole('button',{name:'Apply verified shard repair'}).click();await status.filter({hasText:'v04e-1'}).waitFor({timeout:90000});
 await panel.locator('article').filter({hasText:'Complete offline dictionary ·'}).first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(api,[]);
 console.log(JSON.stringify({scope:'real same-source package revision upgrade and rollback in disconnected Chromium',channels:results,requiredShards:required.length,requiredBytes:required.reduce((n,s)=>n+s.bytes,0),rollbackShards:rollback.length,failedUpdatePreservedPrevious:true,feedbackPreserved:true,apiRequests:0}));
}finally{await browser?.close();server.kill()}
