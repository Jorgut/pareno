// Native extension UI imports real pinned resources. External sites are not accessed by the browser.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {PACK_KEY,PACK_DIGEST} from '../browser-extension/daily-bilingual-pack.mjs';
import {STUDY_KEY,STUDY_PACKS} from '../browser-extension/daily-study-pack-v07.mjs';
const [csv,studyDir]=process.argv.slice(2);
if(!csv||!studyDir)throw Error('Usage: test-browser-resources-v08.mjs PINNED.csv STUDY_LIST_DIRECTORY');
const dir=resolve('browser-extension'),profile=await mkdtemp(join(tmpdir(),'pareno-resources-'));
let context;
const start=performance.now();
try{
 context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
 const manager=context.pages()[0]||await context.newPage();
 await manager.goto('chrome://extensions/');
 const items=manager.locator('extensions-item');await items.first().waitFor({state:'attached',timeout:15000});
 let extensionId;
 for(let i=0;i<40&&!extensionId;i++){extensionId=await items.evaluateAll(xs=>xs.find(el=>el.data?.name==='PARENO Browser (Beta)')?.data?.id);if(!extensionId)await manager.waitForTimeout(250)}
 assert.match(extensionId,/^[a-p]{32}$/);
 const panel=await context.newPage(),errors=[];panel.on('pageerror',e=>errors.push(e.message));
 await panel.goto('chrome-extension://'+extensionId+'/sidepanel.html');
 const stored=key=>panel.evaluate(async key=>(await chrome.storage.local.get(key))[key]??null,key);
 // Poll from Node; waitForFunction uses string evaluation disallowed by MV3 CSP.
 const poll=async(fn,label,timeout=30000)=>{const deadline=performance.now()+timeout;while(performance.now()<deadline){if(await fn())return;await new Promise(r=>setTimeout(r,100))}throw Error('Timed out: '+label)};
 const statusIncludes=(id,value)=>async()=>((await panel.locator('#'+id).textContent())||'').includes(value);
 await panel.locator('#daily-dictionary summary').click();
 const begin=performance.now();
 await panel.locator('#daily-pack-file').setInputFiles(resolve(csv));
 await panel.locator('#daily-pack-install').click();
 await poll(statusIncludes('daily-pack-status','10,000 bilingual candidate entries installed locally.'),'ECDICT import',180000);
 const pack=await stored(PACK_KEY);assert.equal(pack.digest,PACK_DIGEST);assert.equal(pack.entries.length,10000);
 const installMs=performance.now()-begin;
 await panel.locator('#daily-pack-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.alloc(1043871)});
 await panel.locator('#daily-pack-install').click();
 await poll(statusIncludes('daily-pack-status','digest mismatch'),'ECDICT corrupt input rejection');
 assert.deepEqual(await stored(PACK_KEY),pack,'failed import must preserve existing pack');
 await panel.locator('#study-dictionary summary').click();
 const tiers=[];
 for(const edition of STUDY_PACKS){
  const file=edition.kind==='cefr-j-direct'?resolve('artifacts/lexical-v04d/cefr-daily-v052.json'):resolve(studyDir,'en-study-'+edition.count+'.json'),bytes=await readFile(file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),edition.digest);
  const t=performance.now();await panel.locator('#study-file').setInputFiles(file);await panel.locator('#study-install').click();
  await poll(async()=> (await stored(STUDY_KEY))?.digest===edition.digest,'study tier '+edition.count);
  const p=await stored(STUDY_KEY);assert.equal(p.entries.length,edition.graded);assert.equal(p.count,edition.count);
  tiers.push({forms:edition.count,gradedForms:p.entries.length,installMs:Math.round(performance.now()-t)});
 }
 let study=await stored(STUDY_KEY);
 await panel.locator('#study-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.alloc(STUDY_PACKS[0].bytes)});
 await panel.locator('#study-install').click();
 await poll(statusIncludes('study-status','checksum mismatch'),'study corrupt input rejection');
 assert.deepEqual(await stored(STUDY_KEY),study);
 // The frozen R04 baseline predates the direct CEFR-J 6864 pack. Test that
 // pack above, then restore the legacy 50k study list so the comparison uses
 // a resource shape both bundles understand.
 const legacyTier=STUDY_PACKS.find(e=>!e.kind&&e.count===50000);
 await panel.locator('#study-file').setInputFiles(resolve(studyDir,'en-study-50000.json'));await panel.locator('#study-install').click();
 await poll(async()=> (await stored(STUDY_KEY))?.digest===legacyTier.digest,'restore legacy 50k study tier');study=await stored(STUDY_KEY);
 // Actual verified imported entries, separate intercepted fixture for the content script.
 const glossary=JSON.parse(await readFile(join(dir,'daily-glossary.json'),'utf8'));
 const builtIn=new Set(glossary.entries.map(r=>r.term));
 const terms=pack.entries.filter(r=>/^[a-z]{5,15}$/.test(r.term)&&!builtIn.has(r.term)).slice(0,6).map(r=>r.term);
 assert.equal(terms.length,6);
 const text=terms.join(' ');
 await context.route('https://example.org/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><article id="body"></article>'}));
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('https://example.org/fixture');
 await page.evaluate(({pack,study,text})=>{
  document.querySelector('#body').textContent=text;
  const settings={parenoDailySites:[location.origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:60,unknownGrades:true},parenoDailyBilingualV1:pack,parenoDailyStudyV1:study};
  globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>structuredClone(Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]])))},onChanged:{addListener(){}}}});
 },{pack,study,text});
 await page.addScriptTag({content:await readFile(join(dir,'daily-reader-bundle.js'),'utf8')});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus?.state==='annotated');
 const marks=await page.locator('[data-pareno-daily-v051]').evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051')));
 assert.deepEqual(marks,terms);
 const diag=await page.evaluate(()=>globalThis.__parenoDailyStatus);
 assert.equal(diag.packInstalled,true);assert.equal(diag.studyGradeEntries,legacyTier.graded);
 await page.evaluate(()=>globalThis.__parenoDailyControl('paused'));
 assert.equal(await page.locator('#body').textContent(),text);
 // Compare the same real-resource snapshots and synthetic long article with the frozen R04 bundle.
 const baselinePath=process.argv[4];if(!baselinePath)throw Error('Provide the pinned R04 baseline bundle');
 const baseline=await readFile(baselinePath,'utf8'),current=await readFile(join(dir,'daily-reader-bundle.js'),'utf8');
 const sentence='Building envelope thermal comfort embodied carbon eventual consistency race condition customer acquisition cost confidence interval. '+text+'. ';
 const paragraphs=Array.from({length:Math.floor(40000/(sentence.length*2))},()=>sentence.repeat(2));
 const original=paragraphs.join('');
 assert.ok(original.length>=30000&&original.length<=50000,'Long article must remain within bounded scan scope');
 const results={baseline:[],optimized:[]};let expectedMarks=null;
 for(let i=0;i<6;i++){
  for(const [kind,source] of (i%2===0?[['baseline',baseline],['optimized',current]]:[['optimized',current],['baseline',baseline]])){
   await page.goto('https://example.org/benchmark');
   await page.evaluate(({pack,study,paragraphs})=>{
    const root=document.querySelector('#body');for(const text of paragraphs){const p=document.createElement('p');p.textContent=text;root.append(p)}
    const settings={parenoDailySites:[location.origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:60,unknownGrades:true},parenoDailyBilingualV1:pack,parenoDailyStudyV1:study};
    globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>structuredClone(Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]])))},onChanged:{addListener(){}}}});
   },{pack,study,paragraphs});
   const t=performance.now();await page.addScriptTag({content:source});
   await page.waitForFunction(()=>globalThis.__parenoDailyStatus?.state==='annotated');
   const elapsed=performance.now()-t,diag=await page.evaluate(()=>globalThis.__parenoDailyStatus);
   const keys=await page.locator('[data-pareno-daily-v051]').evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051')));
   if(expectedMarks===null)expectedMarks=keys;else assert.deepEqual(keys,expectedMarks,'Optimization must preserve annotation order and identities');
   assert.ok(diag.scannedNodes<=2000&&diag.scannedChars<=50000&&keys.length<=60);
   if(kind==='optimized')assert.ok(Number.isFinite(diag.scanMs)&&diag.scanMs>=0);
   await page.evaluate(()=>globalThis.__parenoDailyControl('paused'));
   assert.equal(await page.locator('#body').textContent(),original);
   if(i>0)results[kind].push({elapsedMs:Math.round(elapsed*10)/10,scanMs:diag.scanMs??null});
  }
 }
 const summary=Object.fromEntries(Object.entries(results).map(([key,rows])=>{const values=rows.map(r=>r.elapsedMs).sort((a,b)=>a-b);return [key,{trials:rows.length,medianMs:values[2],maxMs:values[4],samples:rows}]}));
 console.log(JSON.stringify({status:'long-article-comparison',characters:original.length,paragraphs:paragraphs.length,annotationCount:expectedMarks.length,studyForms:study.count,bilingualEntries:pack.entries.length,...summary,scope:'synthetic article, actual imported resource snapshots, same Chromium process, alternating order, first pair warmup excluded; wall-clock injection-to-ready, not live-site performance'}));
 await panel.bringToFront();await panel.locator('#study-remove').click();
 await poll(async()=>!(await stored(STUDY_KEY)),'study removal');
 assert.deepEqual(await stored(PACK_KEY),pack);
 await panel.locator('#daily-pack-remove').click();
 await poll(async()=>!(await stored(PACK_KEY)),'ECDICT removal');
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({status:'real-pinned-resource-native-import-passed',bilingualEntries:pack.entries.length,bilingualInstallMs:Math.round(installMs),mergedDictionaryEntries:diag.dictionaryEntries,studyTiers:tiers,actualResourceFixtureMatches:marks.length,restored:true,corruptedImportsPreservedExisting:true,independentRemoval:true,totalMs:Math.round(performance.now()-start),scope:'native extension UI import; content-script fixture uses verified imported snapshot with mocked storage; not live site or independent language accuracy'}));
}finally{await context?.close();await rm(profile,{recursive:true,force:true})}
