import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const group=process.argv[2];
const probes={
 standard:[['en','bank','oewn'],['zh-Hans','电脑','cedict'],['zh-Hant','電腦','cedict'],['ja','日本','jmdict']],
 corpus:[['es','casa','wiktionary-research'],['fr','maison','wiktionary-research'],['de','Haus','wiktionary-research'],['ru','дом','wiktionary-research'],['ko','학교','wiktionary-research'],['ar','كتاب','wiktionary-research'],['he','ספר','wiktionary-research']]
};
if(!probes[group])throw Error('Specify standard or corpus');
const port=8766,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port',String(port)],{stdio:['ignore','pipe','inherit']});
let browser;
const report={group,scope:'Real-data smoke tests on headless Chromium; no language accuracy or physical-device claim',results:[]};
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Server startup timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(timeout);resolve()})});
 async function lookup(term,locale){const r=await fetch(origin+'/api/lexical',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({term,locale})});assert.equal(r.status,200,locale);return r.json()}
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [locale,term,source] of probes[group]){
  const data=await lookup(term,locale);assert.ok(data.resources.includes(source),locale+' resource');assert.ok(data.senses.length>0,locale+' no senses');
  assert.ok(data.senses.every(s=>s.locale===locale&&s.source===source&&s.definitions.length>0&&s.definitions.every(d=>typeof d==='string'&&d.trim())&&s.license&&s.attribution),locale+' invalid sense');
  const negative=await lookup('zzzznonwordzzzz',locale);assert.equal(negative.senses.length,0,locale+' unknown');
  const row={locale,source,probeCount:data.senses.length,unknownQuery:'pass',channels:[]};report.results.push(row);
  for(const [channel,path]of [['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']]){
   await page.goto(origin+path);const panel=page.locator('[data-lexical-channel="'+channel+'"]');
   await panel.getByRole('status').filter({hasText:'2 candidate senses'}).waitFor();
   await panel.getByRole('textbox',{name:'Term'}).fill(term);
   await panel.getByRole('combobox',{name:'Source language'}).selectOption(locale);
   await panel.getByRole('checkbox',{name:'Use locally built dictionary and CEFR resources (optional)'}).check();
   await panel.getByRole('status').filter({hasText:'Local sources: '+source}).waitFor();
   assert.ok(await panel.getByText('Local research · '+source,{exact:false}).count()>0,locale+' '+channel);
   assert.ok(await panel.evaluate(e=>{const p=e.shadowRoot.querySelector('.panel');return p.scrollWidth<=p.clientWidth+1}),locale+' '+channel+' overflow');
   row.channels.push(channel);
  }
 }
 assert.deepEqual(errors,[]);report.status='passed';
}finally{
 await browser?.close();server.kill();await mkdir('artifacts/lexical-v04d',{recursive:true});await writeFile('artifacts/lexical-v04d/lookup-'+group+'-aggregate.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
