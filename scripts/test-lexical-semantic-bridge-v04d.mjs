import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
const port=8769,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port',String(port)],{stdio:['ignore','pipe','inherit'],env:{...process.env,PARENO_LOCAL_SEMANTIC:'1',HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1'}});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server startup timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}});const payloads=[],errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().endsWith('/api/lexical'))payloads.push(r.postDataJSON())});
 for(const [channel,path]of [['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']]){
  await page.goto(origin+path);const panel=page.locator('[data-lexical-channel="'+channel+'"]');await panel.getByRole('status').filter({hasText:'2 candidate senses'}).waitFor();
  await panel.getByRole('textbox',{name:'Term'}).fill('bank');
  await panel.getByRole('checkbox',{name:'Use locally built dictionary and CEFR resources (optional)'}).check();
  await panel.getByRole('status').filter({hasText:'Local sources: oewn'}).waitFor();
  const context='我把工资存进了储蓄账户。';
  await panel.getByRole('textbox',{name:'Optional English context for local candidate ranking'}).fill(context);
  await panel.getByRole('button',{name:'Look up'}).click();
  await panel.getByRole('status').filter({hasText:'Context ranking:'}).waitFor();
  assert.ok(!('semanticContext' in payloads.at(-1)));
  const checkbox=panel.getByRole('checkbox',{name:'Experimental semantic ranking (send only entered context to enabled localhost model)'});
  await checkbox.check();
  await panel.getByRole('status').filter({hasText:'Semantic model: experimental similarity ordering'}).waitFor({timeout:90000});
  assert.equal(payloads.at(-1).semanticContext,context);assert.equal(payloads.at(-1).semantic,true);
  assert.ok(await panel.getByText(/Local research · oewn/).count()>1);
  await checkbox.uncheck();
  await panel.getByRole('status').filter({hasText:'Context ranking:'}).waitFor();
  assert.ok(!('semanticContext' in payloads.at(-1)));
  assert.equal(await panel.getByRole('textbox',{name:'Term'}).inputValue(),'bank');
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({scope:'actual offline semantic model, real dictionary and explicit context consent',channels:3,status:'passed'}));
}finally{await browser?.close();server.kill()}
