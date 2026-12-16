import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {BILINGUAL_PIN} from '../browser-extension/bilingual-store-v010.mjs';
const dir=resolve(process.argv[2]),ext=resolve('browser-extension'),profile=await mkdtemp(join(tmpdir(),'pareno-bilingual-'));let ctx;
const manifest=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));
const files=[join(dir,'manifest.json'),...manifest.shards.map(s=>join(dir,s.file))];
const probe='focus',shard=manifest.shards.find(s=>s.first<=probe&&probe<=s.last),expected=JSON.parse(await readFile(join(dir,shard.file),'utf8'))[probe];assert.ok(expected.length);
try{
 ctx=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');
 const items=manager.locator('extensions-item');await items.first().waitFor({state:'attached'});let id;
 for(let i=0;i<40&&!id;i++){id=await items.evaluateAll(xs=>xs.find(e=>e.data?.name==='PARENO Browser (Beta)')?.data?.id);if(!id)await manager.waitForTimeout(250)}assert.match(id,/^[a-p]{32}$/);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/sidepanel.html');await panel.locator('#bilingual-dictionary summary').click();
 const status=panel.locator('#bilingual-status');await panel.locator('#bilingual-files').setInputFiles(files);const t=performance.now();await panel.locator('#bilingual-install').click();await status.filter({hasText:'80,969 bilingual headwords installed locally'}).waitFor({timeout:120000});const installMs=Math.round(performance.now()-t);
 await panel.locator('#bilingual-files').setInputFiles(files.slice(0,-1));await panel.locator('#bilingual-install').click();await status.filter({hasText:'Select the exact manifest'}).waitFor();
 await panel.locator('#term').fill(probe);await panel.locator('#lookup').click();const cards=panel.locator('[data-bilingual-source]');await cards.first().waitFor();assert.equal(await cards.count(),expected.length);
 assert.deepEqual(await cards.evaluateAll(xs=>xs.map(x=>x.dataset.bilingualSource)),expected.map(r=>manifest.sources[r.source].id));
 // Actual extension-origin IndexedDB and reader, offline; no external corpus requests.
 await ctx.setOffline(true);const result=await panel.evaluate(async({terms})=>{
 const {createBilingualReader}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));const reader=createBilingualReader(),cold=[],warm=[];
 for(const term of terms){const t=performance.now(),rows=await reader.lookup(term);cold.push(performance.now()-t);if(!rows.length)throw Error('Missing term '+term);const w=performance.now(),again=await reader.lookup(term);warm.push(performance.now()-w);if(JSON.stringify(rows)!==JSON.stringify(again))throw Error('Cache parity')}
 const p95=a=>a.sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];return {coldP95Ms:p95(cold),warmP95Ms:p95(warm),...reader.stats()}
 },{terms:manifest.shards.map(s=>s.first)});
 assert.equal(result.forms,BILINGUAL_PIN.forms);assert.ok(result.cachedShards<=3);
 // A real extension page opened as a browser tab has an internal top-frame
 // sender. Exercise the actual MV3 worker and installed IDB, offline.
 const workerTerms=[];for(const sh of manifest.shards){const data=JSON.parse(await readFile(join(dir,sh.file),'utf8'));const term=Object.keys(data).find(k=>/^[a-z]{6,18}$/.test(k)&&data[k].some(r=>r.source===2&&r.definitions[0].length<=160)&&!data[k].some(r=>r.source===1));if(term)workerTerms.push(term);if(workerTerms.length===6)break}assert.equal(workerTerms.length,6);
 const bridge=await panel.evaluate(async terms=>{
 const type='pareno-bilingual-v010',send=(action,terms)=>chrome.runtime.sendMessage({type,action,...(terms?{terms}:{})});
 const status=await send('status'),begin=performance.now(),result=await send('lookup',terms),batchMs=performance.now()-begin;
 const over=await send('lookup',Array.from({length:257},(_,i)=>'x'+String(i).replace(/[0-9]/g,n=>String.fromCharCode(97+Number(n)))));const invalid=await send('lookup',['https://example.org/']);
 return {status,result,over,invalid,batchMs}
 },workerTerms);
 assert.deepEqual(bridge.status,{ok:true,installed:true});assert.equal(bridge.result.rows.length,6);assert.ok(bridge.result.rows.every(r=>r.source==='Kaikki'&&r.definitionLocale==='zh'&&r.gloss.length<=160));assert.deepEqual(bridge.over,{ok:false});assert.deepEqual(bridge.invalid,{ok:false});
 const phraseTerms=[];for(const sh of manifest.shards){const data=JSON.parse(await readFile(join(dir,sh.file),'utf8'));const phrase=Object.keys(data).find(k=>k.length<=80&&/^[a-z][a-z'-]{0,39}(?: [a-z][a-z'-]{0,39}){1,3}$/.test(k)&&data[k].some(r=>r.source===1||r.source===2)&&data[k].filter(r=>r.source===1||r.source===2).every(r=>r.definitions[0].length<=160));if(phrase)phraseTerms.push(phrase);if(phraseTerms.length===4)break}assert.equal(phraseTerms.length,4);
 const phraseBatch=await panel.evaluate(terms=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'lookup',terms}),phraseTerms);
 assert.equal(phraseBatch.ok,true);assert.deepEqual(phraseBatch.rows.map(r=>r.term),phraseTerms);


 // Native worker research inspection must preserve exact rows and fail closed.
 const inspection=await panel.evaluate(term=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'inspect',term}),probe);
 assert.equal(inspection.ok,true);assert.equal(inspection.installed,true);assert.equal(inspection.result.lookupTerm,probe);
 assert.equal(inspection.result.rows.length,expected.length);assert.equal(inspection.result.annotationApproved,false);
 assert.equal(inspection.result.morphology,'unavailable');assert.equal(inspection.result.context,'abstain');
 const invalidInspection=await panel.evaluate(()=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'inspect',term:'https://example.org/'}));
 assert.deepEqual(invalidInspection,{ok:false});
 // Failed reimport must preserve previous verified inventory.
 const badDir=join(profile,'corrupt-fixture');await mkdir(badDir);const badPath=join(badDir,manifest.shards.at(-1).file);await writeFile(badPath,Buffer.alloc(manifest.shards.at(-1).bytes));await panel.locator('#bilingual-files').setInputFiles([...files.slice(0,-1),badPath]);await panel.locator('#bilingual-install').click();await status.filter({hasText:'Shard checksum mismatch'}).waitFor({timeout:120000});
 await panel.locator('#lookup').click();await cards.first().waitFor();assert.equal(await cards.count(),expected.length);
 await panel.locator('#bilingual-remove').click();await status.filter({hasText:'not installed'}).waitFor();
 const missing=await panel.evaluate(async()=>{const {createBilingualReader}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return createBilingualReader().lookup('focus')});assert.deepEqual(missing,[]);
 const inspectionMissing=await panel.evaluate(()=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'inspect',term:'focus'}));
 assert.deepEqual(inspectionMissing,{ok:true,installed:false,result:null});
 const workerMissing=await panel.evaluate(()=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'lookup',terms:['focus']}));assert.deepEqual(workerMissing,{ok:true,installed:false,rows:[]});
 console.log(JSON.stringify({status:'native-bilingual-index-passed',installMs,...result,offline:true,workerBatchMs:Math.round(bridge.batchMs*10)/10,workerMatches:bridge.result.rows.length,workerPhraseMatches:phraseBatch.rows.length,oversizedRejected:true,workerRemovalPassed:true,researchInspectionPassed:true,sourceRecords:expected.length,corruptReimportPreserved:true,removed:true,scope:'Chromium extension IndexedDB and sidepanel lookup; not webpage annotation'}));
}finally{await ctx?.close();await rm(profile,{recursive:true,force:true})}
