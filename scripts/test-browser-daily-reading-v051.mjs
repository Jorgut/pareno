import {chromium} from 'playwright';import assert from 'node:assert/strict';import {readFile,mkdir} from 'node:fs/promises';import {createServer} from 'node:http';
const html='<!doctype html><meta charset="utf-8"><main><nav>provocative</nav><article id="decoy"><p>rubric</p></article><article id="reading-body"><p id="first">Every nonfiction writer needs a provocative thought and a rubric.</p><p id="second">Anecdote and counterargument improve persuasion.</p><p contenteditable="true">provocative rubric</p><p hidden>empirical</p><p><a href="#">interoperability</a></p></article></main>';
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await chromium.launch();const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
 const raw=await readFile('browser-extension/daily-reader-bundle.js','utf8');const glossary=JSON.parse(await readFile('browser-extension/daily-glossary.json','utf8'));assert.ok(glossary.entries.length>=150);
 await page.evaluate(()=>{let listeners=[];let settings={parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:30,unknownGrades:true}};globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>structuredClone(Array.isArray(keys)?Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]])):settings)},onChanged:{addListener:f=>listeners.push(f)}}});globalThis.setPilotSettings=patch=>{Object.assign(settings,patch);for(const f of listeners)f(patch,'local')}});
 await page.addScriptTag({content:raw});await page.waitForTimeout(300);const mark='span[data-pareno-daily-v051]';assert.equal(await page.locator(mark).count(),0);
 await page.evaluate(()=>setPilotSettings({parenoDailySites:[location.origin]}));await page.locator('#first '+mark).first().waitFor();const diag=await page.evaluate(()=>globalThis.__parenoDailyStatus);assert.equal(diag.state,'annotated');assert.equal(diag.packInstalled,false);assert.equal(diag.dictionaryEntries,glossary.entries.length);assert.ok(diag.scannedChars>0);assert.equal(await page.locator('#first '+mark).count(),3);assert.equal(await page.locator('#second '+mark).count(),2);assert.equal(await page.locator('#decoy '+mark+', nav '+mark+', [contenteditable] '+mark+', [hidden] '+mark+', a '+mark).count(),0);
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
 // Morphology regression with the real bundled glossary.
 await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p id="morph">Evaluating assumptions and hypotheses requires care.</p><p id="unknown">The glasses remain on the table.</p>'});
 await page.locator('#morph [data-pareno-daily-v051="evaluate"]').waitFor();assert.equal(await page.locator('#morph [data-pareno-daily-v051="assumption"]').count(),1);assert.equal(await page.locator('#morph [data-pareno-daily-v051="hypothesis"]').count(),1);assert.equal(await page.locator('#unknown '+mark).count(),0);assert.match(await page.locator('#morph [data-pareno-daily-v051="evaluate"]').getAttribute('title'),/form: evaluating/);
 await page.evaluate(()=>setPilotSettings({'parenoDailyFeedbackV1:editorial-0.5.1-editorial-1:evaluate':'known'}));await page.waitForFunction(()=>!document.querySelector('[data-pareno-daily-v051="evaluate"]'));await page.evaluate(()=>setPilotSettings({'parenoDailyFeedbackV1:editorial-0.5.1-editorial-1:evaluate':null}));await page.locator('#morph [data-pareno-daily-v051="evaluate"]').waitFor();
 console.log('Morphology inline lookup, unknown abstention and lemma feedback passed');
 await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p id="context">Investors hold equity shares.</p>'});await page.locator('#context [data-pareno-daily-v051="equity"]').waitFor();assert.match(await page.locator('#context [data-pareno-daily-v051="equity"]').textContent(),/股权/);assert.match(await page.locator('#context [data-pareno-daily-v051="equity"]').getAttribute('title'),/suggested by local context cue/);
 await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p id="conflict">Investors consider equity and fairness.</p>'});await page.locator('#conflict [data-pareno-daily-v051="equity"]').waitFor();assert.ok(!(await page.locator('#conflict [data-pareno-daily-v051="equity"]').getAttribute('title')).includes('suggested by local context cue'));console.log('Context cue suggestion and conflict abstention passed in Chromium');
 // Cross-element regression: no false phrase across block, link, hidden or line-break boundary.
 const inlineHtml='<p id="split"><strong>Progressive</strong> <em>disclosure</em> and <span>perceived</span>&nbsp;<b>latency</b>.</p><p id="splitword">Inter<span>operability</span> matters.</p><p id="barrier1">Optimistic</p><p id="barrier2">UI</p><p id="barrier3">Graceful <a href="#">degradation</a></p><p id="barrier4">Information <span hidden>private</span>scent</p><p id="barrier5">Deadlock<br>freedom</p>';
 await page.evaluate(html=>{document.querySelector('#reading-body').innerHTML=html},inlineHtml);
 await page.locator('#split [data-pareno-daily-v051="progressive disclosure"]').waitFor();
 assert.equal(await page.locator('#split [data-pareno-daily-v051="perceived latency"]').count(),1);
 assert.equal(await page.locator('#split [data-pareno-daily-v051="disclosure"],#split [data-pareno-daily-v051="latency"]').count(),0);
 assert.equal(await page.locator('#splitword [data-pareno-daily-v051="interoperability"]').count(),1);
 for(const term of ['optimistic ui','graceful degradation','information scent','deadlock freedom'])assert.equal(await page.locator('[data-pareno-daily-v051="'+term+'"]').count(),0);
 assert.equal(await page.locator('#barrier3 a '+mark+',#barrier4 [hidden] '+mark).count(),0);
 const rect=await page.locator('#split strong').boundingBox();assert.ok(rect);await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
 await page.getByRole('dialog',{name:'PARENO vocabulary actions'}).waitFor();await page.getByRole('dialog').getByText('progressive disclosure',{exact:true}).waitFor();await page.keyboard.press('Escape');await page.locator('[data-pareno-hover-v051]').waitFor({state:'detached'});
 await page.evaluate(()=>setPilotSettings({'parenoDailyFeedbackV1:editorial-0.5.2-domain-draft-1:progressive disclosure':'known'}));
 await page.waitForFunction(()=>!document.querySelector('[data-pareno-daily-v051="progressive disclosure"]'));
 assert.equal(await page.locator('#split [data-pareno-daily-v051="disclosure"]').count(),0);
 await page.evaluate(()=>setPilotSettings({'parenoDailyFeedbackV1:editorial-0.5.2-domain-draft-1:progressive disclosure':null}));
 await page.locator('#split [data-pareno-daily-v051="progressive disclosure"]').waitFor();
 await page.evaluate(()=>globalThis.__parenoDailyControl('paused'));assert.equal(await page.locator(mark).count(),0);
 assert.equal(await page.locator('#split strong').textContent(),'Progressive');assert.equal(await page.locator('#split em').textContent(),'disclosure');assert.equal(await page.locator('#split').textContent(),'Progressive disclosure and perceived\u00a0latency.');assert.equal(await page.locator('#splitword').textContent(),'Interoperability matters.');
 await page.evaluate(()=>globalThis.__parenoDailyControl('auto'));await page.locator('#split [data-pareno-daily-v051="progressive disclosure"]').waitFor();
 console.log('Cross-inline terms, NBSP, split word, phrase hover, known suppression, safe boundaries and original formatting restoration passed');

 // New editorial batch smoke coverage across all six categories, not an independent quality sample.
 await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p id="new-terms">Direct manipulation and focus order help users. Cross ventilation and snapshot isolation have different meanings. Contribution margin and construct validity require careful analysis.</p>'});
 await page.waitForFunction(()=>document.querySelectorAll('#new-terms [data-pareno-daily-v051]').length>=6);
 for(const term of ['direct manipulation','focus order','cross ventilation','snapshot isolation','contribution margin','construct validity'])assert.equal(await page.locator('#new-terms [data-pareno-daily-v051="'+term+'"]').count(),1);
 console.log('Six-domain editorial terminology smoke fixture passed');
 // Test using the independently generated, pinned headword evidence when available.
 if(process.env.PARENO_CEFR_PACK){
 const pack=JSON.parse(await readFile(process.env.PARENO_CEFR_PACK,'utf8'));
 const selected=await page.evaluate(({entries,digest})=>{const p={schema:1,digest,entries};const map=globalThis.__parenoGradePolicy.index(p);const rows=globalThis.__parenoDailyGlossary.entries.filter(r=>!r.domain&&/^[a-z]+$/.test(r.term));const lower=rows.find(r=>map.get(r.term)==='A1'||map.get(r.term)==='A2'),upper=rows.find(r=>map.get(r.term)==='B2');if(!lower||!upper)throw Error('Missing independent grade probes');setPilotSettings({parenoDailyGradesV1:p,readingPrefs:{level:'A1',density:30,unknownGrades:false}});const root=document.querySelector('#reading-body');root.textContent=lower.term+' '+upper.term;return {lower:lower.term,upper:upper.term,lowerGrade:map.get(lower.term)}},{entries:pack.entries,digest:'500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9'});
 await page.locator('[data-pareno-daily-v051="'+selected.upper+'"]').waitFor();
 await page.evaluate(()=>setPilotSettings({readingPrefs:{level:'B2',density:30,unknownGrades:false}}));await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-matches');assert.equal(await page.locator(mark).count(),0);assert.ok((await page.evaluate(()=>globalThis.__parenoDailyStatus)).levelFiltered>=2);
 await page.evaluate(()=>setPilotSettings({parenoDailyGradesV1:null}));await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='ungraded-disabled'&&globalThis.__parenoDailyStatus.gradeHeadwords===0);await page.evaluate(entries=>setPilotSettings({parenoDailyGradesV1:{schema:1,entries,digest:'500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9'}}),pack.entries);await page.waitForFunction(()=>globalThis.__parenoDailyStatus.gradeHeadwords===6864);console.log('CEFR resource live removal and reinstall without preference change passed');await page.evaluate(()=>setPilotSettings({parenoDailyGradesV1:null,readingPrefs:{level:'unset',density:30,unknownGrades:true}}));console.log('Actual CEFR-J A1/B2 annotation threshold regression passed');
 }
 // Actual pinned morphology resource: choose a new alias from the imported evidence, not a hand-authored term.
 if(process.env.PARENO_MORPH_SOURCE){
 const {convertMorphology,lexicalTerms}=await import('../browser-extension/daily-morphology-import.mjs');
 const pack=await convertMorphology(new Uint8Array(await readFile(process.env.PARENO_MORPH_SOURCE)),lexicalTerms(glossary,null));
 const probe=await page.evaluate(entries=>{const dict=new Map(globalThis.__parenoDailyGlossary.entries.map(r=>[r.term,r]));return entries.find(([form,lemma])=>dict.has(lemma)&&!globalThis.__parenoMorphology.resolve(form,dict))},pack.entries);
 assert.ok(probe,'Missing independent imported alias probe');const [form,lemma]=probe;
 await page.evaluate(form=>{document.querySelector('#reading-body').innerHTML='<p id="morph-source"></p>';document.querySelector('#morph-source').textContent=form},form);
 await page.evaluate(pack=>setPilotSettings({parenoDailyMorphologyV1:pack,readingPrefs:{level:'unset',density:30,unknownGrades:true}}),pack);
 const hit=page.locator('#morph-source [data-pareno-daily-v051="'+lemma+'"]');await hit.waitFor();assert.match(await hit.getAttribute('title'),/UniMorph candidate/);
 await page.evaluate(()=>setPilotSettings({parenoDailyMorphologyV1:null}));await page.waitForFunction(()=>globalThis.__parenoDailyStatus.morphologyAliases===0);assert.equal(await hit.count(),0);assert.equal(await page.locator('#morph-source').textContent(),form);
 console.log('Pinned UniMorph candidate live annotation and resource removal passed: '+pack.entries.length+' bundled-glossary aliases');
 }
 // Use an actual independent advanced headword with an existing editorial gloss, not a synthetic grade.
 if(process.env.PARENO_ADVANCED_SOURCE&&process.env.PARENO_CEFR_PACK){
 const {convertAdvancedGrades}=await import('../browser-extension/daily-advanced-grade-pack.mjs');const advanced=await convertAdvancedGrades(new Uint8Array(await readFile(process.env.PARENO_ADVANCED_SOURCE)));
 const {installGradePack,GRADE_KEY}=await import('../browser-extension/daily-grade-pack.mjs');const store={};await installGradePack({set:async x=>Object.assign(store,x)},new Uint8Array(await readFile(process.env.PARENO_CEFR_PACK)),true);const basic=store[GRADE_KEY];
 const probe=await page.evaluate(({advanced,basic})=>{const g=globalThis.__parenoGradePolicy,b=g.index(basic),a=g.advancedIndex(advanced);return globalThis.__parenoDailyGlossary.entries.find(r=>!r.domain&&/^[a-z][a-z'-]{1,39}$/.test(r.term)&&a.get(r.term)==='C1'&&!b.has(r.term))?.term},{advanced,basic});assert.ok(probe,'No unconflicted advanced editorial C1 probe');
 await page.evaluate(({probe,basic,advanced})=>{document.querySelector('#reading-body').innerHTML='<p id="advanced-probe"></p>';document.querySelector('#advanced-probe').textContent=probe;setPilotSettings({parenoDailyGradesV1:basic,parenoDailyAdvancedGradesV1:advanced,readingPrefs:{level:'B2',unknownGrades:false,density:30}})},{probe,basic,advanced});
 const mark=page.locator('#advanced-probe [data-pareno-daily-v051="'+probe+'"]');await mark.waitFor();await mark.click();await page.getByText('Octanove 1.0 headword: C1',{exact:true}).waitFor();await page.keyboard.press('Escape');
 await page.evaluate(()=>setPilotSettings({readingPrefs:{level:'C1',unknownGrades:false,density:30}}));await mark.waitFor({state:'detached'});await page.evaluate(()=>setPilotSettings({readingPrefs:{level:'B2',unknownGrades:false,density:30}}));await mark.waitFor();
 await page.evaluate(()=>setPilotSettings({parenoDailyAdvancedGradesV1:null}));await mark.waitFor({state:'detached'});assert.equal(await page.locator('#advanced-probe').textContent(),probe);await page.evaluate(()=>setPilotSettings({parenoDailyGradesV1:null,readingPrefs:{level:'unset',unknownGrades:true,density:30}}));
 console.log('Pinned advanced grade B2/C1 threshold, source label and removal passed');
 }
 // Reading-experience fixture: explicit open, focus restoration, viewport clamping,
 // site-owned matching attributes and dynamic in-place context changes.
 await page.setViewportSize({width:360,height:480});
 await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p id="live-context">Investors hold equity shares.</p><p id="site-owned"><span data-pareno-daily-v051="site-owned">Site-owned marker</span></p><p id="keyboard-probe">A provocative thought.</p>'});
 const eq=page.locator('#live-context [data-pareno-daily-v051="equity"]'),keyMark=page.locator('#keyboard-probe [data-pareno-daily-v051="provocative"]');
 await eq.waitFor();assert.match(await eq.textContent(),/股权/);await keyMark.waitFor();
 // Change existing text node without replacing the paragraph or its annotation.
 await page.evaluate(()=>{const p=document.querySelector('#live-context');p.firstChild.data='Social ';const last=p.lastChild;last.data=' and fairness.'});
 await page.waitForFunction(()=>!document.querySelector('#live-context [data-pareno-daily-v051="equity"]'));
 await page.evaluate(()=>{const p=document.querySelector('#live-context');p.textContent='Social equity and fairness matter.'});
 await eq.waitFor();assert.match(await eq.getAttribute('title'),/suggested by local context cue/);
 assert.ok(!(await eq.textContent()).includes('股权'));
 for(const mode of ['light','dark']){
  await page.emulateMedia({colorScheme:mode});await keyMark.focus();await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await dialog.waitFor();
  const info=await dialog.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:innerWidth,height:innerHeight,bg:s.backgroundColor,focus:!!e.getRootNode().activeElement}});
  assert.ok(info.left>=0&&info.top>=0&&info.right<=info.width+1&&info.bottom<=info.height+1,JSON.stringify(info));assert.equal(info.bg,mode==='light'?'rgb(250, 249, 245)':'rgb(23, 22, 18)');assert.equal(info.focus,true);
  await page.mouse.move(1,1);await page.waitForTimeout(450);assert.ok(await dialog.isVisible(),'Explicitly opened popover should stay open');
  await mkdir('artifacts/browser-v051',{recursive:true});await page.screenshot({path:'artifacts/browser-v051/reading-popover-'+mode+'.png'});
  await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal(await keyMark.evaluate(e=>document.activeElement===e),true);
 }
 await page.evaluate(()=>globalThis.__parenoDailyControl('paused'));assert.equal(await page.locator('#site-owned span').textContent(),'Site-owned marker');assert.equal(await page.locator('#keyboard-probe').textContent(),'A provocative thought.');assert.equal(await page.locator('#keyboard-probe '+mark).count(),0);
 await page.evaluate(()=>globalThis.__parenoDailyControl('auto'));await keyMark.waitFor();
 // Remove fixture-owned marker before legacy total-count checks.
 await page.evaluate(()=>document.querySelector('#site-owned').remove());
 await page.setViewportSize({width:1280,height:720});
 console.log('Reading popover light/dark, pinned keyboard interaction, focus restoration, viewport bounds, in-place content update and owned-only removal passed');
 // Synthetic structural variants, not captured or verified live third-party pages.
 await page.evaluate(()=>{document.querySelector('main').innerHTML='<article><p>Rubric and inference.</p></article><div data-testid="twitterArticleRichTextView" hidden><p>Provocative prototype.</p></div>';setPilotSettings({readingPrefs:{level:'unset',density:30,unknownGrades:true},parenoDailyGradesV1:null,parenoDailyAdvancedGradesV1:null})});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.rootKind==='article'&&globalThis.__parenoDailyStatus.state==='annotated');
 await page.evaluate(()=>{document.querySelector('[data-testid="twitterArticleRichTextView"]').hidden=false});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.rootKind==='x-rich-text'&&globalThis.__parenoDailyStatus.annotations===2);
 assert.equal(await page.locator('article '+mark).count(),0);
 const rich=page.locator('[data-testid="twitterArticleRichTextView"]');
 await page.evaluate(()=>{const e=document.querySelector('[data-testid="twitterArticleRichTextView"]');e.style.display='none'});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.rootKind==='article');
 assert.equal(await rich.locator(mark).count(),0);
 await page.evaluate(()=>{const e=document.querySelector('[data-testid="twitterArticleRichTextView"]');e.style.display='block'});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.rootKind==='x-rich-text'&&globalThis.__parenoDailyStatus.annotations===2);
 // Different zero-annotation reasons. Use existing exact term references, no synthetic grade claims.
 await page.evaluate(()=>{const r=document.querySelector('[data-testid="twitterArticleRichTextView"]');r.textContent='The sun is up.'});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-matches'&&globalThis.__parenoDailyStatus.matchedTerms===0);
 await page.evaluate(()=>{const r=document.querySelector('[data-testid="twitterArticleRichTextView"]');r.textContent='Provocative provocative prototype.';const entries=globalThis.__parenoDailyGlossary.entries;const patch={};for(const term of ['provocative','prototype']){const e=entries.find(r=>r.term===term);patch['parenoDailyFeedbackV1:editorial-'+(e.sourceVersion||globalThis.__parenoDailyGlossary.version)+':'+term]='known'}setPilotSettings(patch)});
 await page.waitForFunction(()=>{const s=globalThis.__parenoDailyStatus;return s.state==='no-matches'&&s.matchedTerms===2&&s.knownFiltered===2&&s.eligibleTerms===0});
 await page.evaluate(()=>{const entries=globalThis.__parenoDailyGlossary.entries,patch={readingPrefs:{level:'A1',density:30,unknownGrades:false}};for(const term of ['provocative','prototype']){const e=entries.find(r=>r.term===term);patch['parenoDailyFeedbackV1:editorial-'+(e.sourceVersion||globalThis.__parenoDailyGlossary.version)+':'+term]=null}setPilotSettings(patch)});
 await page.waitForFunction(()=>{const s=globalThis.__parenoDailyStatus;return s.state==='ungraded-disabled'&&s.matchedTerms===2&&s.ungradedFiltered===2});
 await page.evaluate(()=>{document.querySelector('main').innerHTML='<article id="reading-body"><p id="next">The preliminary hypothesis needs validation.</p></article>';setPilotSettings({readingPrefs:{level:'unset',density:30,unknownGrades:true}})});
 await page.locator('#next '+mark).first().waitFor();
 console.log('Synthetic X rich-text visibility transitions, bounded article root switch, distinct no-match/known/ungraded diagnostic counts passed');
 await mkdir('artifacts/browser-v051',{recursive:true});await page.screenshot({path:'artifacts/browser-v051/daily-reading-fixture.png'});
 await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p id="zero">The sun is up. We go to the park.</p>'});await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='no-matches');assert.equal(await page.locator(mark).count(),0);await page.evaluate(()=>{document.querySelector('#reading-body').innerHTML='<p id="next">The preliminary hypothesis needs validation.</p>'});await page.locator('#next '+mark).first().waitFor();await page.evaluate(()=>setPilotSettings({readingPrefs:{density:30,unknownGrades:false}}));await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='ungraded-disabled');assert.equal(await page.locator('#next').textContent(),'The preliminary hypothesis needs validation.');
 await page.evaluate(()=>setPilotSettings({readingPrefs:{density:10,unknownGrades:true}}));await page.locator('#next '+mark).first().waitFor();await page.evaluate(()=>setPilotSettings({parenoDailySites:[]}));await page.waitForFunction(()=>!document.querySelector('[data-pareno-daily-v051]'));assert.equal(await page.locator('#next').textContent(),'The preliminary hypothesis needs validation.');
 console.log('Daily reading Chromium fixture passed: explicit enable, inline glosses, excluded regions, dynamic content, decoy article rejection, no-match diagnostics, navigation-like replacement, ungraded filtering, disable and text restoration');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
