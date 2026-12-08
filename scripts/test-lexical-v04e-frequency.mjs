import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import {FREQUENCY_PACKS} from '../website/public/lab/multilingual/frequency-registry-v04e.mjs';
const locales=process.argv.slice(2);assert.ok(locales.length);
const root='artifacts/lexical-v04d/v04e',origin='http://127.0.0.1:8776';
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port','8776'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),api=[],errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 const routes=[['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']];
 await page.goto(origin+routes[0][1]);let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Multilingual frequency learning lists',{exact:true}).click();
 const probes=[];
 for(const locale of locales){
  const pin=FREQUENCY_PACKS.find(x=>x.locale===locale);assert.ok(pin);
  const rows=JSON.parse(await readFile(root+'/'+locale+'-frequency.json','utf8'));
  assert.equal(rows.length,pin.matchedForms);
  const term=rows.find(r=>r.rank<5000&&r.term.length<=30&&!/[\r\n]/.test(r.term));assert.ok(term);
  await panel.getByLabel('Frequency list language').selectOption(locale);
  const input=panel.getByLabel('Local frequency list JSON'),status=panel.getByLabel('Frequency list status');
  await input.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('[]')});await panel.getByRole('button',{name:'Import frequency list',exact:true}).click();await status.filter({hasText:'checksum mismatch'}).waitFor();
  for(const size of [5000,20000,50000]){
   await panel.getByLabel('Frequency list size').selectOption(String(size));
   await input.setInputFiles(root+'/'+locale+'-frequency.json');await panel.getByRole('button',{name:'Import frequency list',exact:true}).click();
   await status.filter({hasText:Math.min(size,rows.length)+' frequency-ranked forms installed. Selected tier: '+size+'.'}).waitFor({timeout:90000});
  }
  probes.push({locale,item:term,forms:rows.length});
 }
 await panel.getByText('Optional offline English starter',{exact:true}).click();await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);
 const results=[];
 for(const [channel,path]of routes){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  for(const {locale,item,forms} of probes){
   await panel.getByRole('combobox',{name:'Source language'}).selectOption(locale);await panel.getByRole('textbox',{name:'Term'}).fill(item.term);await panel.getByRole('button',{name:'Look up',exact:true}).click();
   const card=panel.locator('article').filter({hasText:'Multilingual frequency list'});
   await card.getByText('Matched frequency rank: '+item.rank+' · Zipf frequency: '+item.zipf,{exact:true}).waitFor();await card.getByText(/Not a CEFR level/).waitFor();
   results.push({channel,locale,forms,rank:item.rank});
  }
 }
 await panel.getByText('Multilingual frequency learning lists',{exact:true}).click();await panel.getByLabel('Frequency list language').selectOption(locales[0]);await panel.getByRole('button',{name:'Remove frequency list',exact:true}).click();await panel.getByLabel('Frequency list status').filter({hasText:'not installed'}).waitFor();
 if(locales.length>1){await panel.getByLabel('Frequency list language').selectOption(locales.at(-1));await panel.getByLabel('Frequency list status').filter({hasText:probes.at(-1).forms+' frequency-ranked forms installed'}).waitFor()}
 assert.deepEqual(errors,[]);assert.deepEqual(api,[]);
 console.log(JSON.stringify({scope:'real pinned multilingual frequency lists, offline browser; no CEFR inference',results,checksumRejected:true,independentRemoval:true,apiRequests:0}));
}finally{await browser?.close();server.kill()}
