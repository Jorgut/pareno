import {chromium} from 'playwright';import assert from 'node:assert/strict';import {readFile,mkdir} from 'node:fs/promises';import {createServer} from 'node:http';
const html='<!doctype html><meta charset="utf-8"><main><nav>provocative</nav><article id="decoy"><p>rubric</p></article><article id="reading-body"><p id="first">Every nonfiction writer needs a provocative thought and a rubric.</p><p id="second">Anecdote and counterargument improve persuasion.</p><p contenteditable="true">provocative rubric</p><p hidden>empirical</p><p><a href="#">interoperability</a></p></article></main>';
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await chromium.launch();const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
 const raw=await readFile('browser-extension/daily-reader-bundle.js','utf8');const glossary=JSON.parse(await readFile('browser-extension/daily-glossary.json','utf8'));assert.ok(glossary.entries.length>=150);
 await page.evaluate(()=>{let listeners=[];let settings={parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:30,unknownGrades:true}};globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>structuredClone(Array.isArray(keys)?Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]])):settings)},onChanged:{addListener:f=>listeners.push(f)}}});globalThis.setPilotSettings=patch=>{Object.assign(settings,patch);for(const f of listeners)f(patch,'local')}});
 await page.addScriptTag({content:raw});await page.waitForTimeout(300);const mark='span[data-pareno-daily-v051]';assert.equal(await page.locator(mark).count(),0);
 await page.evaluate(()=>setPilotSettings({parenoDailySites:[location.origin]}));await page.locator('#first '+mark).first().waitFor();const diag=await page.evaluate(()=>globalThis.__parenoDailyStatus);assert.equal(diag.state,'annotated');assert.equal(diag.readerBuild,'v09-hud-1');assert.ok(Number.isFinite(diag.scanMs)&&diag.scanMs>=0);assert.equal(diag.rootKind,'article');assert.equal(diag.packInstalled,false);assert.equal(diag.dictionaryEntries,glossary.entries.length);assert.ok(diag.scannedChars>0);assert.equal(await page.locator('#first '+mark).count(),3);assert.equal(await page.locator('#second '+mark).count(),2);assert.equal(await page.locator('#decoy '+mark+', nav '+mark+', [contenteditable] '+mark+', [hidden] '+mark+', a '+mark).count(),0);
 // A SPA can hide its old article without changing text or removing DOM nodes.
 await page.evaluate(()=>{const alt=document.createElement('article');alt.id='alternate';alt.hidden=true;alt.innerHTML='<p>Empirical methodology and inference.</p>';document.querySelector('main').append(alt);document.querySelector('#reading-body').hidden=true;alt.hidden=false});
 await page.waitForFunction(()=>document.querySelectorAll('#alternate [data-pareno-daily-v051]').length===3);
 assert.equal(await page.locator('#reading-body '+mark).count(),0);
 await page.evaluate(()=>{document.querySelector('#alternate').hidden=true;document.querySelector('#reading-body').hidden=false});
 await page.waitForFunction(()=>document.querySelectorAll('#reading-body [data-pareno-daily-v051]').length===5);
 assert.equal(await page.locator('#alternate '+mark).count(),0);
 await page.evaluate(()=>document.querySelector('#reading-body p').setAttribute('aria-hidden','true'));
 await page.waitForFunction(()=>document.querySelectorAll('#reading-body [data-pareno-daily-v051]').length===2);
 await page.evaluate(()=>document.querySelector('#reading-body p').removeAttribute('aria-hidden'));
 await page.waitForFunction(()=>document.querySelectorAll('#reading-body [data-pareno-daily-v051]').length===5);
 console.log('SPA visibility-only root switch and hidden paragraph restoration passed');
 await page.evaluate(()=>{const p=document.createElement('p');p.id='dynamic';p.textContent='Empirical methodology and inference.';document.querySelector('#reading-body').append(p)});await page.locator('#dynamic '+mark).first().waitFor();assert.equal(await page.locator('#dynamic '+mark).count(),3);
 await page.evaluate(()=>{const a=document.querySelector('#reading-body');a.innerHTML='<p id="next">The preliminary hypothesis needs validation.</p>'});await page.locator('#next '+mark).first().waitFor();assert.equal(await page.locator('#next '+mark).count(),3);
 // User-reported regression: 12 terms, no partial component annotations.
 const reported=['coyote time','hitstop','impact frame','perceived latency','optimistic UI','graceful degradation','progressive disclosure','information scent','liveness','deadlock freedom','linearizability','vacuously true'];
 await page.evaluate(terms=>{const a=document.querySelector('#reading-body');a.replaceChildren(...terms.map(term=>{const p=document.createElement('p');p.textContent=term;a;return p}))},reported);
 await page.waitForFunction(()=>document.querySelectorAll('#reading-body [data-pareno-daily-v051]').length===12);
 assert.deepEqual(await page.locator('#reading-body '+mark).evaluateAll(x=>x.map(e=>e.getAttribute('data-pareno-daily-v051'))),reported.map(t=>t.toLowerCase()));
 // Distinct cross-domain fixture, not a blind independent accuracy estimate.
 await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p>Thermal comfort and embodied carbon affect the building envelope.</p><p>Eventual consistency, race condition and data leakage matter.</p><p>Working capital and customer acquisition cost influence unit economics.</p><p>Confounding variable and confidence interval inform external validity.</p>'});
 await page.waitForFunction(()=>document.querySelectorAll('#reading-body [data-pareno-daily-v051]').length===12);
 assert.equal(await page.locator('[data-pareno-daily-v051="building envelope"]').count(),1);
 assert.equal(await page.locator('[data-pareno-daily-v051="customer acquisition cost"]').count(),1);
 console.log('Reported 12-term phrase regression and distinct 12-term cross-domain fixture passed');
 await mkdir('artifacts/browser-v051',{recursive:true});await page.screenshot({path:'artifacts/browser-v051/daily-reading-fixture.png'});
 // P03: real DOM and trusted keyboard events in the existing local fixture.
 await page.setViewportSize({width:320,height:240});
 await page.emulateMedia({colorScheme:'dark'});
 const annotation=page.locator('[data-pareno-daily-v051="building envelope"]');
 await annotation.focus();await page.keyboard.press('Enter');
 const host=page.locator('[data-pareno-hover-v051]'),dialog=host.getByRole('dialog',{name:'PARENO vocabulary actions'});
 await dialog.waitFor();
 assert.equal(await dialog.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(41, 43, 38)');
 const bounds=await dialog.boundingBox();assert.ok(bounds&&bounds.x>=7&&bounds.y>=7&&bounds.x+bounds.width<=313&&bounds.y+bounds.height<=233);
 await page.mouse.move(1,1);await page.waitForTimeout(450);assert.equal(await dialog.count(),1);
 await page.setViewportSize({width:340,height:260});await page.waitForTimeout(100);assert.equal(await dialog.count(),1);
 const resized=await dialog.boundingBox();assert.ok(resized&&resized.x>=7&&resized.y>=7&&resized.x+resized.width<=333&&resized.y+resized.height<=253);
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(100);assert.equal(await dialog.count(),1);
 await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
 assert.equal(await annotation.evaluate(el=>document.activeElement===el),true);
 await page.emulateMedia({colorScheme:'light'});await annotation.focus();await page.keyboard.press('Space');await dialog.waitFor();
 assert.equal(await dialog.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(250, 249, 245)');
 await dialog.getByRole('button',{name:'Close',exact:true}).click();await dialog.waitFor({state:'detached'});
 assert.equal(await annotation.evaluate(el=>document.activeElement===el),true);
 // R06: actual inline mark readability and keyboard focus, including forced colors.
 assert.equal(await annotation.getAttribute('aria-haspopup'),'dialog');
 const markStyle=await annotation.evaluate(el=>({opacity:getComputedStyle(el).opacity,scale:parseFloat(getComputedStyle(el).fontSize)/parseFloat(getComputedStyle(el.parentElement).fontSize),outline:getComputedStyle(el).outlineStyle}));
 assert.equal(markStyle.opacity,'1');assert.ok(Math.abs(markStyle.scale-.85)<.02);assert.equal(markStyle.outline,'solid');
 await page.emulateMedia({forcedColors:'active',colorScheme:'light'});await annotation.focus();await page.keyboard.press('Enter');await dialog.waitFor();
 assert.equal(await dialog.getAttribute('aria-modal'),'false');
 assert.ok(await dialog.getByRole('button',{name:'Speak',exact:true}).evaluate(el=>parseFloat(getComputedStyle(el).minHeight)>=40));
 assert.equal(await dialog.getByRole('button',{name:'Speak',exact:true}).evaluate(el=>el.getRootNode().activeElement===el),true);
 await page.keyboard.press('Tab');
 assert.equal(await dialog.getByRole('button',{name:'known',exact:true}).evaluate(el=>el.getRootNode().activeElement===el),true);
 await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
 assert.equal(await annotation.evaluate(el=>document.activeElement===el),true);
 await page.emulateMedia({forcedColors:'none'});await page.setViewportSize({width:1280,height:720});
 console.log('R06 annotation size, full opacity, focus, dialog semantics, forced colors and keyboard actions passed');
 console.log('P03 tooltip: dark/light palette, viewport bounds, pinned hover, Escape and Close focus restoration');

 // P07: eleven distinct early terms compete with later user-prioritized vocabulary.
 const priorityTerms=['nonfiction','provocative','rubric','anecdote','counterargument','fluff','persuade','redundant','coherent','concise','articulate'];
 const version=glossary.version;
 await page.evaluate(({terms,version})=>{
  const root=document.querySelector('#reading-body');root.replaceChildren();
  for(const t of [...terms,'empirical','methodology','inference']){const p=document.createElement('p');p.textContent=t;root.append(p)}
  const prefix='parenoDailyFeedbackV1:editorial-'+version+':';
  setPilotSettings({readingPrefs:{level:'A1',density:10,unknownGrades:true},[prefix+'empirical']:'unfamiliar',[prefix+'methodology']:'unsure',[prefix+'inference']:'known'});
 },{terms:priorityTerms,version});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.ranking==='feedback-then-grade-v3'&&globalThis.__parenoDailyStatus.eligibleNewTerms===13&&globalThis.__parenoDailyStatus.annotations===10);
 const rankedTerms=await page.locator('#reading-body '+mark).evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051')));
 assert.ok(rankedTerms.includes('empirical'));assert.ok(rankedTerms.includes('methodology'));assert.ok(!rankedTerms.includes('inference'));
 const ranking=await page.evaluate(()=>globalThis.__parenoDailyStatus);
 assert.equal(ranking.knownTermsSkipped,1);assert.equal(ranking.gradeCoverage,'unverified');
 // Known-only input is distinguishable from no dictionary match.
 await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p>Inference</p>'});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-matches'&&globalThis.__parenoDailyStatus.knownTermsSkipped===1);
 assert.equal(await page.locator(mark).count(),0);
 console.log('P07 feedback priority across paragraphs, density cap, known vocabulary suppression and truthful grade diagnostics passed.');

 // P07.1: explicit inflection fallback, deduplication and source preservation.
 const morphologyText='Evaluating occupants and hypotheses requires care. Evaluated occupants, reevaluating, evaluators.';
 await page.evaluate(text=>{const p=document.createElement('p');p.textContent=text;document.querySelector('#reading-body').replaceChildren(p);setPilotSettings({readingPrefs:{density:10,unknownGrades:true}})},morphologyText);
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='annotated'&&document.querySelectorAll('#reading-body [data-pareno-surface]').length===3);
 const inflected=await page.locator('#reading-body '+mark).evaluateAll(xs=>xs.map(x=>[x.getAttribute('data-pareno-daily-v051'),x.getAttribute('data-pareno-surface')]));
 assert.deepEqual(inflected,[['evaluate','evaluating'],['occupant','occupants'],['hypothesis','hypotheses']]);
 const inflectedMark=page.locator('[data-pareno-surface="evaluating"]');
 await inflectedMark.focus();await page.keyboard.press('Enter');await dialog.waitFor();
 assert.equal(await dialog.locator('strong').textContent(),'evaluating');
 assert.ok((await dialog.textContent()).includes('Base form: evaluate'));
 await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
 await page.evaluate(version=>setPilotSettings({['parenoDailyFeedbackV1:editorial-'+version+':evaluate']:'known'}),version);
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.annotations===2&&globalThis.__parenoDailyStatus.knownTermsSkipped===1);
 assert.equal(await page.locator('[data-pareno-daily-v051="evaluate"]').count(),0);
 await page.evaluate(()=>setPilotSettings({parenoDailySites:[]}));
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='site-off');
 assert.equal(await page.locator('#reading-body p').textContent(),morphologyText);
 await page.evaluate(()=>setPilotSettings({parenoDailySites:[location.origin]}));
 console.log('P07.1 morphology fallback, base-form tooltip, known-lemma suppression and text restoration passed.');



 await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p id="zero">The sun is up. We go to the park.</p>'});await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-matches');assert.equal(await page.locator(mark).count(),0);await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p id="next">The preliminary hypothesis needs validation.</p>'});await page.locator('#next '+mark).first().waitFor();await page.evaluate(()=>setPilotSettings({readingPrefs:{density:30,unknownGrades:false}}));await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-matches'&&globalThis.__parenoDailyStatus.ungradedSkipped>0);assert.equal(await page.locator('#next').textContent(),'The preliminary hypothesis needs validation.');
 await page.evaluate(()=>setPilotSettings({readingPrefs:{density:10,unknownGrades:true}}));await page.locator('#next '+mark).first().waitFor();await page.evaluate(()=>setPilotSettings({parenoDailySites:[]}));await page.waitForFunction(()=>!document.querySelector('[data-pareno-daily-v051]'));assert.equal(await page.locator('#next').textContent(),'The preliminary hypothesis needs validation.');
 console.log('Daily reading Chromium fixture passed: explicit enable, inline glosses, excluded regions, dynamic content, decoy article rejection, no-match diagnostics, navigation-like replacement, ungraded filtering, disable and text restoration');

 // P07.2: synthetic storage fixture, NOT the audited ECDICT source or an import test.
 const freqWords=['abacus','abandon','abbreviate','abdicate','abduct','aberration','abhor','abide','abject','ablaze','abnormal','abolish'];
 assert.ok(freqWords.every(t=>!glossary.entries.some(e=>e.term===t)));
 await page.evaluate(words=>{
  const entries=words.map((term,i)=>({term,gloss:'测试释义',frequencyRank:1500+i*1000}));
  for(let i=entries.length;i<10000;i++){let n=i,s='';for(let j=0;j<4;j++){s=String.fromCharCode(97+n%26)+s;n=Math.floor(n/26)}entries.push({term:'fixture'+s,gloss:'测试',frequencyRank:1500})}
  const digest='5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed';
  const p=document.createElement('p');p.textContent=words.join(' ');document.querySelector('#reading-body').replaceChildren(p);
  setPilotSettings({parenoDailySites:[location.origin],readingPrefs:{level:'A1',density:10,unknownGrades:true},parenoDailyBilingualV1:{schema:1,digest,entries},['parenoDailyFeedbackV1:ecdict-'+digest+':'+words[0]]:'unfamiliar'});
 },freqWords);
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.frequencyEntries===10000&&globalThis.__parenoDailyStatus.annotations===10);
 const frequencySelected=await page.locator('#reading-body '+mark).evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051')));
 assert.deepEqual(frequencySelected,[freqWords[0],...freqWords.slice(3)]);
 const frequencyMark=page.locator('[data-pareno-daily-v051="abolish"]');await frequencyMark.focus();await page.keyboard.press('Enter');await dialog.waitFor();
 assert.match(await dialog.textContent(),/ECDICT source frequency rank: 12,500 \(not a CEFR grade\)/);
 await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
 await page.evaluate(()=>setPilotSettings({parenoDailySites:[],parenoDailyBilingualV1:null}));
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='site-off');
 assert.equal(await page.locator('#reading-body p').textContent(),freqWords.join(' '));
 console.log('P07.2 synthetic frequency ranking, feedback override, source attribution and text restoration passed.');

 // P07.3 synthetic grade-index storage fixture, not independently verified source data.
 const gradeWords=['nonfiction','provocative','rubric','anecdote','counterargument','fluff','persuade','redundant','coherent','concise','articulate','perspective','framework'];
 await page.evaluate(words=>{
  const entries=[{term:'perspective',grades:[{pos:'noun',level:'B1'}]},{term:'framework',grades:[{pos:'noun',level:'A1'},{pos:'noun',level:'B2'}]}];
  for(let i=entries.length;i<3575;i++)entries.push({term:'synthetic-grade-'+i,grades:[{pos:'noun',level:'A1'}]});
  const p=document.createElement('p');p.textContent=words.join(' ');document.querySelector('#reading-body').replaceChildren(p);
  setPilotSettings({parenoDailySites:[location.origin],readingPrefs:{level:'A1',density:10,unknownGrades:true},parenoDailyStudyV1:{schema:1,count:5000,digest:'03047c8ce4d81f82764a08e4a75861a9e2e84ec4b4293459a8335e1a0e574dd1',entries}});
 },gradeWords);
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.studyGradeEntries===3575&&globalThis.__parenoDailyStatus.annotations===10);
 const gradeMarks=await page.locator('#reading-body '+mark).evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051')));
 assert.deepEqual(gradeMarks,[...gradeWords.slice(0,9),'perspective']);
 assert.equal((await page.evaluate(()=>globalThis.__parenoDailyStatus)).gradeCoverage,'unverified');
 const evidenceMark=page.locator('[data-pareno-daily-v051="perspective"]');await evidenceMark.focus();await page.keyboard.press('Enter');await dialog.waitFor();
 assert.ok((await dialog.textContent()).includes('CEFR-J 1.6 headword records: B1 (noun) · not context-verified'));
 await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
 await page.evaluate(()=>setPilotSettings({readingPrefs:{level:'B2',density:10,unknownGrades:true}}));
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.annotations===10&&!document.querySelector('[data-pareno-daily-v051="perspective"]'));
 assert.deepEqual(await page.locator('#reading-body '+mark).evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051'))),gradeWords.slice(0,10));
 await page.evaluate(()=>setPilotSettings({readingPrefs:{level:'C1',density:10,unknownGrades:true}}));
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.annotations===10&&!document.querySelector('[data-pareno-daily-v051="perspective"]'));
 assert.deepEqual(await page.locator('#reading-body '+mark).evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051'))),gradeWords.slice(0,10));
 assert.match(await page.locator('[data-pareno-hud-v09]').locator('#details').textContent(),/no C1\/C2 source grades/);
 // No low-level refill with slack density, conflicts/unknowns obey preference.
 await page.evaluate(()=>setPilotSettings({readingPrefs:{level:'B2',density:60,unknownGrades:true}}));
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.annotations===12&&globalThis.__parenoDailyStatus.withinPreferenceSkipped===1);
 assert.equal(await page.locator('[data-pareno-daily-v051="perspective"]').count(),0);
 assert.equal(await page.locator('[data-pareno-daily-v051="framework"]').count(),1);
 await page.evaluate(()=>setPilotSettings({readingPrefs:{level:'A1',density:60,unknownGrades:false}}));
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.annotations===1&&globalThis.__parenoDailyStatus.ungradedSkipped===12);
 assert.equal(await page.locator('[data-pareno-daily-v051="perspective"]').count(),1);
 await page.evaluate(()=>setPilotSettings({readingPrefs:{level:'B2',density:60,unknownGrades:false}}));
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-matches'&&globalThis.__parenoDailyStatus.withinPreferenceSkipped===1&&globalThis.__parenoDailyStatus.ungradedSkipped===12);
 assert.equal(await page.locator(mark).count(),0);
 await page.evaluate(version=>setPilotSettings({['parenoDailyFeedbackV1:editorial-'+version+':perspective']:'unfamiliar',['parenoDailyFeedbackV1:editorial-'+version+':framework']:'unfamiliar'}),version);
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.annotations===2);
 assert.deepEqual(await page.locator('#reading-body '+mark).evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051'))),['perspective','framework']);
 await page.evaluate(version=>setPilotSettings({['parenoDailyFeedbackV1:editorial-'+version+':perspective']:'known',['parenoDailyFeedbackV1:editorial-'+version+':framework']:'known'}),version);
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-matches'&&globalThis.__parenoDailyStatus.knownTermsSkipped===2);
 // Clear temporary feedback before subsequent fixture cases.
 await page.evaluate(version=>setPilotSettings({['parenoDailyFeedbackV1:editorial-'+version+':perspective']:null,['parenoDailyFeedbackV1:editorial-'+version+':framework']:null}),version);
 console.log('Strict CEFR headword preference, unknown toggle, no refill and explicit feedback override passed');

 await page.evaluate(()=>setPilotSettings({parenoDailySites:[],parenoDailyStudyV1:null}));
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='site-off');
 assert.equal(await page.locator('#reading-body p').textContent(),gradeWords.join(' '));
 console.log('P07.3 synthetic headword evidence, conflicting grade abstention, preference change and original text restoration passed.');

 // P07.4 original controlled sentences, not an independent language-quality benchmark.
 const contextCases=[
  ['The building design uses architecture to organize its facade and materials.','architecture','建筑学'],
  ['The software system architecture contains database services and application modules.','architecture','架构'],
  ['Pedestrian circulation follows corridors and stairs through the lobby.','circulation','流线'],
  ['Blood circulation carries oxygen through vessels and arteries.','circulation','循环'],
  ['The company offers equity to shareholders and investors.','equity','股权'],
  ['Social equity requires fairness and equality of opportunity.','equity','公平'],
  ['We discussed equity.','equity',null],
  ['Company investors own shares. Equity matters.','equity',null],
  ['Equity involves shares and ownership as well as fairness and equality.','equity',null]
 ];
 for(const [sentence,term,expected] of contextCases){
  await page.evaluate(text=>{const p=document.createElement('p');p.textContent=text;document.querySelector('#reading-body').replaceChildren(p);setPilotSettings({parenoDailySites:[location.origin],readingPrefs:{density:10,unknownGrades:true}})},sentence);
  const target=page.locator('[data-pareno-daily-v051="'+term+'"]');await target.waitFor();
  await target.focus();await page.keyboard.press('Enter');await dialog.waitFor();
  const content=await dialog.textContent();
  if(expected)assert.ok(content.includes('Tentative contextual meaning: '+expected),content);
  else assert.ok(content.includes('Context evidence insufficient. All possible meanings retained.'),content);
  const entry=glossary.entries.find(e=>e.term===term);
  assert.ok(content.includes(entry.gloss));assert.ok((await target.textContent()).includes(entry.gloss));
  await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
  await page.evaluate(()=>setPilotSettings({parenoDailySites:[]}));
  await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='site-off');
  assert.equal(await page.locator('#reading-body p').textContent(),sentence);
 }
 console.log('P07.4 contextual tooltip evidence, sentence boundaries, ambiguity abstention and original text preservation passed.');



}finally{await browser?.close();await new Promise(r=>server.close(r))}
