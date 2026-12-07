import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const port=8767,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port',String(port)],{stdio:['ignore','pipe','inherit']});
let browser;
const report={scope:'Real local supplemental indexes alongside pinned Wiktionary; exact queries, not independent accuracy or native device certification',results:[]};
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Server startup timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(timeout);resolve()})});
 async function lookup(term,locale){const r=await fetch(origin+'/api/lexical',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({term,locale})});assert.equal(r.status,200);return r.json()}
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [locale,term,source,kind,label] of [['ko','학교','krdict','definition','Learner dictionary definition'],['ar','كتاب','freedict','translation','Translation equivalents, not definitions']]){
  const data=await lookup(term,locale);assert.ok(data.resources.includes('wiktionary-research')&&data.resources.includes(source));
  const base=data.senses.filter(s=>s.source==='wiktionary-research'),extra=data.senses.filter(s=>s.source===source);
  assert.ok(base.length&&extra.length);assert.ok(extra.every(s=>s.kind===kind&&s.definitions.every(d=>typeof d==='string'&&d.trim())));
  assert.equal(new Set(data.senses.map(s=>JSON.stringify([s.source,s.id]))).size,data.senses.length);
  const negative=await lookup('zzzznonwordzzzz',locale);assert.equal(negative.senses.length,0);
  const result={locale,source,kind,baselineProbeRecords:base.length,supplementProbeRecords:extra.length,channels:[]};report.results.push(result);
  for(const [channel,path]of [['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']]){
   await page.goto(origin+path);const panel=page.locator('[data-lexical-channel="'+channel+'"]');await panel.getByRole('status').filter({hasText:'2 candidate senses'}).waitFor();
   await panel.getByRole('textbox',{name:'Term'}).fill(term);await panel.getByRole('combobox',{name:'Source language'}).selectOption(locale);
   await panel.getByRole('checkbox',{name:'Use locally built dictionary and CEFR resources (optional)'}).check();
   await panel.getByRole('status').filter({hasText:'Local sources: wiktionary-research, '+source}).waitFor();
   const cards=panel.locator('article').filter({hasText:'Local research · '+source});
   assert.equal(await cards.count(),extra.length);assert.ok(await cards.filter({hasText:label}).count()>0);
   const original=panel.locator('article').filter({hasText:'Local research · wiktionary-research'});assert.equal(await original.count(),base.length);
   if(channel==='reader'){await cards.first().getByRole('button',{name:'Save as unfamiliar'}).click();await cards.first().getByText('Feedback: unfamiliar',{exact:true}).waitFor()}
   else await cards.first().getByText('Feedback: unfamiliar',{exact:true}).waitFor();
   assert.equal(await original.getByText('Feedback: unfamiliar',{exact:true}).count(),0);
   if(channel==='conversation'){await cards.first().getByRole('button',{name:'Remove feedback'}).click();await cards.first().getByText('Feedback: not recorded',{exact:true}).waitFor()}
   assert.ok(await panel.evaluate(e=>{const p=e.shadowRoot.querySelector('.panel');return p.scrollWidth<=p.clientWidth+1}));
   result.channels.push(channel);
  }
 }
 assert.deepEqual(errors,[]);report.status='passed';
}finally{await browser?.close();server.kill();await mkdir('artifacts/lexical-v04d',{recursive:true});await writeFile('artifacts/lexical-v04d/supplement-ui-aggregate.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
