import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdtemp,rm,writeFile,mkdir,cp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {BILINGUAL_PIN} from '../browser-extension/bilingual-store-v010.mjs';
const dir=resolve(process.argv[2]),profile=await mkdtemp(join(tmpdir(),'pareno-bilingual-')),ext=join(profile,'extension');let ctx,server;
const manifest=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));
const files=[join(dir,'manifest.json'),...manifest.shards.map(s=>join(dir,s.file))];
const probe='focus',shard=manifest.shards.find(s=>s.first<=probe&&probe<=s.last),expected=JSON.parse(await readFile(join(dir,shard.file),'utf8'))[probe];assert.ok(expected.length);
try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-extension'),ext,{recursive:true});
 const mf=join(ext,'manifest.json'),config=JSON.parse(await readFile(mf,'utf8'));
 config.host_permissions=['http://127.0.0.1/*'];await writeFile(mf,JSON.stringify(config));
 ctx=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');
 const items=manager.locator('extensions-item');await items.first().waitFor({state:'attached'});let id;
 for(let i=0;i<40&&!id;i++){id=await items.evaluateAll((xs,name)=>xs.find(e=>e.data?.name===name)?.data?.id,config.name);if(!id)await manager.waitForTimeout(250)}assert.match(id,/^[a-p]{32}$/);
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
 // Reload the real panel while offline. The installed IndexedDB inventory must
 // remain usable, not merely survive within the current panel JavaScript realm.
 await panel.reload();
 await panel.locator('#bilingual-dictionary summary').click();
 await panel.locator('#bilingual-status').filter({hasText:'80,969 bilingual headwords installed locally'}).waitFor();
 await panel.locator('#term').fill(probe);await panel.locator('#lookup').click();await cards.first().waitFor();assert.equal(await cards.count(),expected.length);
 const reloaded=await panel.evaluate(async term=>{const {bilingualStatus,createBilingualReader}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return {status:await bilingualStatus(),rows:await createBilingualReader().lookup(term)}},probe);
 assert.equal(reloaded.status.count,BILINGUAL_PIN.forms);assert.deepEqual(reloaded.rows.map(r=>r.definitions),expected.map(r=>r.definitions));assert.deepEqual(reloaded.rows.map(r=>r.source),expected.map(r=>manifest.sources[r.source].id));
 console.log('Offline bilingual panel reload, persisted inventory and exact lookup passed');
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


 // Join the installed corpus, real MV3 worker and isolated content script.
 // The only manifest change is a loopback-only fixture grant.
 const editorial=JSON.parse(await readFile('browser-extension/daily-glossary.json','utf8'));
 const editorialText=JSON.stringify(editorial).toLowerCase();
 const unique=workerTerms.filter(t=>!editorialText.includes('"'+t+'"'));
 assert.ok(unique.length>=1,'Need an independent non-editorial corpus probe');
 const term=unique[0],expectedRow=bridge.result.rows.find(r=>r.term===term);
 assert.ok(expectedRow);
 const fixtureText='The '+term+' appears in this research example.';
 server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><article><p id="probe">'+fixtureText+'</p></article><aside>Private unrelated words</aside>')});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 await ctx.setOffline(false);
 await panel.evaluate(async origin=>{await chrome.storage.local.set({parenoDailySites:[origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:60,unknownGrades:true}})},origin);
 const page=await ctx.newPage();await page.goto(origin);
 await ctx.setOffline(true);
 const tab=await panel.evaluate(async origin=>(await chrome.tabs.query({})).find(t=>t.url?.startsWith(origin))?.id,origin);assert.ok(tab);
 const begin=performance.now();
 await panel.evaluate(tab=>chrome.scripting.executeScript({target:{tabId:tab},files:['daily-reader-bundle.js']}),tab);
 const mark=page.locator('[data-pareno-daily-v051="'+term+'"]');await mark.waitFor();
 assert.equal(await mark.textContent(),'（'+expectedRow.gloss+'）');assert.match(await mark.getAttribute('title'),/Kaikki/);
 assert.equal(await page.locator('aside [data-pareno-daily-v051]').count(),0);
 const nativePageMs=performance.now()-begin;
 const hud=page.locator('[data-pareno-hud-v09]');await hud.getByRole('button',{name:'Pause',exact:true}).click();await mark.waitFor({state:'detached'});assert.equal(await page.locator('#probe').textContent(),fixtureText);
 await hud.getByRole('button',{name:'Resume',exact:true}).click();await mark.waitFor();
 console.log('Native corpus webpage integration',JSON.stringify({term,source:expectedRow.source,gloss:expectedRow.gloss,nativePageMs,offline:true,realWorker:true,realIndexedDB:true}));
 // Native phrase probes: use real corpus rows, not mocked runtime messages.
 const phraseRow=phraseBatch.rows.find(r=>!editorialText.includes('"'+r.term+'"'));
 assert.ok(phraseRow,'Independent phrase corpus probe missing');
 await page.evaluate(phrase=>{
  const article=document.querySelector('article');
  const p=document.createElement('p');p.id='phrase-probe';p.textContent=phrase+'.';article.append(p);
  const split=document.createElement('p');split.id='phrase-split';split.textContent=phrase.replace(' ', ', ')+'.';article.append(split);
  const nodes=document.createElement('p');nodes.id='phrase-nodes';const words=phrase.split(' ');nodes.append(words.shift()+' ');const span=document.createElement('span');span.textContent=words.join(' ')+'.';nodes.append(span);article.append(nodes);
 },phraseRow.term);
 const phraseMark=page.locator('#phrase-probe [data-pareno-daily-v051="'+phraseRow.term+'"]');
 await phraseMark.waitFor();assert.equal(await phraseMark.textContent(),'（'+phraseRow.gloss+'）');
 assert.equal(await page.locator('#phrase-probe [data-pareno-daily-v051]').count(),1,'Longest phrase must suppress component annotations');
 assert.equal(await page.locator('#phrase-split [data-pareno-daily-v051="'+phraseRow.term+'"]').count(),0);
 assert.equal(await page.locator('#phrase-nodes [data-pareno-daily-v051="'+phraseRow.term+'"]').count(),0);
 await hud.getByRole('button',{name:'Pause',exact:true}).click();await phraseMark.waitFor({state:'detached'});assert.equal(await page.locator('#phrase-probe').textContent(),phraseRow.term+'.');
 await hud.getByRole('button',{name:'Resume',exact:true}).click();await phraseMark.waitFor();
 console.log('Native corpus phrase integration',JSON.stringify({term:phraseRow.term,source:phraseRow.source,overlapSuppressed:true,punctuationBoundary:true,nodeBoundary:true,offline:true}));
 // Research-only morphology integration against actual installed IndexedDB.
 // The audited payload is supplied by CI, never persisted or enabled in page annotations.
 if(process.argv[3]){
  const payload=JSON.parse(await readFile(resolve(process.argv[3]),'utf8'));
  assert.equal(payload.distributionApproved,false);
  const vocabulary=new Set();
  for(const sh of manifest.shards){const data=JSON.parse(await readFile(join(dir,sh.file),'utf8'));for(const key of Object.keys(data))vocabulary.add(key)}
  const groups={exact:[],unique:[],ambiguous:[]};
  for(const entry of payload.entries){
   const lemmas=[...new Set(entry.relations.map(r=>r.lemma))];
   const group=vocabulary.has(entry.surface)?'exact':lemmas.length===1?'unique':'ambiguous';
   if(groups[group].length<20)groups[group].push({term:entry.surface,lemma:lemmas.length===1?lemmas[0]:null,group});
  }
  for(const group of Object.values(groups))assert.equal(group.length,20,'Missing real morphology probe group');
  const cases=Object.values(groups).flat();
  const results=await panel.evaluate(async({payload,cases})=>{
   const {createBilingualReader}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));
   const {createLanguageEngine}=await import(chrome.runtime.getURL('shared/language-engine-v010.mjs'));
   const engine=createLanguageEngine({reader:createBilingualReader(),morphologyPayload:payload});
   const results=[];for(const c of cases){const t=performance.now();const r=await engine.inspect({term:c.term});results.push({term:c.term,lookupTerm:r.lookupTerm,status:r.morphology.status,rows:r.rows.length,approved:r.annotationApproved,ms:performance.now()-t})}return results;
  },{payload,cases});
  for(const [i,c] of cases.entries()){
   const result=results[i];assert.equal(result.approved,false);
   if(c.group==='exact'){assert.equal(result.status,'exact-headword');assert.equal(result.lookupTerm,c.term);assert.ok(result.rows>0)}
   if(c.group==='unique'){assert.equal(result.status,'candidate');assert.equal(result.lookupTerm,c.lemma);assert.ok(result.rows>0)}
   if(c.group==='ambiguous'){assert.equal(result.status,'ambiguous');assert.equal(result.lookupTerm,c.term);assert.equal(result.rows,0)}
  }
  const sorted=results.map(r=>r.ms).sort((a,b)=>a-b);
  console.log('Native morphology research integration',JSON.stringify({probes:cases.length,exact:groups.exact.length,unique:groups.unique.length,ambiguous:groups.ambiguous.length,p95Ms:sorted[Math.ceil(sorted.length*.95)-1],offline:true,automaticAnnotation:false,independentAccuracyVerified:false}));
 }
 // D05.5: real sense identities + deliberately synthetic cue contracts.
 // This verifies ranking and provenance, NOT linguistic WSD accuracy.
 const contextTerms=[];
 for(const sh of manifest.shards){
  const data=JSON.parse(await readFile(join(dir,sh.file),'utf8'));
  for(const [key,rows] of Object.entries(data)){
   if(/^[a-z]{3,20}$/.test(key)&&rows.filter(r=>r.source===2).length>=2)contextTerms.push(key);
   if(contextTerms.length>=20)break;
  }
  if(contextTerms.length>=20)break;
 }
 assert.ok(contextTerms.length>=10);
 const contextReport=await panel.evaluate(async terms=>{
  const {createBilingualReader}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));
  const {createLanguageEngine}=await import(chrome.runtime.getURL('shared/language-engine-v010.mjs'));
  const reader=createBilingualReader(),engine=createLanguageEngine({reader});
  const checks=[];let probes=0;
  for(const term of terms){
   const rows=(await reader.lookup(term)).filter(r=>r.source==='kaikki-zhwiktionary'&&r.kind==='extracted-sense'&&r.term===term);
   if(rows.length<2)continue;
   const [first,second]=rows;
   const cueWords=['copper','lantern','orchard','velvet'].filter(w=>w!==term);
   if(cueWords.length!==4)continue;
   const cue=(row,cues)=>({term,source:row.source,id:row.id,version:row.version,digest:row.digest,reviewed:true,cues});
   const e1=cue(first,cueWords.slice(0,2)),e2=cue(second,cueWords.slice(2));
   const run=async(left,right,evidence,expected,selected=null)=>{
    const text=left+' '+term+' '+right,start=left.length+1;
    const r=await engine.inspect({term,text,start,end:start+term.length,evidence});
    checks.push({term,expected,actual:r.context.status,selected:r.context.selected?.id??null,expectedId:selected,approved:r.annotationApproved});
   };
   await run('copper lantern','nearby',[e1,e2],'research-candidate',first.id);
   await run('orchard velvet','nearby',[e1,e2],'research-candidate',second.id);
   await run('copper lantern','nearby',[],'abstain');
   await run('copper lantern','nearby',[{...e1,digest:'invalid'}],'abstain');
   await run('copper lantern','nearby',[{...e1,reviewed:false}],'abstain');
   await run('copper lantern','orchard velvet',[e1,e2],'abstain');
   await run('copper lantern.','nearby',[e1,e2],'abstain');
   probes++;if(probes===10)break;
  }
  return {probes,checks};
 },contextTerms);
 assert.equal(contextReport.probes,10);
 assert.equal(contextReport.checks.length,70);
 for(const c of contextReport.checks){assert.equal(c.actual,c.expected,JSON.stringify(c));assert.equal(c.selected,c.expectedId);assert.equal(c.approved,false)}
 console.log('Native context provenance contracts',JSON.stringify({probes:10,checks:70,offline:true,syntheticCues:true,independentAccuracyVerified:false,automaticAnnotation:false}));

 // Direct source CEFR-J import on actual installed extension, no wordfreq pack.
 if(process.argv[6]){
  const localCEFR=resolve(process.argv[6]),studyStatus=panel.locator('#study-status');
  await panel.locator('#study-dictionary > summary').click();
  await panel.locator('#study-file').setInputFiles(localCEFR);
  await panel.locator('#study-install').click();
  await studyStatus.filter({hasText:'6,864 CEFR-J headwords'}).waitFor();
  const installed=await panel.evaluate(async()=> (await chrome.storage.local.get('parenoDailyStudyV1')).parenoDailyStudyV1);
  assert.equal(installed.digest,'500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9');
  assert.equal(installed.entries.length,6864);assert.equal(installed.entries.reduce((n,r)=>n+r.grades.length,0),7801);
  const editorialTerms=new Set(editorial.entries.filter(r=>/^[a-z]{4,25}$/.test(r.term)).map(r=>r.term));
  const articleText=(await page.locator('article').innerText()).toLowerCase();
  const actual=installed.entries.find(r=>editorialTerms.has(r.term)&&r.grades.every(g=>g.level==='B1')&&!articleText.includes(r.term));
  assert.ok(actual,'Need real B1 source/editorial intersection');
  await page.evaluate(t=>{const p=document.createElement('p');p.id='cefr-probe';p.textContent=t+'.';document.querySelector('article').append(p)},actual.term);
  const cefrMark=page.locator('#cefr-probe [data-pareno-daily-v051="'+actual.term+'"]');
  const pref=(level,unknownGrades)=>panel.evaluate(({level,unknownGrades})=>chrome.storage.local.set({readingPrefs:{schema:1,level,density:60,unknownGrades}}),{level,unknownGrades});
  await pref('A1',false);await cefrMark.waitFor();
  await pref('B1',false);await cefrMark.waitFor({state:'detached'});
  assert.equal(await page.locator('#cefr-probe').textContent(),actual.term+'.');
  await pref('A1',false);await cefrMark.waitFor();
  const corrupt=join(profile,'bad-cefr.json');await writeFile(corrupt,Buffer.alloc(362610));
  await panel.locator('#study-file').setInputFiles(corrupt);
  await panel.locator('#study-install').click();await studyStatus.filter({hasText:'checksum mismatch'}).waitFor();
  assert.equal(await panel.evaluate(async()=> (await chrome.storage.local.get('parenoDailyStudyV1')).parenoDailyStudyV1.digest),'500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9');
  await page.evaluate(()=>document.querySelector('#cefr-probe').remove());
  await pref('unset',true);await mark.waitFor();
  await panel.locator('#study-remove').click();await studyStatus.filter({hasText:'No optional study list installed'}).waitFor();
  await mark.waitFor();
  console.log('Native direct CEFR-J import, 6864 headwords, 7801 source rows, strict A1/B1 preference, corrupt replacement refusal and removal passed');
 }
 // Optional advanced grade import must be user-controlled and work without network.
 if(process.argv[4]){
  const gradeFile=resolve(process.argv[4]),gradeStatus=panel.locator('#advanced-grade-status');
  await panel.locator('#advanced-grade-dictionary > summary').click();
  await panel.locator('#advanced-grade-file').setInputFiles(gradeFile);
  await panel.locator('#advanced-grade-install').click();
  await gradeStatus.filter({hasText:'1,954 headwords'}).waitFor();
  const imported=await panel.evaluate(async()=>{const p=(await chrome.storage.local.get('parenoAdvancedGradeV010')).parenoAdvancedGradeV010;return {forms:p.entries.length,records:p.entries.reduce((n,r)=>n+r.grades.length,0),bad:p.entries.some(r=>r.grades.some(g=>!g.pos||g.pos==='vern'))}});
  assert.deepEqual(imported,{forms:1954,records:2095,bad:false});
  // Independent of fabricated grade fixtures: choose a real, unambiguous C1
  // grade from the imported pinned CSV, intersected with original editorial rows.
  const actualGrades=await panel.evaluate(async()=> (await chrome.storage.local.get('parenoAdvancedGradeV010')).parenoAdvancedGradeV010.entries);
  const editorialTerms=new Set(editorial.entries.filter(r=>/^[a-z]{4,25}$/.test(r.term)).map(r=>r.term));
  const gradeProbe=actualGrades.find(r=>editorialTerms.has(r.term)&&r.grades.every(g=>g.level==='C1')&&r.term!==term);
  assert.ok(gradeProbe,'Need a real C1 editorial headword intersection');
  await page.evaluate(term=>{const p=document.createElement('p');p.id='grade-probe';p.textContent=term+'.';document.querySelector('article').append(p)},gradeProbe.term);
  const gradeMark=page.locator('#grade-probe [data-pareno-daily-v051="'+gradeProbe.term+'"]');
  const setPreference=(level,unknownGrades)=>panel.evaluate(({level,unknownGrades})=>chrome.storage.local.set({readingPrefs:{schema:1,level,density:60,unknownGrades}}),{level,unknownGrades});
  await setPreference('B2',false);
  await gradeMark.waitFor();
  await mark.waitFor({state:'detached'});
  await setPreference('C1',false);
  await gradeMark.waitFor({state:'detached'});
  assert.equal(await page.locator('#grade-probe').textContent(),gradeProbe.term+'.');
  await setPreference('B2',false);await gradeMark.waitFor();
  await page.evaluate(()=>document.querySelector('#grade-probe').remove());
  await setPreference('unset',true);await mark.waitFor();
  console.log('Native strict grade preference with pinned Octanove C1 evidence, unknown exclusion and restoration passed');

  await hud.locator('#details').filter({hasText:'Octanove C1/C2 headword evidence'}).waitFor({state:'attached'});
  assert.match(await hud.locator('#details').textContent(),/Octanove C1\/C2/);
  await mark.waitFor();
  const badGrade=join(profile,'bad-grade.csv');await writeFile(badGrade,Buffer.alloc(46462));
  await panel.locator('#advanced-grade-file').setInputFiles(badGrade);await panel.locator('#advanced-grade-install').click();
  await gradeStatus.filter({hasText:'exact audited Octanove'}).waitFor();
  assert.equal(await panel.evaluate(async()=>((await chrome.storage.local.get('parenoAdvancedGradeV010')).parenoAdvancedGradeV010?.entries?.length)),1954);
  await panel.locator('#advanced-grade-remove').click();await gradeStatus.filter({hasText:'No advanced grade resource installed'}).waitFor();
  await hud.locator('#details').filter({hasText:'No grade resource installed; level ranking unavailable.'}).waitFor({state:'attached'});
  await mark.waitFor();
  console.log('Native advanced grade resource',JSON.stringify({forms:1954,records:2095,offline:true,invalidImportPreserved:true,removed:true,dictionaryPreserved:true}));
 }
 // Native worker research inspection must preserve exact rows and fail closed.
 const inspection=await panel.evaluate(term=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'inspect',term}),probe);
 assert.equal(inspection.ok,true);assert.equal(inspection.installed,true);assert.equal(inspection.result.lookupTerm,probe);
 assert.equal(inspection.result.rows.length,expected.length);assert.equal(inspection.result.annotationApproved,false);
 assert.equal(inspection.result.morphology,'unavailable');assert.equal(inspection.result.context,'abstain');
 const invalidInspection=await panel.evaluate(()=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'inspect',term:'https://example.org/'}));
 assert.deepEqual(invalidInspection,{ok:false});
 // Failed reimport must preserve previous verified inventory.
 if(process.argv[5]){
  const packPath=resolve(process.argv[5]),before=await panel.evaluate(async()=>{const {bilingualStatus}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return bilingualStatus()});
  await panel.locator('#bilingual-files').setInputFiles(packPath);await panel.locator('#bilingual-install').click();
  let packGeneration=before.generation;
  for(let i=0;i<240;i++){packGeneration=await panel.evaluate(async()=>{const {bilingualStatus}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return (await bilingualStatus())?.generation||null});if(packGeneration&&packGeneration!==before.generation)break;await panel.waitForTimeout(250)}
  assert.ok(packGeneration&&packGeneration!==before.generation,'single-file import did not replace the installed generation: '+await status.textContent());
  await status.filter({hasText:'80,969 bilingual headwords installed locally'}).waitFor({timeout:120000});
  const after=await panel.evaluate(async()=>{const {bilingualStatus}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return bilingualStatus()});
  assert.equal(after.count,80969);assert.notEqual(after.generation,before.generation);
  const bytes=await readFile(packPath),badPack=join(profile,'corrupt.pareno-dict');bytes[bytes.length-1]^=1;await writeFile(badPack,bytes);
  await panel.locator('#bilingual-files').setInputFiles(badPack);await panel.locator('#bilingual-install').click();await status.filter({hasText:'Shard checksum mismatch'}).waitFor({timeout:120000});
  const preserved=await panel.evaluate(async()=>{const {bilingualStatus}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return bilingualStatus()});assert.deepEqual(preserved,after);
  console.log('Single-file dictionary native import',JSON.stringify({forms:80969,bytes:bytes.length,offline:true,corruptReplacementPreserved:true}));
 }
 const badDir=join(profile,'corrupt-fixture');await mkdir(badDir);const badPath=join(badDir,manifest.shards.at(-1).file);await writeFile(badPath,Buffer.alloc(manifest.shards.at(-1).bytes));await panel.locator('#bilingual-files').setInputFiles([...files.slice(0,-1),badPath]);await panel.locator('#bilingual-install').click();await status.filter({hasText:'Shard checksum mismatch'}).waitFor({timeout:120000});
 await panel.locator('#lookup').click();await cards.first().waitFor();assert.equal(await cards.count(),expected.length);
 await panel.locator('#bilingual-remove').click();await status.filter({hasText:'not installed'}).waitFor();
 await mark.waitFor({state:'detached'});await phraseMark.waitFor({state:'detached'});assert.ok((await page.locator('#probe').textContent()).includes(term));assert.equal(await page.locator('#phrase-probe').textContent(),phraseRow.term+'.');await page.close();
 const missing=await panel.evaluate(async()=>{const {createBilingualReader}=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return createBilingualReader().lookup('focus')});assert.deepEqual(missing,[]);
 const inspectionMissing=await panel.evaluate(()=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'inspect',term:'focus'}));
 assert.deepEqual(inspectionMissing,{ok:true,installed:false,result:null});
 const workerMissing=await panel.evaluate(()=>chrome.runtime.sendMessage({type:'pareno-bilingual-v010',action:'lookup',terms:['focus']}));assert.deepEqual(workerMissing,{ok:true,installed:false,rows:[]});
 console.log(JSON.stringify({status:'native-bilingual-index-passed',installMs,...result,offline:true,workerBatchMs:Math.round(bridge.batchMs*10)/10,workerMatches:bridge.result.rows.length,workerPhraseMatches:phraseBatch.rows.length,oversizedRejected:true,workerRemovalPassed:true,researchInspectionPassed:true,sourceRecords:expected.length,corruptReimportPreserved:true,removed:true,scope:'Chromium extension IndexedDB, sidepanel and local webpage fixture annotation'}));
}finally{await ctx?.close();if(server)await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true})}
