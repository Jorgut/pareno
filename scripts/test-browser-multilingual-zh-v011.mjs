import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdtemp,rm,writeFile,cp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {MULTILINGUAL_PINS,selectionTerms,inlineGloss} from '../browser-extension/multilingual-zh-v011.mjs';
const dir=resolve(process.argv[2]),profile=await mkdtemp(join(tmpdir(),'pareno-multi-')),ext=join(profile,'extension');
let ctx,server;
const sources={ja:['読む','学習','図書館','設計'],ko:['읽다','공부','도서관','설계'],ru:['читать','обучение','библиотека','архитектура'],es:['leer','aprendizaje','biblioteca','arquitectura']};
assert.ok(selectionTerms('ja','日本語を読む').length>1);assert.ok(selectionTerms('ko','책을 읽다').length>1);assert.deepEqual(selectionTerms('es','cafe\u0301'),['café']);assert.throws(()=>selectionTerms('en','word'));assert.throws(()=>selectionTerms('ru','а'.repeat(257)));
const probes={},formProbes={},autoProbes={};let nativeProbes=null;
assert.equal(inlineGloss([{glosses:['阅读','阅读']}]),'阅读');assert.equal(inlineGloss([{glosses:['词一','词二','词三']}]),null);assert.equal(inlineGloss([{glosses:['only English']}]),null);
const gradePath=process.argv[3]&&resolve(process.argv[3]);let gradeRows=null,gradeKnown=null,gradeConflict=null;
if(gradePath){const payload=JSON.parse(await readFile(gradePath,'utf8'));gradeRows=new Map();for(const e of payload.entries){if(!gradeRows.has(e.term))gradeRows.set(e.term,new Set());gradeRows.get(e.term).add(e.band)}gradeKnown=[...gradeRows].find(([,b])=>b.size===1)[0];gradeConflict=[...gradeRows].find(([,b])=>b.size>1)[0]}
try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-extension'),ext,{recursive:true});
 const mf=join(ext,'manifest.json'),config=JSON.parse(await readFile(mf,'utf8'));config.host_permissions=['http://127.0.0.1/*'];await writeFile(mf,JSON.stringify(config));
 ctx=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');const items=manager.locator('extensions-item');await items.first().waitFor({state:'attached'});let id;
 for(let i=0;i<40&&!id;i++){id=await items.evaluateAll((xs,name)=>xs.find(e=>e.data?.name===name)?.data?.id,config.name);if(!id)await manager.waitForTimeout(250)}assert.match(id,/^[a-p]{32}$/);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/sidepanel.html');await panel.locator('#multilingual-zh-dictionary summary').click();
 for(const locale of Object.keys(sources)){
  const path=join(dir,locale+'.json'),payload=JSON.parse(await readFile(path,'utf8')),map=new Map(payload.entries.map(e=>[e.term,e.senses])),term=(locale==='ko'&&gradeRows?sources[locale].find(t=>map.has(t)&&gradeRows.get(t)?.size===1):null)||sources[locale].find(t=>map.has(t));assert.ok(term);
  probes[locale]={term,gloss:map.get(term)[0].glosses[0]};
  const script={ja:/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{M}ー々]+$/u,ko:/^[\p{Script=Hangul}\p{M}]+$/u,ru:/^[\p{Script=Cyrillic}\p{M}]+$/u,es:/^[\p{Script=Latin}\p{M}]+$/u}[locale],seg=new Intl.Segmenter(locale,{granularity:'word'});
  const eligible=e=>e.term.length>=2&&e.term.length<=14&&e.term===e.term.normalize('NFC')&&script.test(e.term)&&!(locale==='ru'&&/[іїєґў]/iu.test(e.term))&&[...seg.segment(e.term)].length===1&&inlineGloss(e.senses);
  const a=payload.entries.find(e=>sources[locale].includes(e.term)&&eligible(e))||payload.entries.find(eligible);assert.ok(a,'Missing inline candidate '+locale);autoProbes[locale]={term:a.term,gloss:inlineGloss(a.senses)};
  if(locale==='ko'&&gradeRows){nativeProbes={};for(const band of ['beginner','advanced','conflict','unknown']){const found=payload.entries.find(e=>eligible(e)&&(band==='conflict'?gradeRows.get(e.term)?.size>1:band==='unknown'?!gradeRows.has(e.term):gradeRows.get(e.term)?.size===1&&gradeRows.get(e.term).has(band)));assert.ok(found,'Missing native preview candidate '+band);nativeProbes[band]={term:found.term,gloss:inlineGloss(found.senses)}}}
  const form=payload.forms.find(f=>!map.has(f.surface)&&f.lemmas.length===1&&map.has(f.lemmas[0])&&f.surface.length<80);if(form)formProbes[locale]=form;
  await panel.locator('#multi-zh-locale').selectOption(locale);await panel.locator('#multi-zh-file').setInputFiles(path);
  const started=performance.now();await panel.locator('#multi-zh-install').click();await panel.locator('#multi-zh-status').filter({hasText:'headwords installed locally'}).waitFor({timeout:180000});
  console.log(locale+' real local installation: '+MULTILINGUAL_PINS[locale].headwords+' headwords, '+Math.round(performance.now()-started)+' ms');
 }
 // An offline panel reload must retain all four independently pinned stores.
 await ctx.setOffline(true);await panel.reload();await panel.locator('#multilingual-zh-dictionary summary').click();await panel.locator('#multi-zh-locale').selectOption('es');
 const persisted=await panel.evaluate(async probes=>{const m=await import(chrome.runtime.getURL('multilingual-zh-v011.mjs'));const statuses={},lookups={};for(const [locale,p] of Object.entries(probes)){statuses[locale]=(await m.multilingualStatus(locale))?.headwords??0;const r=await m.lookupMultilingual(locale,p.term);lookups[locale]={installed:r.installed,gloss:r.rows[0]?.glosses?.[0]??null}}return {statuses,lookups}},probes);
 assert.deepEqual(persisted.statuses,Object.fromEntries(Object.keys(probes).map(locale=>[locale,MULTILINGUAL_PINS[locale].headwords])));
 for(const [locale,p] of Object.entries(probes))assert.deepEqual(persisted.lookups[locale],{installed:true,gloss:p.gloss});
 console.log('Offline multilingual panel reload retained all four pinned stores and exact lookups');
 if(gradePath){
  await panel.locator('#krdict-band-dictionary summary').click();await panel.locator('#krdict-band-file').setInputFiles(gradePath);await panel.locator('#krdict-band-install').click();await panel.locator('#krdict-band-status').filter({hasText:'10,022 headwords installed'}).waitFor();
  const bands=await panel.evaluate(async ({known,conflict})=>{const m=await import(chrome.runtime.getURL('krdict-band-v011.mjs'));return [...await m.lookupKrdictBands([known,conflict])].map(([,r])=>r)},{known:gradeKnown,conflict:gradeConflict});
  assert.equal(bands[0].status,'consistent');assert.equal(bands[0].topikLevel,null);assert.equal(bands[1].status,'conflict');assert.equal(bands[1].band,null);assert.equal(bands[1].topikLevel,null);
 }
 // Preserve a valid installation after same-size checksum corruption.
 const broken=await readFile(join(dir,'es.json'));broken[broken.length-1]^=1;const brokenPath=join(profile,'broken.json');await writeFile(brokenPath,broken);
 await panel.locator('#multi-zh-file').setInputFiles(brokenPath);await panel.locator('#multi-zh-install').click();await panel.locator('#multi-zh-status').filter({hasText:'checksum mismatch'}).waitFor();
 await ctx.setOffline(true);
 const reads=await panel.evaluate(async ({probes,forms})=>{
  const send=(locale,text)=>chrome.runtime.sendMessage({type:'pareno-multilingual-zh-v011',action:'lookup',locale,text});const results={};
  for(const [locale,p] of Object.entries(probes)){const t=performance.now();results[locale]={exact:await send(locale,p.term),form:forms[locale]?await send(locale,forms[locale].surface):null,ms:performance.now()-t}}
  return {results,invalid:await send('en','word'),oversize:await send('es','a'.repeat(257))};
 },{probes,forms:formProbes});
 for(const [locale,p] of Object.entries(probes)){const r=reads.results[locale];assert.equal(r.exact.ok,true);assert.equal(r.exact.installed,true);assert.equal(r.exact.rows[0].kind,'exact');assert.ok(r.exact.rows[0].glosses.includes(p.gloss));assert.equal(r.exact.rows[0].grade,null);if(formProbes[locale]){assert.equal(r.form.rows[0].kind,'explicit-form');assert.equal(r.form.rows[0].lemma,formProbes[locale].lemmas[0]);assert.ok(r.form.rows[0].glosses.length)}console.log(locale+' offline worker exact/form lookup '+Math.round(r.ms)+' ms')}
 if(gradePath){const r=reads.results.ko.exact.rows[0];assert.equal(r.nativeBandEvidence.status,'consistent');assert.equal(r.nativeBandEvidence.topikLevel,null);assert.equal(r.grade,null);assert.equal(reads.results.ko.exact.gradeEvidence,'krdict-native-band');assert.ok(!reads.results.es.exact.rows[0].nativeBandEvidence)}
 assert.deepEqual(reads.invalid,{ok:false});assert.deepEqual(reads.oversize,{ok:false});
 // Actual extension side panel lookup, not a simulated module.
 await panel.locator('#target').selectOption('es');await panel.locator('#term').fill(probes.es.term);await panel.locator('#lookup').click();
 await panel.locator('[data-multilingual-chinese]').filter({hasText:probes.es.gloss}).waitFor();
 // Actual content-script HUD and worker, using a website article and selected Spanish word.
 await ctx.setOffline(false);server=createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><html lang="es"><article><p>Este artículo en español examina la historia de la arquitectura y las ciudades. El estudio permite <span id="probe">'+probes.es.term+'</span> muchas ideas importantes de la cultura española.</p></article></html>')});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 await panel.evaluate(async origin=>chrome.storage.local.set({parenoDailySites:[origin],languagePrefs:{target:'es',support:'zh-Hans'}}),origin);
 const page=await ctx.newPage();await page.goto(origin);const tab=await panel.evaluate(async origin=>(await chrome.tabs.query({})).find(t=>t.url?.startsWith(origin))?.id,origin);assert.ok(tab);
 await panel.evaluate(tab=>chrome.scripting.executeScript({target:{tabId:tab},files:['daily-reader-bundle.js']}),tab);await ctx.setOffline(true);
 const hud=page.locator('[data-pareno-hud-v09]');await hud.getByRole('button',{name:'Expand',exact:true}).click();await hud.getByRole('button',{name:'Look up selection',exact:true}).waitFor();
 await page.evaluate(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#probe'));const s=getSelection();s.removeAllRanges();s.addRange(r)});
 await hud.getByRole('button',{name:'Look up selection',exact:true}).click();await hud.locator('#translation-result').filter({hasText:probes.es.gloss}).waitFor();
 assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);
 // Native short CJK word selections use the same HUD and preserve selection on pointerdown.
 const fixtures={ja:'日本語で文章を読んでいます。建築と都市の歴史について図書館で調べています。',ko:'한국어로 책을 읽고 있습니다. 도시와 건축에 관한 연구 자료를 확인합니다.',ru:'Это русский текст. Исследователи изучают историю архитектуры и городскую культуру.'};
 for(const [locale,body] of Object.entries(fixtures)){
  await page.evaluate(({locale,body,term})=>{document.documentElement.lang=locale;const p=document.querySelector('article p');p.replaceChildren(document.createTextNode(body+' '));const span=document.createElement('span');span.id='probe';span.textContent=term;p.append(span)}, {locale,body,term:probes[locale].term});
  await hud.locator('#page-language-status').filter({hasText:locale==='ja'?'Japanese':locale==='ko'?'Korean':'Russian'}).waitFor();
  await page.evaluate(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#probe'));const s=getSelection();s.removeAllRanges();s.addRange(r)});
  await hud.getByRole('button',{name:'Look up selection',exact:true}).click();await hud.locator('#translation-result').filter({hasText:probes[locale].gloss}).waitFor();
  assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);
 }
 // Real automatic candidate previews: default off, opt-in per language, original
 // article text preserved, no gloss in explicitly different-language children.
 const localeLabels={ja:'Japanese',ko:'Korean',ru:'Russian',es:'Spanish'};
 const bodies={...fixtures,es:'Este artículo en español examina la historia de la arquitectura y las ciudades. El estudio permite comprender muchas ideas importantes de la cultura española.'};
 const resetArticle=async (locale,words)=>page.evaluate(({locale,body,words})=>{document.documentElement.lang=locale;const p=document.querySelector('article p');p.replaceChildren(document.createTextNode(body+' '));for(const word of words){const span=document.createElement('span');span.dataset.probe=word;span.textContent=word;p.append(span,document.createTextNode(' '))}const other=document.createElement('span');other.lang=locale==='ja'?'ko':'ja';other.id='other-lang';other.textContent=words[0];p.append(other);return document.querySelector('article').textContent},{locale,body:bodies[locale],words});
 const setMode=async(locale,mode)=>panel.evaluate(({locale,mode})=>chrome.storage.local.set({['parenoMultiInlineV012:'+locale]:mode}),{locale,mode});
 const marks=()=>page.locator('[data-pareno-multi-inline]');
 for(const locale of Object.keys(autoProbes)){
  const probe=autoProbes[locale],before=await resetArticle(locale,[probe.term]);await hud.locator('#page-language-status').filter({hasText:localeLabels[locale]}).waitFor();
  await hud.locator('#multi-inline').waitFor();assert.equal(await hud.locator('#multi-inline').inputValue(),'off');assert.equal(await marks().count(),0);
  await setMode(locale,'preview');
  const hit=page.locator('[data-pareno-multi-inline="'+locale+'"][data-pareno-daily-v051="'+probe.term+'"]').filter({hasText:probe.gloss}).first();await hit.waitFor({timeout:30000});
  assert.equal(await page.locator('#other-lang [data-pareno-multi-inline]').count(),0);assert.ok(await marks().count()<=30);
  if(locale==='es'){
   await hit.click();const tip=page.locator('[data-pareno-hover-v051]');await tip.getByText('Exam grade unavailable',{exact:false}).waitFor();await tip.getByRole('button',{name:'known',exact:true}).click();await page.waitForFunction(term=>{const host=document.querySelector('[data-pareno-hud-v09]');return host?.shadowRoot.querySelector('#details').textContent.includes('Known skipped: 1.')&&![...document.querySelectorAll('[data-pareno-multi-inline="es"]')].some(m=>m.getAttribute('data-pareno-daily-v051')===term)},probe.term);
   const feedback=await panel.evaluate(async term=>Object.entries(await chrome.storage.local.get(null)).filter(([k,v])=>k.startsWith('parenoMultiFeedbackV012:es:')&&k.endsWith(':'+term)&&v==='known'),probe.term);assert.equal(feedback.length,1);
  }
  await setMode(locale,'off');await marks().first().waitFor({state:'detached'});assert.equal(await page.locator('article').textContent(),before);
  console.log(locale+' inline preview, exact candidate, exclusion, density and restored source passed.');
 }
 // V0.18: the real installed worker path must return actual source candidates
 // and the content-script context gate must select only a unique supported
 // gloss. These are deterministic editorial cues on real candidate arrays.
 const contextCases=[
  ['ja','重い',['荷物 重量 運ぶ','病気 症状 問題']],
  ['ja','高い',['山 建物 高さ','価格 値段 費用']],
  ['ko','사과',['과일 주스 농장','잘못 실수 용서']],
  ['ko','시장',['상품 상점 가격','시청 선거 행정']],
  ['ko','연기',['배우 영화 무대','일정 회의 날짜']],
  ['ru','лук',['овощ салат нарезать','стрела стрельба мишень']],
  ['ru','замок',['дверь ключ открыть','крепость башня дворец']],
  ['ru','клетка',['биология организм ядро','птица животное зоопарк']]
 ];
 await panel.evaluate(()=>chrome.storage.local.set({parenoContextualAssistV015:true}));
 for(const [locale,term,cues] of contextCases){
  const setContextText=text=>page.evaluate(({locale,text})=>{document.documentElement.lang=locale;const p=document.getElementById('context-live');p.textContent=text;return document.querySelector('article').textContent},{locale,text});
  await page.evaluate(()=>{const p=document.createElement('p');p.id='context-live';document.querySelector('article').replaceChildren(p)});
  await setContextText(term+' '+cues[0]+'. '+bodies[locale]);
  await hud.locator('#page-language-status').filter({hasText:localeLabels[locale]}).waitFor();
  await setMode(locale,'preview');
  const contextual=page.locator('[data-pareno-multi-inline="'+locale+'"][data-pareno-daily-v051="'+term+'"]').first();
  await contextual.filter({hasText:'≈'}).waitFor({timeout:30000});
  assert.match(await contextual.getAttribute('aria-label'),/tentative contextual meaning:/);
  const conflictText=term+' '+cues[0]+' '+cues[1]+'. '+bodies[locale];await setContextText(conflictText);
  await contextual.waitFor({state:'detached'});
  await setMode(locale,'off');assert.equal(await page.locator('article').textContent(),conflictText);
  console.log(locale+' real installed context candidate selection and conflict abstention passed for '+term);
 }
 await panel.evaluate(()=>chrome.storage.local.set({parenoContextualAssistV015:false}));
 // The pre-roll-forward archive-label digest is a read fallback for existing
 // local decisions. Clearing it must restore normal preview without rewriting
 // any previous record.
 const legacyJaKey='parenoMultiFeedbackV012:ja:7b1d5d35fd9fdcb3c817b5470131c234dd8a7c50dcc2a344a1036dc53ab76709:'+autoProbes.ja.term;
 const legacyBefore=await resetArticle('ja',[autoProbes.ja.term]);await hud.locator('#page-language-status').filter({hasText:'Japanese'}).waitFor();
 await panel.evaluate(key=>chrome.storage.local.set({[key]:'known'}),legacyJaKey);await setMode('ja','preview');
 await page.waitForFunction(term=>{const host=document.querySelector('[data-pareno-hud-v09]');return host?.shadowRoot.querySelector('#details').textContent.includes('Known skipped: 1.')&&![...document.querySelectorAll('[data-pareno-multi-inline="ja"]')].some(m=>m.getAttribute('data-pareno-daily-v051')===term)},autoProbes.ja.term);
 assert.equal(await page.locator('[data-pareno-multi-inline="ja"][data-pareno-daily-v051="'+autoProbes.ja.term+'"]').count(),0);
 await panel.evaluate(key=>chrome.storage.local.remove(key),legacyJaKey);
 await page.locator('[data-pareno-multi-inline="ja"][data-pareno-daily-v051="'+autoProbes.ja.term+'"]').waitFor({timeout:30000});
 await setMode('ja','off');await marks().first().waitFor({state:'detached'});assert.equal(await page.locator('article').textContent(),legacyBefore);
 console.log('Previous Kaikki archive-label feedback remained readable for Japanese inline preview and cleared cleanly');
 if(gradePath){
  const words=Object.values(nativeProbes).map(x=>x.term);await resetArticle('ko',words);await hud.locator('#page-language-status').filter({hasText:'Korean'}).waitFor();await setMode('ko','beginner');
  const marker=term=>page.locator('[data-pareno-multi-inline="ko"][data-pareno-daily-v051="'+term+'"]');
  await marker(nativeProbes.advanced.term).waitFor({timeout:30000});for(const b of ['beginner','unknown','conflict'])assert.equal(await marker(nativeProbes[b].term).count(),0,b);
  assert.match(await hud.locator('#summary').textContent(),/candidate hints/);
  // TOPIK preference is independently retained when native-band reading is enabled.
  await panel.evaluate(()=>chrome.storage.local.set({'parenoReadingLevelV011:ko':{framework:'TOPIK',level:'4'}}));await page.waitForFunction(()=>document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('#hud-level').value==='4');
  await panel.locator('#krdict-band-remove').click();await panel.locator('#krdict-band-status').filter({hasText:'not installed'}).waitFor();await hud.locator('#summary').filter({hasText:'Install KRDict'}).waitFor();assert.equal(await marks().count(),0);
  await panel.locator('#krdict-band-file').setInputFiles(gradePath);await panel.locator('#krdict-band-install').click();await panel.locator('#krdict-band-status').filter({hasText:'10,022 headwords installed'}).waitFor();await marker(nativeProbes.advanced.term).waitFor({timeout:30000});await setMode('ko','off');await marks().first().waitFor({state:'detached'});
  console.log('KRDict threshold, unknown/conflict abstention, TOPIK independence, resource removal and reinstallation passed.');
 }
 // Mixed tagged regions: language declaration remains explicit, no guessing
 // untagged or unsupported prose. Per-locale opt-in and one shared density budget.
 const mixedBefore=await page.evaluate(({bodies,probes})=>{document.documentElement.lang='en';const article=document.querySelector('article');article.replaceChildren();for(const code of ['ja','ko','ru','es']){const p=document.createElement('p');p.id='tag-'+code;p.lang=code;const probe=document.createElement('span');probe.textContent=probes[code].term;p.append(probe,document.createTextNode(' '+bodies[code]));article.append(p)}
  const untagged=document.createElement('p');untagged.id='untagged';untagged.textContent=probes.ja.term+' '+probes.ko.term+' '+probes.ru.term;article.append(untagged);
  const foreign=document.createElement('span');foreign.id='mixed-foreign';foreign.lang='zh';foreign.textContent=probes.ja.term;document.querySelector('#tag-ja').append(foreign);
  return article.textContent
 },{bodies,probes:autoProbes});
 await hud.locator('#page-language-status').filter({hasText:'Mixed languages'}).waitFor();
 for(const code of ['ja','ko','ru','es'])assert.equal(await hud.locator('#mixed-inline-'+code).inputValue(),'off');
 assert.equal(await marks().count(),0);
 await panel.evaluate(()=>chrome.storage.local.set({'parenoMultiInlineV012:ja':'preview','parenoMultiInlineV012:ko':'preview'}));
 const mixedMarker=(code,term)=>page.locator('#tag-'+code+' [data-pareno-multi-inline="'+code+'"][data-pareno-daily-v051="'+term+'"]');
 await mixedMarker('ja',autoProbes.ja.term).waitFor();await mixedMarker('ko',autoProbes.ko.term).waitFor();
 assert.ok(await marks().count()<=30);assert.equal(await page.locator('#untagged [data-pareno-multi-inline],#mixed-foreign [data-pareno-multi-inline],#tag-ru [data-pareno-multi-inline],#tag-es [data-pareno-multi-inline]').count(),0);
 // Language changes invalidate stale hints, even if the article text stays identical.
 await page.evaluate(()=>document.querySelector('#tag-ja').lang='zh');
 await mixedMarker('ja',autoProbes.ja.term).waitFor({state:'detached'});await mixedMarker('ko',autoProbes.ko.term).waitFor();
 assert.equal(await page.locator('#tag-ja [data-pareno-multi-inline]').count(),0);
 await page.evaluate(()=>document.querySelector('#tag-ja').lang='ja');await mixedMarker('ja',autoProbes.ja.term).waitFor();
 await setMode('ko','off');await mixedMarker('ko',autoProbes.ko.term).waitFor({state:'detached'});await mixedMarker('ja',autoProbes.ja.term).waitFor();
 // Enable Spanish independently; known feedback remains only in Spanish.
 await setMode('es','preview');await hud.locator('#details').filter({hasText:'Spanish'}).waitFor({state:'attached'});
 assert.equal(await mixedMarker('es',autoProbes.es.term).count(),0);
 console.log('Mixed tagged sections, independent locale preferences, shared density, untagged/foreign exclusion and tag-change invalidation passed.');
 // Remove one locale and confirm independent availability of the others.
 await panel.locator('#multi-zh-locale').selectOption('es');await panel.locator('#multi-zh-remove').click();await panel.locator('#multi-zh-status').filter({hasText:'not installed'}).waitFor();
 await hud.locator('#details').filter({hasText:'Missing resources: Spanish'}).waitFor({state:'attached'});await mixedMarker('ja',autoProbes.ja.term).waitFor();
 assert.equal(await page.locator('#tag-es [data-pareno-multi-inline]').count(),0);
 await panel.evaluate(()=>chrome.storage.local.set({'parenoMultiInlineV012:ja':'off','parenoMultiInlineV012:es':'off'}));await marks().first().waitFor({state:'detached'});assert.equal(await page.locator('article').textContent(),mixedBefore);
 console.log('Mixed dictionary removal isolation and original text restoration passed.');
 const remaining=await panel.evaluate(async probes=>Object.fromEntries(await Promise.all(Object.entries(probes).map(async ([locale,p])=>[locale,(await chrome.runtime.sendMessage({type:'pareno-multilingual-zh-v011',action:'lookup',locale,text:p.term})).installed]))),probes);
 assert.deepEqual(remaining,{ja:true,ko:true,ru:true,es:false});
 if(gradePath){await panel.locator('#krdict-band-remove').click();await panel.locator('#krdict-band-status').filter({hasText:'not installed'}).waitFor();const r=await panel.evaluate(term=>chrome.runtime.sendMessage({type:'pareno-multilingual-zh-v011',action:'lookup',locale:'ko',text:term}),probes.ko.term);assert.equal(r.installed,true);assert.equal(r.gradeEvidence,'none');assert.ok(!r.rows[0].nativeBandEvidence);console.log('Korean source-native grade import, conflict abstention, lookup and independent removal passed; no TOPIK inference.')}
 console.log('All four real pinned packs, isolated offline lookups, explicit source morphology, checksum preservation, native HUD, independent removal passed.');
}finally{await ctx?.close();await new Promise(r=>server?server.close(r):r());await rm(profile,{recursive:true,force:true})}
