import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdtemp,rm,writeFile,cp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {MULTILINGUAL_PINS,selectionTerms} from '../browser-extension/multilingual-zh-v011.mjs';
const dir=resolve(process.argv[2]),profile=await mkdtemp(join(tmpdir(),'pareno-multi-')),ext=join(profile,'extension');
let ctx,server;
const sources={ja:['読む','学習','図書館','設計'],ko:['읽다','공부','도서관','설계'],ru:['читать','обучение','библиотека','архитектура'],es:['leer','aprendizaje','biblioteca','arquitectura']};
assert.ok(selectionTerms('ja','日本語を読む').length>1);assert.ok(selectionTerms('ko','책을 읽다').length>1);assert.deepEqual(selectionTerms('es','cafe\u0301'),['café']);assert.throws(()=>selectionTerms('en','word'));assert.throws(()=>selectionTerms('ru','а'.repeat(257)));
const probes={},formProbes={};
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
  const form=payload.forms.find(f=>!map.has(f.surface)&&f.lemmas.length===1&&map.has(f.lemmas[0])&&f.surface.length<80);if(form)formProbes[locale]=form;
  await panel.locator('#multi-zh-locale').selectOption(locale);await panel.locator('#multi-zh-file').setInputFiles(path);
  const started=performance.now();await panel.locator('#multi-zh-install').click();await panel.locator('#multi-zh-status').filter({hasText:'headwords installed locally'}).waitFor({timeout:180000});
  console.log(locale+' real local installation: '+MULTILINGUAL_PINS[locale].headwords+' headwords, '+Math.round(performance.now()-started)+' ms');
 }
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
 // Remove one locale and confirm independent availability of the others.
 await panel.locator('#multi-zh-locale').selectOption('es');await panel.locator('#multi-zh-remove').click();await panel.locator('#multi-zh-status').filter({hasText:'not installed'}).waitFor();
 const remaining=await panel.evaluate(async probes=>Object.fromEntries(await Promise.all(Object.entries(probes).map(async ([locale,p])=>[locale,(await chrome.runtime.sendMessage({type:'pareno-multilingual-zh-v011',action:'lookup',locale,text:p.term})).installed]))),probes);
 assert.deepEqual(remaining,{ja:true,ko:true,ru:true,es:false});
 if(gradePath){await panel.locator('#krdict-band-remove').click();await panel.locator('#krdict-band-status').filter({hasText:'not installed'}).waitFor();const r=await panel.evaluate(term=>chrome.runtime.sendMessage({type:'pareno-multilingual-zh-v011',action:'lookup',locale:'ko',text:term}),probes.ko.term);assert.equal(r.installed,true);assert.equal(r.gradeEvidence,'none');assert.ok(!r.rows[0].nativeBandEvidence);console.log('Korean source-native grade import, conflict abstention, lookup and independent removal passed; no TOPIK inference.')}
 console.log('All four real pinned packs, isolated offline lookups, explicit source morphology, checksum preservation, native HUD, independent removal passed.');
}finally{await ctx?.close();await new Promise(r=>server?server.close(r):r());await rm(profile,{recursive:true,force:true})}
