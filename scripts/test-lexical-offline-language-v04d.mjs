import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {LANGUAGE_PACKS} from '../website/public/lab/multilingual/offline-language-registry-v04d.mjs';
const group=process.argv[2];if(!['standard','corpus'].includes(group))throw Error('group required');
const report=JSON.parse(await readFile('artifacts/lexical-v04d/language-packs-'+group+'-aggregate.json','utf8'));
const probes={'zh-Hans':'电脑','zh-Hant':'電腦',ja:'日本',es:'casa',fr:'maison',de:'Haus',ru:'дом',ko:'학교',ar:'كتاب',he:'ספר'};
const port=8772,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port',String(port)],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server startup timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();const errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 const routes=[['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']];
 await page.goto(origin+routes[0][1]);let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Optional offline language packs',{exact:true}).click();
 for(const row of report){
  const m=row.manifest,pin=LANGUAGE_PACKS.find(x=>x.manifest.locale===m.locale);
  assert.ok(pin,'Missing approved pin '+m.locale);assert.deepEqual(pin.manifest,m);
  const bytes=await readFile('artifacts/lexical-v04d/'+m.source+'.json');assert.equal(createHash('sha256').update(bytes).digest('hex'),m.sha256);
  await panel.getByLabel('Offline pack language').selectOption(m.locale);
  await panel.getByLabel('Local language pack JSON').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.alloc(bytes.length)});
  await panel.getByRole('button',{name:'Import language pack',exact:true}).click();await panel.getByLabel('Offline language pack status').filter({hasText:'Resource digest mismatch'}).waitFor();
  await panel.getByLabel('Local language pack JSON').setInputFiles({name:m.source+'.json',mimeType:'application/json',buffer:bytes});
  await panel.getByRole('button',{name:'Import language pack',exact:true}).click();await panel.getByLabel('Offline language pack status').filter({hasText:m.locale+' installed'}).waitFor();
 }
 await panel.getByText('Optional offline English starter',{exact:true}).click();
 await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);
 const results=[];
 for(const [channel,path]of routes){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  for(const row of report){
   const m=row.manifest,term=probes[m.locale];await panel.getByRole('combobox',{name:'Source language'}).selectOption(m.locale);await panel.getByRole('textbox',{name:'Term'}).fill(term);await panel.getByRole('button',{name:'Look up',exact:true}).click();
   const cards=panel.locator('article').filter({hasText:'Offline language pack · '+m.source});await cards.first().waitFor();
   if(channel==='reader'){await cards.first().getByRole('button',{name:'Save as unfamiliar'}).click();}
   await cards.first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();
   results.push({channel,locale:m.locale,records:await cards.count()});
  }
  assert.ok(await panel.evaluate(e=>{const p=e.shadowRoot.querySelector('.panel');return p.scrollWidth<=p.clientWidth+1}));
 }
 await panel.getByText('Optional offline language packs',{exact:true}).click();
 const first=report[0].manifest.locale,last=report.at(-1).manifest.locale;await panel.getByLabel('Offline pack language').selectOption(first);await panel.getByRole('button',{name:'Remove language pack',exact:true}).click();await panel.getByLabel('Offline language pack status').filter({hasText:first+' not installed'}).waitFor();
 await panel.getByLabel('Offline pack language').selectOption(last);await panel.getByLabel('Offline language pack status').filter({hasText:last+' installed'}).waitFor();
 assert.deepEqual(api,[]);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({scope:'actual offline language starter packs, disconnected Chromium 390px; not physical device',group,results,independentRemoval:true,invalidDigestsRejected:true,apiRequests:0}));
}finally{await browser?.close();server.kill()}
