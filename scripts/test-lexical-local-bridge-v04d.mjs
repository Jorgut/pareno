import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const port=8765,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port',String(port)],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Local server startup timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Local server exited')));server.stdout.once('data',()=>{clearTimeout(timeout);resolve()})});
 const response=await fetch(origin+'/api/lexical',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({term:'bank',locale:'en'})});assert.equal(response.status,200);const data=await response.json();assert.ok(data.senses.length>1);assert.ok(data.grades.length>0);assert.ok(data.resources.includes('oewn')&&data.resources.includes('cefr'));assert.ok(data.senses.every(s=>s.source==='oewn'&&s.license==='CC-BY-4.0'));
 const bad=await fetch(origin+'/api/lexical',{method:'POST',headers:{Origin:'https://example.invalid','Content-Type':'application/json'},body:JSON.stringify({term:'bank',locale:'en'})});assert.equal(bad.status,403);
 const unknown=await fetch(origin+'/api/lexical',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({term:'zzzznonwordzzzz',locale:'en'})});const empty=await unknown.json();assert.equal(empty.senses.length,0);assert.equal(empty.grades.length,0);
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));let requests=0;const payloads=[];page.on('request',r=>{if(r.url().endsWith('/api/lexical')){requests++;payloads.push(r.postDataJSON())}});
 for(const [channel,path]of [['writer','/writer/index.html'],['reader','/reader/index.html'],['conversation','/conversation/v03.html']]){
  await page.goto(origin+path);const panel=page.locator('[data-lexical-channel="'+channel+'"]');await panel.getByRole('status').filter({hasText:'2 candidate senses'}).waitFor();
  const before=requests;await panel.getByRole('textbox',{name:'Term'}).fill('bank');await panel.getByRole('button',{name:'Look up'}).click();await panel.getByRole('status').filter({hasText:'2 candidate senses'}).waitFor();await panel.getByRole('heading',{name:/bank/}).first().waitFor();assert.equal(requests,before);
  await panel.getByRole('checkbox',{name:'Use locally built dictionary and CEFR resources (optional)'}).check();
  await panel.getByText('CEFR-J 1.6 · headword/POS records',{exact:true}).waitFor();
  assert.ok(await panel.getByText(/Local research · oewn · CC-BY-4.0/).count()>1);
  assert.ok(await panel.getByText('Wordlist levels, not a sense grade or learner proficiency.').count()===1);
  await panel.getByRole('textbox',{name:'Optional English context for local candidate ranking'}).fill('The financial institution holds money and deposits.');
  await panel.getByRole('button',{name:'Look up'}).click();
  await panel.getByRole('status').filter({hasText:'Context ranking:'}).waitFor();
  assert.ok(payloads.every(p=>!('context' in p)&&Object.keys(p).every(k=>['term','locale','expand'].includes(k))));
  await panel.getByRole('checkbox',{name:'Expand word forms (experimental)'}).check();
  await panel.getByRole('status').filter({hasText:'Context ranking:'}).waitFor();
  assert.equal(payloads.at(-1).expand,true);
  assert.ok(await panel.evaluate(e=>{const p=e.shadowRoot.querySelector('.panel');return p.scrollWidth<=p.clientWidth+1}));
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({status:'passed',scope:'Actual local OEWN and CEFR-J data on three Chromium web prototypes; no corpus uploaded or native-device claim',bankSenses:data.senses.length,bankGradeRows:data.grades.length,channels:3}));
}finally{await browser?.close();server.kill()}
