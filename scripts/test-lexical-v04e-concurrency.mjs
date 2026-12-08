import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
const base='artifacts/lexical-v04d/v04e/en',next=base+'-revision2';
const paths=async dir=>[dir+'/manifest.json',...JSON.parse(await readFile(dir+'/manifest.json','utf8')).shards.map(s=>dir+'/'+s.file)];
const v1=await paths(base),v2=await paths(next);
const origin='http://127.0.0.1:8779',server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port','8779'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const ctx=await browser.newContext();
 const a=await ctx.newPage(),b=await ctx.newPage();
 await Promise.all([a.goto(origin+'/reader/index.html'),b.goto(origin+'/writer/index.html')]);
 const manager=a.locator('[data-lexical-channel="reader"]');
 await manager.getByText('Complete language dictionaries (V0.4e research)',{exact:true}).click();await manager.getByLabel('Complete dictionary language').selectOption('en');
 const input=manager.getByLabel('Complete language manifest and shards');
 await input.setInputFiles(v1);await manager.getByRole('button',{name:'Import complete dictionary'}).click();
 await manager.getByLabel('Complete dictionary status').filter({hasText:'v04e-1'}).waitFor({timeout:90000});
 // Deterministic pause after the stale operation has read its generation token.
 for(const operation of ['importFullLanguage','repairFullLanguage']){
  await input.setInputFiles(v2);
  await a.evaluate(async op=>{
   const runtime=await import('/lab/multilingual/full-pack-v04e.mjs');
   const files=Array.from(document.querySelector('[data-lexical-channel="reader"]').shadowRoot.querySelector('[aria-label="Complete language manifest and shards"]').files);
   const manifest=files.find(f=>f.name==='manifest.json'),original=manifest.arrayBuffer.bind(manifest);
   let release;const gate=new Promise(r=>{release=r});window.releaseManifest=release;window.pausedManifest=false;
   manifest.arrayBuffer=async()=>{window.pausedManifest=true;await gate;return original()};
   window.pendingMutation=runtime[op]('en',files,true).then(()=>({ok:true}),e=>({ok:false,message:e.message}));
  },operation);
  await a.waitForFunction(()=>window.pausedManifest===true);
  await b.evaluate(async()=>{const m=await import('/lab/multilingual/full-pack-v04e.mjs');await m.removeFullLanguage('en',true)});
  await a.evaluate(()=>window.releaseManifest());const result=await a.evaluate(()=>window.pendingMutation);
  assert.equal(result.ok,false);assert.match(result.message,/changed in another tab/);
  assert.equal(await b.evaluate(async()=>{const m=await import('/lab/multilingual/full-pack-v04e.mjs');return (await m.fullLanguageStatus('en')).state}),'missing');
  // Explicit fresh import is still allowed, and lookup remains available.
  await input.setInputFiles(v1);await manager.getByRole('button',{name:'Import complete dictionary'}).click();
  await manager.getByLabel('Complete dictionary status').filter({hasText:'v04e-1'}).waitFor({timeout:90000});
  assert.ok(await b.evaluate(async()=>{const m=await import('/lab/multilingual/full-pack-v04e.mjs');return (await m.lookupFullLanguage('en','bank')).length>1}));
 }
 console.log(JSON.stringify({scope:'actual two-tab WordNet revision race; deterministic paused import and repair',staleImportRejected:true,staleRepairRejected:true,removedPackNotResurrected:true,freshImportWorks:true}));
}finally{await browser?.close();server.kill()}
