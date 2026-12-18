// Controlled page-language and local-translation adapter regression.
// Native Chrome detection is checked separately in installed-extension QA.
// The mock Translator proves routing, input bounds and fallback, not model quality.
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const bundle=await readFile('browser-extension/daily-reader-bundle.js','utf8');
const browser=await chromium.launch();
try {
 const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'no-preference'});
 await ctx.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><main><nav>Navigation not article</nav><article><p id="text">Empirical methodology and inference are important to research.</p></article></main>'}));
 const p=await ctx.newPage();await p.goto('https://example.org/read');
 await p.evaluate(()=>{
  const settings=globalThis.__pageSettings={parenoDailySites:[location.origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{level:'B1',density:30,unknownGrades:true}};
  globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]])),set:async values=>Object.assign(settings,values)},onChanged:{addListener(){}}}});
  Object.defineProperty(chrome,'i18n',{configurable:true,value:{detectLanguage(text,cb){globalThis.__sample=text;const lang=text.includes('日本語')?'ja':text.includes('한국어')?'ko':text.includes('русский')?'ru':text.includes('español')?'es':text.includes('中文')?'zh-CN':'en';cb(text.includes('MIXED')?{isReliable:true,languages:[{language:'en',percentage:55},{language:'es',percentage:45}]}:{isReliable:true,languages:[{language:lang,percentage:99}]})}}});
  Object.defineProperty(globalThis,'Translator',{configurable:true,value:{availability:async pair=>{globalThis.__translationPair=pair;return 'available'},create:async()=>({translate:async text=>{globalThis.__translatedInput=text;return '本地译文测试'},destroy(){globalThis.__destroyed=true}})}});
 });
 await p.addScriptTag({content:bundle});
 const hud=p.locator('[data-pareno-hud-v09]'),mark='[data-pareno-daily-v051]';
 await p.waitForFunction(()=>__parenoDailyStatus.state==='annotated'&&__parenoDailyStatus.sourceLanguage==='en');
 assert.equal(await hud.getByRole('combobox',{name:'Reading assistance level'}).inputValue(),'B1');
 assert.ok(!(await p.evaluate(()=>__sample)).includes('Navigation not article'));
 await hud.getByRole('button',{name:'Expand',exact:true}).click();
 const rows=[
  ['ja','JLPT','N4','日本語の文章を読みます。図書館で建築の歴史について調べています。'],
  ['ko','TOPIK','3','한국어 책을 읽고 있습니다. 도시와 건축에 관한 연구 자료를 확인합니다.'],
  ['ru','TORFL','A2','Это русский текст. Исследователи изучают историю архитектуры и городскую культуру.'],
  ['es','CEFR / DELE','B2','Este artículo en español examina la historia de la arquitectura y las ciudades.']
 ];
 for(const [code,framework,level,text] of rows){
  await p.evaluate(text=>document.querySelector('#text').textContent=text,text);
  await p.waitForFunction(code=>__parenoDailyStatus.sourceLanguage===code&&__parenoDailyStatus.state==='page-language-unsupported',code);
  assert.equal(await p.locator(mark).count(),0);
  assert.equal(await p.evaluate(()=>__parenoDailyStatus.gradeFramework),framework);
  const select=hud.getByRole('combobox',{name:'Reading assistance level'});
  assert.equal(await select.inputValue(),'unset');
  // Trusted keyboard change, not a synthetic selectOption event.
  const options=await select.locator('option').evaluateAll(els=>els.map(e=>e.value));
  await select.focus();
  for(let i=1;i<=options.indexOf(level);i++){await p.keyboard.press('ArrowDown');await p.waitForFunction(({code,value})=>__pageSettings['parenoReadingLevelV011:'+code]?.level===value&&__parenoDailyStatus.gradePreference===value,{code,value:options[i]});}
  await p.waitForFunction(({code,level})=>__pageSettings['parenoReadingLevelV011:'+code]?.level===level,{code,level});
 }
 assert.equal(await p.evaluate(()=>__pageSettings.readingPrefs.level),'B1');
 // Return to Japanese: independent level is restored; nothing is treated as a CEFR grade.
 await p.evaluate(text=>document.querySelector('#text').textContent=text,rows[0][3]);
 await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguage==='ja'&&__parenoDailyStatus.gradePreference==='N4');
 // User gesture selects text inside the article, then invokes local translation.
 await p.evaluate(()=>{const range=document.createRange();range.selectNodeContents(document.querySelector('#text'));const s=getSelection();s.removeAllRanges();s.addRange(range)});
 await hud.getByRole('button',{name:'Translate selection',exact:true}).click();
 await hud.getByText('本地译文测试',{exact:true}).waitFor();
 assert.deepEqual(await p.evaluate(()=>__translationPair),{sourceLanguage:'ja',targetLanguage:'zh'});
 assert.equal(await p.evaluate(()=>__translatedInput),rows[0][3]);assert.equal(await p.evaluate(()=>__destroyed),true);
 assert.equal(await p.locator(mark).count(),0);
 await p.evaluate(()=>document.querySelector('#text').textContent='MIXED English and español text, with two substantial languages.');
 await p.waitForFunction(()=>__parenoDailyStatus.state==='page-language-mixed');
 assert.equal(await p.locator(mark).count(),0);
 await p.evaluate(()=>document.querySelector('#text').textContent='这是一段中文文章，讨论建筑设计与城市生活。');
 await p.waitForFunction(()=>__parenoDailyStatus.state==='same-language'&&__parenoDailyStatus.sourceLanguage==='zh-Hans');
 // A human can correct a detector result without changing the study profile.
 const source=hud.getByRole('combobox',{name:'Page source'});await source.focus();await p.keyboard.press('ArrowDown');await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguage==='en'&&__parenoDailyStatus.sourceLanguageStatus==='manual');await p.keyboard.press('ArrowDown');
 await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguage==='ja'&&__parenoDailyStatus.sourceLanguageStatus==='manual');
 assert.deepEqual(await p.evaluate(()=>__pageSettings.languagePrefs),{target:'en',support:'zh-Hans'});
 await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).click();
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).waitFor();
 assert.equal(await hud.locator('header').evaluate(e=>e.getBoundingClientRect().width),38);
 await p.waitForFunction(()=>!document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('[data-hud-motion]'));
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).click();await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).waitFor();
 // Reduced motion leaves final ARIA/hit target states unchanged and creates no motion ghosts.
 await p.emulateMedia({reducedMotion:'reduce'});await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).click();
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).waitFor();assert.equal(await hud.locator('[data-hud-motion]').count(),0);
 console.log('Page-language routing, separate JLPT/TOPIK/TORFL/CEFR preferences, mixed/same language, manual override, local translator mock and reduced-motion HUD passed.');
} finally {await browser.close()}
