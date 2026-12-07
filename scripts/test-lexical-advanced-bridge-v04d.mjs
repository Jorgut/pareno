import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
const locale=process.argv[2];if(!['ko','ar'].includes(locale))throw Error('locale required');
const term=locale==='ko'?'먹었습니다':'الكتاب',lemma=locale==='ko'?'먹다':'كتاب',source=locale==='ko'?'kiwi':'camel-tools';
const port=8768,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port',String(port)],{stdio:['ignore','pipe','inherit'],env:{...process.env,PARENO_ADVANCED_MORPHOLOGY:'1'}});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server startup timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 async function lookup(flags){const r=await fetch(origin+'/api/lexical',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({term,locale,...flags})});assert.equal(r.status,200);return r.json()}
 const exact=await lookup({});assert.equal(exact.advancedAnalysis,undefined);
 const analysis=await lookup({advanced:true});assert.equal(analysis.advancedStatus,'candidate-only');assert.ok(analysis.advancedAnalysis.some(a=>a.source===source&&a.lemmaCandidate));assert.equal(analysis.morphology,undefined);
 const expanded=await lookup({advanced:true,expand:true});assert.equal(expanded.queryTerm,term);assert.ok(expanded.morphology.some(a=>a.form===lemma&&a.source===source));assert.ok(expanded.senses.some(s=>s.term===lemma&&s.match?.method==='expanded'));
 const key=s=>JSON.stringify([s.source,s.version,s.digest,s.id]);
 assert.ok(exact.senses.every(s=>expanded.senses.some(t=>key(s)===key(t))));
 assert.equal(new Set(expanded.senses.map(key)).size,expanded.senses.length);
 assert.equal(expanded.semanticOrder,undefined);
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [channel,path] of [['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']]){
  await page.goto(origin+path);const panel=page.locator('[data-lexical-channel="'+channel+'"]');await panel.getByRole('status').filter({hasText:'2 candidate senses'}).waitFor();
  await panel.getByRole('textbox',{name:'Term'}).fill(term);await panel.getByRole('combobox',{name:'Source language'}).selectOption(locale);await panel.getByRole('checkbox',{name:'Use locally built dictionary and CEFR resources (optional)'}).check();
  await panel.getByRole('checkbox',{name:'Advanced Korean / Arabic analysis (optional local model)'}).check();
  await panel.getByRole('heading',{name:'Advanced morphology',exact:true}).waitFor();
  await panel.getByRole('checkbox',{name:'Expand word forms (experimental)'}).check();
  await panel.getByText('Expanded form: '+lemma,{exact:false}).first().waitFor();
  assert.equal(await panel.getByRole('textbox',{name:'Term'}).inputValue(),term);
  assert.ok(await panel.evaluate(e=>{const p=e.shadowRoot.querySelector('.panel');return p.scrollWidth<=p.clientWidth+1}));
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({scope:'actual model and supplemental dictionary loopback integration',channels:3,locale,term,lemma,exactRecords:exact.senses.length,expandedRecords:expanded.senses.length,modelRecords:expanded.advancedAnalysis.length}));
}finally{await browser?.close();server.kill()}
