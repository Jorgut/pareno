import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
const root='artifacts/lexical-v04d/v04e',origin='http://127.0.0.1:8779';
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port','8779'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),api=[],errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 const routes=[['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']];
 await page.goto(origin+routes[0][1]);let panel=page.locator('[data-lexical-channel="reader"]');
 const key='pareno.lexical.v04d.feedback.v1',before=await page.evaluate(k=>localStorage.getItem(k),key);
 await panel.getByText('Professional terminology sources (research)',{exact:true}).click();
 const probes=[];
 for(const source of ['getty','mdn']){
  const path=root+'/'+source+'-professional-index.json',data=JSON.parse(await readFile(path,'utf8')),counts=new Map();
  for(const r of data.records)for(const name of r.names)counts.set(name,(counts.get(name)||0)+1);
  const term=[...counts.keys()].find(n=>counts.get(n)===1&&/^[A-Za-z][A-Za-z -]{3,35}$/.test(n)&&n.trim()===n);
  assert.ok(term);
  const expected=data.records.find(r=>r.names.includes(term));probes.push({source,term,expected});
  await panel.getByLabel('Professional terminology source').selectOption(source);
  const input=panel.getByLabel('Local professional index JSON'),status=panel.getByLabel('Professional index status');
  await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await panel.getByRole('button',{name:'Import professional index',exact:true}).click();await status.filter({hasText:'checksum mismatch'}).waitFor();
  await input.setInputFiles(path);await panel.getByRole('button',{name:'Import professional index',exact:true}).click();await status.filter({hasText:source+' · '+data.records.length+' candidate concepts installed.'}).waitFor({timeout:60000});
 }
 await panel.getByText('Optional offline English starter',{exact:true}).click();await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);
 const results=[];
 // Reader passage evidence uses actual imported names; no dictionary sense or learning record is fabricated.
 const passage=probes.map(p=>p.term).join('. ')+'.';
 await page.locator('#file').setInputFiles({name:'professional-passage.txt',mimeType:'text/plain',buffer:Buffer.from(passage)});
 await page.locator('#reader .chapter').waitFor();
 const sourceBefore=await page.locator('#reader .chapter').textContent();
 await page.getByRole('button',{name:'Find professional names in passage',exact:true}).click();
 await page.getByLabel('Professional passage status').filter({hasText:'Original passage unchanged; no definitions inferred.'}).waitFor();
 assert.equal(await page.locator('#reader .chapter').textContent(),sourceBefore);
 for(const p of probes)await page.getByRole('heading',{name:p.term,exact:true}).first().waitFor();
 for(const [channel,path]of routes){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  for(const p of probes){
   await panel.getByRole('textbox',{name:'Term'}).fill(p.term);await panel.getByRole('button',{name:'Look up',exact:true}).click();
   const card=panel.locator('article').filter({hasText:'Source-attested professional name · '+p.source.toUpperCase()});
   await card.getByText('Unreviewed; no definition or CEFR grade assigned.',{exact:false}).waitFor();
   assert.equal(await card.getByRole('link',{name:'Source record'}).getAttribute('href'),p.expected.url);
   assert.equal(await card.getByRole('button',{name:'Save as known'}).count(),0);
   results.push({channel,source:p.source,term:p.term});
  }
 }
 await panel.getByText('Professional terminology sources (research)',{exact:true}).click();await panel.getByLabel('Professional terminology source').selectOption('getty');await panel.getByRole('button',{name:'Remove professional index',exact:true}).click();await panel.getByLabel('Professional index status').filter({hasText:'getty · not installed'}).waitFor();
 await panel.getByLabel('Professional terminology source').selectOption('mdn');await panel.getByLabel('Professional index status').filter({hasText:'mdn · 614 candidate concepts installed'}).waitFor();
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),before);
 assert.deepEqual(errors,[]);assert.deepEqual(api,[]);
 console.log(JSON.stringify({scope:'actual professional source-name indexes offline, not reviewed definitions',results,checksumRejected:true,independentRemoval:true,feedbackUnchanged:true,passageUnchanged:true,apiRequests:0}));
}finally{await browser?.close();server.kill()}
