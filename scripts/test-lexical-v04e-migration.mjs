import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {findShard} from '../website/public/lab/multilingual/full-pack-v04e.mjs';
const root='artifacts/lexical-v04d/v04e',old=root+'/historical/en',next=root+'/en',mapPath=root+'/source-diff/edition-diff.json';
const rawA=await readFile(old+'/manifest.json'),rawB=await readFile(next+'/manifest.json'),a=JSON.parse(rawA),b=JSON.parse(rawB),map=JSON.parse(await readFile(mapPath,'utf8'));
const sha=x=>createHash('sha256').update(x).digest('hex');
const bank=async (dir,m)=>JSON.parse(await readFile(dir+'/'+findShard(m.shards,'bank').file,'utf8')).bank;
const oldBank=await bank(old,a),newBank=await bank(next,b),unchanged=new Set(map.exactUnchanged);
const index=oldBank.findIndex(r=>unchanged.has(r.id)&&newBank.some(n=>n.id===r.id));assert.ok(index>=0&&index<100);
const id=oldBank[index].id,newIndex=newBank.findIndex(r=>r.id===id);assert.ok(newIndex>=0&&newIndex<100);
const conflict=map.exactUnchanged.find(x=>x!==id);
const ref=(m,raw,id,state)=>({locale:'en',source:'oewn',version:m.sources[0].version,digest:sha(raw),id,state});
const origin='http://127.0.0.1:8778',server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port','8778'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/lexical'))api.push(r.url())});
 await page.goto(origin+'/reader/index.html');let panel=page.locator('[data-lexical-channel="reader"]');
 await panel.getByText('Complete language dictionaries (V0.4e research)',{exact:true}).click();
 await panel.getByLabel('Complete dictionary language').selectOption('en');
 const input=panel.getByLabel('Complete language manifest and shards'),status=panel.getByLabel('Complete dictionary status');
 await input.setInputFiles([old+'/manifest.json',...a.shards.map(s=>old+'/'+s.file)]);
 await panel.getByRole('button',{name:'Import complete dictionary'}).click();await status.filter({hasText:'v04e-oewn-2024'}).waitFor({timeout:90000});
 await panel.getByRole('textbox',{name:'Term'}).fill('bank');await panel.getByRole('button',{name:'Look up',exact:true}).click();
 const cards=()=>panel.locator('article').filter({hasText:'Complete offline dictionary ·'});
 await cards().nth(index).getByRole('button',{name:'Save as unfamiliar'}).click();await cards().nth(index).getByText('Feedback: unfamiliar',{exact:true}).waitFor();
 const storageKey='pareno.lexical.v04d.feedback.v1';
 // Synthetic learning decisions on real sense identifiers, not independent user evidence.
 await page.evaluate(({key,extra})=>{const state=JSON.parse(localStorage.getItem(key));state.items.push(...extra);localStorage.setItem(key,JSON.stringify(state))},{key:storageKey,extra:[ref(a,rawA,conflict,'unfamiliar'),ref(b,rawB,conflict,'known'),ref(a,rawA,map.changedSameID[0].id,'known'),ref(a,rawA,map.removedIDs[0],'unsure')]});
 await panel.getByText('Optional offline English starter',{exact:true}).click();await panel.getByRole('button',{name:'Cache three lab pages offline'}).click();await panel.getByLabel('Offline starter status').filter({hasText:'Offline lab pages cached'}).waitFor({timeout:40000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);
 const required=b.shards.filter(s=>!a.shards.some(x=>x.sha256===s.sha256));
 await input.setInputFiles([next+'/manifest.json',...required.map(s=>next+'/'+s.file)]);
 await panel.getByRole('button',{name:'Apply verified shard repair'}).click();await status.filter({hasText:'v04e-1'}).waitFor({timeout:90000});
 await cards().nth(newIndex).getByText('Feedback: not recorded',{exact:true}).waitFor();
 await panel.getByText('English edition feedback migration (2024 → 2025)',{exact:true}).click();
 const mInput=panel.getByLabel('Verified edition difference JSON'),mStatus=panel.getByLabel('Edition migration status');
 await mInput.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
 await panel.getByRole('button',{name:'Preview edition migration'}).click();await mStatus.filter({hasText:'checksum mismatch'}).waitFor();
 await mInput.setInputFiles(mapPath);await panel.getByRole('button',{name:'Preview edition migration'}).click();await mStatus.filter({hasText:'Eligible 2 · add 1 · existing 0 · conflicts kept 1 · changed 1 · old-only 1'}).waitFor({timeout:90000});
 // A changed learning record after preview must invalidate the previous decision.
 await page.evaluate(({key,id})=>{const s=JSON.parse(localStorage.getItem(key));s.items.find(r=>r.id===id).state='unsure';localStorage.setItem(key,JSON.stringify(s))},{key:storageKey,id:map.changedSameID[0].id});
 await panel.getByRole('button',{name:'Apply reviewed edition migration'}).click();
 await mStatus.filter({hasText:'Feedback changed; preview again'}).waitFor();
 const before=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);assert.equal(before.items.length,5);
 await panel.getByRole('button',{name:'Preview edition migration'}).click();await mStatus.filter({hasText:'Eligible 2 · add 1 · existing 0 · conflicts kept 1 · changed 1 · old-only 1'}).waitFor({timeout:90000});
 await panel.getByRole('button',{name:'Apply reviewed edition migration'}).click();await mStatus.filter({hasText:'Migrated 1 unchanged senses'}).waitFor({timeout:90000});
 const after=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
 assert.equal(after.items.length,6);assert.deepEqual(after.items.slice(0,5),before.items);
 assert.deepEqual(after.items[5],ref(b,rawB,id,'unfamiliar'));
 // A second import of the same migration map must be idempotent.
 await mInput.setInputFiles(mapPath);await panel.getByRole('button',{name:'Preview edition migration'}).click();
 await mStatus.filter({hasText:'Eligible 2 · add 0 · existing 1 · conflicts kept 1'}).waitFor({timeout:90000});
 assert.equal(await panel.getByRole('button',{name:'Apply reviewed edition migration'}).isDisabled(),true);
 assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey),after);
 const channels=[];
 for(const [channel,path]of [['reader','/reader/index.html'],['writer','/writer/index.html'],['conversation','/conversation/v03.html']]){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});panel=page.locator('[data-lexical-channel="'+channel+'"]');
  await panel.getByRole('textbox',{name:'Term'}).fill('bank');await panel.getByRole('button',{name:'Look up',exact:true}).click();await cards().nth(newIndex).getByText('Feedback: unfamiliar',{exact:true}).waitFor();channels.push(channel);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(api,[]);
 console.log(JSON.stringify({scope:'real 2024-to-2025 OEWN offline edition transition with test feedback',channels,eligible:2,migrated:1,conflictsPreserved:1,changedDeferred:1,oldOnlyDeferred:1,oldRecordsPreserved:true,stalePreviewRejected:true,idempotent:true,checksumRejected:true,requiredShards:required.length,requiredBytes:required.reduce((n,s)=>n+s.bytes,0),apiRequests:0}));
}finally{await browser?.close();server.kill()}
