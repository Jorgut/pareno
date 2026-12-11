import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import {FULL_PACKS} from '../website/public/lab/multilingual/full-pack-registry-v04e.mjs';
import {findShard,compareUTF8} from '../website/public/lab/multilingual/full-pack-v04e.mjs';
const locales=process.argv.slice(2);assert.ok(locales.length);
const terms={en:'bank',ja:'日本','zh-Hans':'电脑','zh-Hant':'電腦',es:'casa',fr:'maison',de:'Haus',ru:'дом',ko:'학교',ar:'كتاب',he:'ספר'};
assert.ok(compareUTF8('\uE000','\u{10000}')<0); // UTF-16 sort would reverse these.
const origin='http://127.0.0.1:8774',server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port','8774'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage(),errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 const routes=[['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']];
 await page.goto(origin+routes[0][1]);let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Complete language dictionaries (V0.4e research)',{exact:true}).click();
 const results=[],installed=[];
 for(const locale of locales){
  const pin=FULL_PACKS.find(x=>x.locale===locale);assert.ok(pin);
  const base='artifacts/lexical-v04d/v04e/'+locale,m=JSON.parse(await readFile(base+'/manifest.json','utf8'));
  const shard=findShard(m.shards,terms[locale]);assert.ok(shard);
  const expected=JSON.parse(await readFile(base+'/'+shard.file,'utf8'))[terms[locale]];assert.ok(expected.length);
  await panel.getByLabel('Complete dictionary language').selectOption(locale);
  const input=panel.getByLabel('Complete language manifest and shards'),status=panel.getByLabel('Complete dictionary status');
  await input.setInputFiles([base+'/manifest.json']);await panel.getByRole('button',{name:'Import complete dictionary'}).click();await status.filter({hasText:'Select exactly'}).waitFor();
  await input.setInputFiles([base+'/manifest.json',...m.shards.map(s=>base+'/'+s.file)]);
  const start=Date.now();await panel.getByRole('button',{name:'Import complete dictionary'}).click();await status.filter({hasText:locale+' manifest installed'}).waitFor({timeout:180000});
  installed.push({locale,forms:pin.forms,bytes:pin.totalShardBytes,importMs:Date.now()-start,expected:expected.length});
 }
 await panel.getByText('Optional offline English starter',{exact:true}).click();await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();
 await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);
 for(const [channel,path]of routes){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  for(const locale of locales){
   await panel.getByRole('combobox',{name:'Source language'}).selectOption(locale);await panel.getByRole('textbox',{name:'Term'}).fill(terms[locale]);
   const start=Date.now();await panel.getByRole('button',{name:'Look up',exact:true}).click();
   const cards=panel.locator('article').filter({hasText:'Complete offline dictionary ·'});await cards.first().waitFor();
   assert.equal(await cards.count(),Math.min(100,installed.find(r=>r.locale===locale).expected));
   if(channel==='reader')await cards.first().getByRole('button',{name:'Save as unfamiliar'}).click();
   await cards.first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();
   results.push({channel,locale,records:await cards.count(),lookupRenderMs:Date.now()-start});
  }
  assert.ok(await panel.evaluate(e=>{const p=e.shadowRoot.querySelector('.panel');return p.scrollWidth<=p.clientWidth+1}));
 }
 // Damage one verified shard, then restore only that shard plus the approved manifest.
 const damagedLocale=locales[0],base='artifacts/lexical-v04d/v04e/'+damagedLocale,m=JSON.parse(await readFile(base+'/manifest.json','utf8')),damaged=findShard(m.shards,terms[damagedLocale]);
 await page.evaluate(({locale,name})=>new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-full-v04e-'+locale,1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('files','readwrite'),store=tx.objectStore('files'),get=store.get(name);get.onsuccess=()=>store.put(new Blob([new Uint8Array(get.result.size)]),name);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}}}),{locale:damagedLocale,name:damaged.file});
 await panel.getByRole('combobox',{name:'Source language'}).selectOption(damagedLocale);await panel.getByRole('textbox',{name:'Term'}).fill(terms[damagedLocale]);await panel.getByRole('button',{name:'Look up',exact:true}).click();
 await panel.getByRole('status').filter({hasText:'Complete offline dictionary unavailable'}).waitFor();
 await panel.getByText('Complete language dictionaries (V0.4e research)',{exact:true}).click();
 await panel.getByLabel('Complete dictionary language').selectOption(damagedLocale);
 await panel.getByLabel('Complete language manifest and shards').setInputFiles(base+'/manifest.json');
 await panel.getByRole('button',{name:'Check reusable shards'}).click();
 await panel.getByLabel('Complete dictionary status').filter({hasText:'required 1 shards'}).waitFor({timeout:120000});
 await panel.getByRole('button',{name:'Apply verified shard repair'}).click();await panel.getByLabel('Complete dictionary status').filter({hasText:'Missing or invalid repair shard'}).waitFor({timeout:120000});
 await panel.getByLabel('Complete language manifest and shards').setInputFiles([base+'/manifest.json',base+'/'+damaged.file]);
 await panel.getByRole('button',{name:'Apply verified shard repair'}).click();await panel.getByLabel('Complete dictionary status').filter({hasText:damagedLocale+' manifest installed'}).waitFor({timeout:120000});
 await panel.locator('article').filter({hasText:'Complete offline dictionary ·'}).first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();
 await panel.getByRole('button',{name:'Remove complete dictionary'}).click();
 await panel.getByLabel('Complete dictionary status').filter({hasText:locales[0]+' missing'}).waitFor();
 if(locales.length>1){await panel.getByLabel('Complete dictionary language').selectOption(locales.at(-1));await panel.getByLabel('Complete dictionary status').filter({hasText:locales.at(-1)+' manifest installed'}).waitFor()}
 assert.deepEqual(errors,[]);assert.deepEqual(api,[]);
 console.log(JSON.stringify({scope:'actual complete inventory, Chromium offline mode; not physical mobile',installed,results,apiRequests:0,independentRemoval:true,repair:{locale:damagedLocale,requiredShards:1,requiredBytes:damaged.bytes,reusableBytes:m.shards.reduce((n,s)=>n+s.bytes,0)-damaged.bytes}}));
}finally{await browser?.close();server.kill()}
