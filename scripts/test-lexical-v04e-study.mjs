import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
const root='artifacts/lexical-v04d/v04e',origin='http://127.0.0.1:8775',server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port','8775'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();const errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 await page.goto(origin+'/reader/index.html');let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('English frequency study lists (5k / 20k / 50k)',{exact:true}).click();
 const input=panel.getByLabel('Local English study list JSON'),status=panel.getByLabel('Study list status');
 await input.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});await panel.getByRole('button',{name:'Import study list'}).click();await status.filter({hasText:'checksum mismatch'}).waitFor();
 for(const n of [5000,20000,50000]){
  await input.setInputFiles(root+'/en-study-'+n+'.json');await panel.getByRole('button',{name:'Import study list'}).click();await status.filter({hasText:n+' frequency-ranked forms installed'}).waitFor({timeout:60000});
 }
 const data=JSON.parse(await readFile(root+'/en-study-50000.json','utf8')),term=data.items.find(x=>x.term==='bank');assert.ok(term&&term.grades.length);
 const ungraded=data.items.find(x=>!x.grades.length&&x.term.length<30);assert.ok(ungraded);
 await panel.getByText('Optional offline English starter',{exact:true}).click();await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);
 const results=[];
 for(const [channel,path]of [['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']]){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  for(const item of [term,ungraded]){
   await panel.getByRole('textbox',{name:'Term'}).fill(item.term);await panel.getByRole('button',{name:'Look up',exact:true}).click();
   const card=panel.locator('article').filter({has:panel.getByRole('heading',{name:'English study list',exact:true})});
   await card.getByText('Matched frequency rank: '+item.rank+' · Zipf frequency: '+item.zipf,{exact:true}).waitFor();
   if(item.grades.length)for(const g of item.grades)await card.getByText('CEFR-J 1.6 · '+g.pos+' · '+g.level,{exact:true}).waitFor();else await card.getByText('No exact CEFR-J grade record.',{exact:true}).waitFor();
  }
  results.push(channel);
 }
 await panel.getByText('English frequency study lists (5k / 20k / 50k)',{exact:true}).click();await panel.getByRole('button',{name:'Remove study list'}).click();await panel.getByLabel('Study list status').filter({hasText:'No study list installed'}).waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(api,[]);
 console.log(JSON.stringify({scope:'actual offline English study lists; exact CEFR-J only',tiers:[5000,20000,50000],channels:results,checksumRejected:true,ungradedPreserved:true,removed:true,apiRequests:0}));
}finally{await browser?.close();server.kill()}
