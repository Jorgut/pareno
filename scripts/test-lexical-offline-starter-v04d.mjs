import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import {STARTER_MANIFEST} from '../website/public/lab/multilingual/offline-starter-v04d.mjs';
import {createHash} from 'node:crypto';
const pack=await readFile('artifacts/lexical-v04d/oewn-starter-v1.json');
assert.equal(createHash('sha256').update(pack).digest('hex'),STARTER_MANIFEST.sha256);
const port=8771,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port',String(port)],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server startup timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();const errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 const routes=[['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']];
 await page.goto(origin+routes[0][1]);let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Optional offline English starter',{exact:true}).click();
 await panel.getByLabel('Local starter JSON').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.alloc(pack.length)});
 await panel.getByRole('button',{name:'Import local starter'}).click();
 await panel.getByLabel('Offline starter status').filter({hasText:'Resource digest mismatch'}).waitFor();
 await panel.getByLabel('Local starter JSON').setInputFiles({name:'oewn-starter-v1.json',mimeType:'application/json',buffer:pack});
 await panel.getByRole('button',{name:'Import local starter'}).click();
 await panel.getByLabel('Offline starter status').filter({hasText:'1'+'632 sense records'}).waitFor();
 await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();
 await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);
 const result=[];
 for(const [channel,path]of routes){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});
  panel=page.locator('[data-lexical-channel="'+channel+'"]');
  await panel.getByRole('textbox',{name:'Term'}).fill('bank');
  await panel.getByRole('button',{name:'Look up',exact:true}).click();
  const cards=panel.locator('article').filter({hasText:'Offline starter · oewn-starter-v1'});
  await cards.first().waitFor();assert.equal(await cards.count(),18);
  if(channel==='reader'){
   await cards.first().getByRole('button',{name:'Save as unfamiliar'}).click();
   await cards.first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();
  }else await cards.first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();
  assert.ok(await panel.evaluate(e=>{const p=e.shadowRoot.querySelector('.panel');return p.scrollWidth<=p.clientWidth+1}));
  result.push({channel,records:18,offline:true});
 }
 await panel.getByText('Optional offline English starter',{exact:true}).click();
 await panel.getByRole('button',{name:'Remove local starter'}).click();
 await panel.getByLabel('Offline starter status').filter({hasText:'not installed'}).waitFor();
 await panel.getByRole('button',{name:'Look up',exact:true}).click();
 await panel.getByRole('status').filter({hasText:'2 candidate senses'}).waitFor();
 assert.equal(await panel.locator('article').filter({hasText:'Offline starter · oewn-starter-v1'}).count(),0);
 await panel.getByRole('button',{name:'Remove offline page cache'}).click();
 await panel.getByLabel('Offline starter status').filter({hasText:'cache removed'}).waitFor();
 assert.equal(await page.evaluate(()=>caches.has('pareno-v04d-offline-shell-1')),false);
 assert.deepEqual(api,[]);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({scope:'real pinned starter, actual browser offline mode, not physical mobile device',result,packBytes:pack.length,invalidDigestRejected:true,removed:true,apiRequests:0}));
}finally{await browser?.close();server.kill()}
