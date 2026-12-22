// Controlled page-language and local-translation adapter regression.
// Native Chrome detection is checked separately in installed-extension QA.
// The mock Translator proves routing, input bounds and fallback, not model quality.
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {inlineGloss,contextGlossCandidates} from '../browser-extension/multilingual-zh-v011.mjs';
assert.deepEqual(contextGlossCandidates([{glosses:['银行','长椅','金融机构']}]),['银行','长椅','金融机构']);
assert.equal(inlineGloss([{glosses:['银行','长椅','金融机构']}]),null);
assert.equal(contextGlossCandidates([{glosses:['银行','长椅','单词一','单词二','单词三','单词四','单词五']}]),null);
assert.equal(contextGlossCandidates([{glosses:['银行','not Chinese']}]),null);
assert.equal(contextGlossCandidates([{glosses:['银行','银行']}]),null);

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
 // Native macOS Chrome needs typeahead to change a closed <select>; arrows do
 // not change the value there. Wait out the per-element typeahead timeout so
 // repeated selections on the same control remain deterministic.
 const choose=async(locator,key)=>{
  await p.waitForTimeout(1100);await locator.focus();
  if(process.platform==='darwin'){await p.keyboard.press(key);return}
  const index=await locator.locator('option').evaluateAll((options,key)=>options.findIndex(o=>(o.textContent||'').trim().toLowerCase().startsWith(key)),key.toLowerCase());
  assert.ok(index>=0,'Missing select option for '+key);
  await p.keyboard.press('Home');for(let i=0;i<index;i++)await p.keyboard.press('ArrowDown');
 };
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
  for(let i=1;i<=options.indexOf(level);i++){await p.waitForTimeout(1100);await p.keyboard.type(options[i]);await p.waitForFunction(({code,value})=>__pageSettings['parenoReadingLevelV011:'+code]?.level===value&&__parenoDailyStatus.gradePreference===value,{code,value:options[i]});}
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
 // Synthetic worker fixture isolates browser routing from changing upstream corpora.
 // The actual pinned dictionary worker is covered by the independent corpus audit.
 const mixedSource=await p.evaluate(()=>{
  const terms={ja:'図書館',ko:'학생',ru:'архитектура'},gloss={ja:'图书馆',ko:'学生',ru:'建筑学'};
  globalThis.__mixedCalls=[];globalThis.__mixedMissing=null;
  Object.defineProperty(chrome,'runtime',{configurable:true,value:{sendMessage:async msg=>{
    if(msg.action!=='inline-batch')return {ok:true,installed:false};
    const {locale,terms:requested}=msg;globalThis.__mixedCalls.push({locale,requested});
    if(globalThis.__mixedMissing===locale)return {ok:true,installed:false};
    return {ok:true,installed:true,headwords:1,digest:'a'.repeat(64),nativeBandsInstalled:false,rows:requested.includes(terms[locale])?[{term:terms[locale],gloss:gloss[locale]}]:[]}
  }}});
  const article=document.querySelector('article');article.replaceChildren();
  const bodies={ja:'日本語の文章を読んで、世界の文化や都市の建築について詳しく調べています。',ko:'한국어로 글을 읽고 있으며 도시의 문화와 건축에 관한 연구 자료를 자세하게 확인하고 있습니다.',ru:'Это русский текст. Исследователи изучают историю архитектуры и городскую культуру.'};
  for(const locale of Object.keys(terms)){const section=document.createElement('p');section.id='mixed-'+locale;section.lang=locale;const probe=document.createElement('span');probe.textContent=terms[locale];section.append(probe,document.createTextNode(' '+bodies[locale]));article.append(section)}
  const untagged=document.createElement('p');untagged.id='mixed-untagged';untagged.textContent=terms.ja+' '+terms.ko;article.append(untagged);
  const nested=document.createElement('span');nested.id='mixed-nested';nested.lang='zh';nested.textContent=terms.ja;document.querySelector('#mixed-ja').append(nested);
  return article.textContent
 });
 await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguageStatus==='mixed'&&__parenoDailyStatus.sourceLanguageBasis==='explicit-regions');
 const jaSelect=hud.locator('#mixed-inline-ja'),koSelect=hud.locator('#mixed-inline-ko');
 assert.equal(await jaSelect.inputValue(),'off');assert.equal(await koSelect.inputValue(),'off');assert.equal(await p.locator(mark).count(),0);
 // Attribute-only mutation also works while all inline modes are off.
 await p.evaluate(()=>{document.querySelector('#mixed-ko').lang='zh';document.querySelector('#mixed-ru').lang='zh'});
 await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguage==='ja');
 await p.evaluate(()=>{document.querySelector('#mixed-ko').lang='ko';document.querySelector('#mixed-ru').lang='ru'});
 await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguageStatus==='mixed'&&__parenoDailyStatus.sourceLanguageBasis==='explicit-regions');
 await choose(jaSelect,'c');await p.locator('#mixed-ja [data-pareno-multi-inline="ja"]').waitFor();
 await choose(koSelect,'c');await p.locator('#mixed-ko [data-pareno-multi-inline="ko"]').waitFor();
 await p.locator('#mixed-ja [data-pareno-multi-inline="ja"]').waitFor();
 assert.equal(await p.locator('#mixed-untagged '+mark+',#mixed-nested '+mark+',#mixed-ru '+mark).count(),0);
 assert.ok(await p.locator(mark).count()<=30);
 assert.ok(await p.evaluate(()=>__mixedCalls.every(c=>c.requested.length<=128)));
 await p.evaluate(()=>document.querySelector('#mixed-ja').lang='zh');
 await p.locator('#mixed-ja '+mark).waitFor({state:'detached'});await p.locator('#mixed-ko '+mark).waitFor();
 await p.evaluate(()=>document.querySelector('#mixed-ja').lang='ja');await p.locator('#mixed-ja '+mark).waitFor();
 await p.evaluate(()=>{__mixedMissing='ko'});await hud.getByRole('button',{name:'Rescan',exact:true}).click();
 await p.waitForFunction(()=>__parenoDailyStatus.mixedMissing?.includes('ko')&&__parenoDailyStatus.annotations===1);assert.equal(await p.locator('#mixed-ko '+mark).count(),0);await p.locator('#mixed-ja '+mark).waitFor();
 await choose(koSelect,'o');await p.waitForFunction(()=>__pageSettings['parenoMultiInlineV012:ko']==='off');
 await choose(jaSelect,'o');await p.waitForFunction(()=>__pageSettings['parenoMultiInlineV012:ja']==='off'&&__parenoDailyStatus.state==='page-language-mixed');
 assert.equal(await p.locator(mark).count(),0);assert.equal(await p.locator('article').textContent(),mixedSource);
 console.log('V0.13 synthetic worker: tagged mixed detection, trusted controls, language mutation, locale isolation, missing resource, density and source restoration passed.');
 // V0.14: use a deterministic detector/worker fixture to verify policy, not
 // linguistic accuracy. Native detector coverage is in the MV3 fixture.
 const regionalSource=await p.evaluate(()=>{
  globalThis.__previousDetector=chrome.i18n.detectLanguage;globalThis.__mixedMissing=null;globalThis.__regionCalls=[];
  chrome.i18n.detectLanguage=(text,cb)=>{
   __regionCalls.push(text);
   const code=text.includes('PORTUGUÊS')?'es':text.includes('Українська')?'ru':text.includes('日本語')||text.includes('学校')?'ja':text.includes('한국어')?'ko':text.includes('архитектура')?'ru':text.includes('arquitectura')?'es':'en';
   const reliable=!text.includes('不確実');
   cb({isReliable:reliable,languages:[{language:code,percentage:99}]})
  };
  const glossary={ja:{'図書館':'图书馆','建築':'建筑','学校':'学校'},ko:{'학생':'学生','학교':'学校'},ru:{'архитектура':'建筑学','библиотека':'图书馆'},es:{'arquitectura':'建筑学','biblioteca':'图书馆'}};
  chrome.runtime.sendMessage=async msg=>{if(msg.action!=='inline-batch')return {ok:true,installed:false};const candidates=glossary[msg.locale]||{};return {ok:true,installed:true,headwords:3,digest:'b'.repeat(64),nativeBandsInstalled:false,rows:msg.terms.filter(t=>candidates[t]).map(term=>({term,gloss:candidates[term]}))}};
  const article=document.querySelector('article');article.replaceChildren();
  const add=(id,text)=>{const el=document.createElement('p');el.id=id;el.textContent=text;article.append(el);return el};
  const ja='図書館で日本語の新聞を読んで、世界の文化や都市計画の歴史について詳しく調査を続けています。';
  const ko='학생 한국어로 쓰인 신문과 책을 읽으면서 도시의 역사와 문화에 관한 여러 연구 자료를 자세히 확인하고 있습니다.';
  add('region-two',ja+' '+ko);
  add('region-ru','архитектура обсуждается в этой статье, и исследователи говорят о том, как они изучают историю города, чтобы понять жизнь его жителей.');
  add('region-es','arquitectura es una disciplina que estudia los espacios de la ciudad y la manera en que las personas viven en sus comunidades.');
  const inline=add('region-inline','');const strong=document.createElement('strong');strong.textContent='建築';inline.append(strong,document.createTextNode(' 日本語の新聞を読んで地域の歴史や人々の生活について詳しく考えながら研究を続けています。'));
  add('region-short','学校 학교 biblioteca');
  add('region-uncertain','学校 日本語の文章を読みながら不確実な結果についてさらに調査を続けているところです。');
  add('region-uk','библиотека Українська мова та історія міста цікавлять багатьох дослідників, які працюють над розвитком суспільства.');
  add('region-pt','biblioteca PORTUGUÊS pesquisadores estudam conhecimentos históricos, investigam tradições culturais, escrevem trabalhos científicos.');
  const tagged=add('region-tagged','学校 日本語の文化と歴史について長い文章を読んで詳しく研究を続けているところです。');tagged.lang='zh';
  const link=add('region-link','学校 日本語の歴史と文化について長い文章を読んで詳細な研究を続けているところです。');link.append(document.createElement('a'));
  return article.textContent
 });
 const regionalSelect=hud.locator('#regional-detection');assert.equal(await regionalSelect.inputValue(),'tagged');
 assert.equal(await p.locator(mark).count(),0);
 await choose(regionalSelect,'a');
 await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguageBasis==='regional-evidence'&&__parenoDailyStatus.regionalClassified===5);
 assert.deepEqual(await p.evaluate(()=>__parenoDailyStatus.regionalLocales),['es','ja','ko','ru']);
 for(const code of ['ja','ko','ru','es']){
  const control=hud.locator('#mixed-inline-'+code);await choose(control,'c');await p.waitForFunction(code=>__pageSettings['parenoMultiInlineV012:'+code]==='preview',code)
 }
 await p.locator('#region-two [data-pareno-multi-inline="ja"]').waitFor();await p.locator('#region-two [data-pareno-multi-inline="ko"]').waitFor();
 await p.locator('#region-ru [data-pareno-multi-inline="ru"]').waitFor();await p.locator('#region-es [data-pareno-multi-inline="es"]').waitFor();await p.locator('#region-inline strong [data-pareno-multi-inline="ja"]').waitFor();
 assert.equal(await p.locator('#region-short '+mark+',#region-uncertain '+mark+',#region-uk '+mark+',#region-pt '+mark+',#region-tagged '+mark+',#region-link '+mark).count(),0);
 assert.equal(await p.evaluate(()=>__parenoDailyStatus.multiInline),'mixed-regional');assert.ok(await p.locator(mark).count()<=30);
 // A newly added lang override invalidates both inferred sentence assignments.
 await p.evaluate(()=>document.querySelector('#region-two').lang='zh');await p.locator('#region-two '+mark).first().waitFor({state:'detached'});
 await p.evaluate(()=>document.querySelector('#region-two').removeAttribute('lang'));await p.locator('#region-two [data-pareno-multi-inline="ja"]').waitFor();await p.locator('#region-two [data-pareno-multi-inline="ko"]').waitFor();
 // Disable all languages without changing text; then use a homogeneous page
 // with an unclassified short line to verify strict mode also abstains there.
 for(const code of ['ko','ru','es','ja']){const control=hud.locator('#mixed-inline-'+code);await choose(control,'o');await p.waitForFunction(code=>__pageSettings['parenoMultiInlineV012:'+code]==='off',code)}
 await p.waitForFunction(()=>__parenoDailyStatus.state==='page-language-mixed');assert.equal(await p.locator(mark).count(),0);assert.equal(await p.locator('article').textContent(),regionalSource);
 await p.evaluate(()=>{const article=document.querySelector('article');article.innerHTML='<p id="long-ja">図書館で日本語の新聞を読んで、世界の文化や都市計画の歴史について詳しく調査を続けています。</p><p id="short-ja">学校</p>'});
 await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguage==='ja');
 const single=hud.locator('#multi-inline');await choose(single,'c');await p.locator('#long-ja '+mark).waitFor();assert.equal(await p.locator('#short-ja '+mark).count(),0);
 await choose(single,'o');await p.waitForFunction(()=>__pageSettings['parenoMultiInlineV012:ja']==='off');await p.locator(mark).first().waitFor({state:'detached'});
 await choose(regionalSelect,'t');await p.waitForFunction(()=>__pageSettings.parenoRegionalDetectionV014===false);
 await p.evaluate(()=>{chrome.i18n.detectLanguage=__previousDetector});
 console.log('V0.14 synthetic region policy: mixed paragraphs and same-node sentences, all four locale routes, inline markup offsets, low-confidence/script/cue/tag/link abstention, mutation, homogeneous strict behavior and exact restoration passed.');
 // V0.15 context routing: mock candidate worker, real trusted HUD controls,
 // exact candidate agreement, alternatives, ambiguous cases and restoration.
 const ctxFixtures=[
  {code:'es',term:'banco',gloss:'银行',candidates:['银行','长椅'],text:'En español, el banco ofrece dinero y una cuenta de crédito para los clientes.'},
  {code:'ja',term:'明るい',gloss:'明亮',candidates:['明亮','开朗'],text:'日本語の記事です。明るい 部屋 照明 窓 を調べています。'},
  {code:'ko',term:'사과',gloss:'苹果',candidates:['苹果','道歉'],text:'한국어 글입니다. 사과 과일 주스 농장 이야기입니다.'},
  {code:'ru',term:'ключ',gloss:'钥匙',candidates:['钥匙','泉水'],text:'Это русский текст. ключ замок дверь открыть и проверить.'}
 ];
 await p.evaluate(fixtures=>{
  globalThis.__contextRequests=[];globalThis.__contextFixture=Object.fromEntries(fixtures.map(x=>[x.code,x]));
  chrome.runtime.sendMessage=async msg=>{
   if(msg.action!=='inline-batch')return {ok:true,installed:false};
   __contextRequests.push(msg);const f=__contextFixture[msg.locale];const rows=[];
   if(f&&msg.terms.includes(f.term)){const preview=f.candidates.length<=2?f.candidates.join('；'):null;const contextual=msg.contextTerms?.includes(f.term);if(preview||contextual)rows.push({term:f.term,gloss:preview,...(contextual?{contextCandidates:f.candidates}:{})})}
   return {ok:true,installed:true,headwords:1,digest:'c'.repeat(64),nativeBandsInstalled:false,rows}
  }
 },ctxFixtures);
 const contextControl=hud.locator('#contextual-assist');assert.equal(await contextControl.inputValue(),'off');
 for(const f of ctxFixtures){
  await p.evaluate(f=>{const article=document.querySelector('article');article.replaceChildren();const para=document.createElement('p');para.id='context-prose';para.textContent=f.text;article.append(para)},f);
  await p.waitForFunction(code=>__parenoDailyStatus.sourceLanguage===code&&__parenoDailyStatus.state==='page-language-unsupported',f.code);
  const control=hud.locator('#multi-inline');await choose(control,'c');
  const marker=p.locator('[data-pareno-multi-inline="'+f.code+'"][data-pareno-daily-v051="'+f.term+'"]');
  if(f.code==='es'){
   await marker.filter({hasText:'银行；长椅'}).waitFor();assert.ok(await p.evaluate(()=>__contextRequests.every(m=>!m.contextTerms)));
   await choose(contextControl,'t');await p.waitForFunction(()=>__pageSettings.parenoContextualAssistV015===true)
  }
  await marker.filter({hasText:'≈'+f.gloss}).waitFor();assert.equal(await p.evaluate(()=>__parenoDailyStatus.contextSelected),1);
  await marker.click();const tip=p.locator('[data-pareno-hover-v051]');await tip.getByText('Tentative contextual meaning: '+f.gloss,{exact:true}).waitFor();await tip.getByText('Dictionary candidates: '+f.candidates.join('；'),{exact:true}).waitFor();await tip.getByRole('button',{name:'Close',exact:true}).click();
  // A conflicting or absent cue pair retains alternatives and does not show ≈.
  await p.evaluate(({code,term})=>{const prefix={es:'En español hablamos de distintos significados. ',ja:'日本語の記事について話します。',ko:'한국어로 된 글을 읽고 있습니다. ',ru:'Это русский текст о значении слов. '}[code];document.querySelector('#context-prose').textContent=prefix+term+' '+({es:'dinero cuenta parque aparecen en este ejemplo',ja:'部屋 照明 性格 を調べています',ko:'과일 주스 잘못 이야기입니다',ru:'замок дверь вода встречаются в этом примере'}[code])+'.'},{code:f.code,term:f.term});
  await marker.filter({hasText:f.candidates.join('；')}).waitFor();assert.equal(await p.evaluate(()=>__parenoDailyStatus.contextSelected),0);
  await choose(control,'o');await marker.waitFor({state:'detached'});
 }
 // Wider exact candidate set: annotate only with a unique strong match.
 await p.evaluate(()=>{__contextFixture.es={code:'es',term:'planta',candidates:['植物','楼层','工厂']};document.querySelector('#context-prose').textContent='En español, la planta tiene hojas y raíces. El edificio tiene oficina y ascensor.'});
 await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguage==='es');const contextSingle=hud.locator('#multi-inline');await choose(contextSingle,'c');
 const plant=p.locator('[data-pareno-multi-inline="es"][data-pareno-daily-v051="planta"]');await plant.filter({hasText:'≈植物'}).waitFor();
 await p.evaluate(()=>document.querySelector('#context-prose').textContent='En español, la planta tiene hojas, raíces y un ascensor.');await plant.waitFor({state:'detached'});await p.waitForFunction(()=>__parenoDailyStatus.contextAbstained===1);
 const requestCount=await p.evaluate(()=>__contextRequests.length);await p.evaluate(()=>{__contextFixture.es.candidates=['绿色生物','楼层','工厂'];document.querySelector('#context-prose').textContent='En español, la planta tiene hojas y raíces.'});
 await p.waitForFunction(n=>__contextRequests.length>n&&__parenoDailyStatus.contextAbstained===1,requestCount);assert.equal(await plant.count(),0);
 const boundaryCount=await p.evaluate(()=>__contextRequests.length);await p.evaluate(()=>{__contextFixture.es.candidates=['植物','楼层','工厂'];const para=document.querySelector('#context-prose'),span=document.createElement('span');span.textContent='planta';para.replaceChildren(document.createTextNode('En español, la '),span,document.createTextNode(' tiene hojas y raíces.'))});
 await p.waitForFunction(n=>__contextRequests.length>n&&__parenoDailyStatus.contextAbstained===1,boundaryCount);assert.equal(await plant.count(),0);

 await choose(contextSingle,'o');await p.waitForFunction(()=>__pageSettings['parenoMultiInlineV012:es']==='off');
 await choose(contextControl,'a');await p.waitForFunction(()=>__pageSettings.parenoContextualAssistV015===false);
 assert.ok(await p.evaluate(()=>__contextRequests.filter(m=>m.contextTerms).every(m=>m.contextTerms.length<=16&&m.contextTerms.every(t=>m.terms.includes(t))&&!('text' in m))));
 assert.equal(await p.locator('article').textContent(),'En español, la planta tiene hojas y raíces.');
 console.log('V0.15 context: all four language cue fixtures, exact candidate grounding, expanded candidate gating, conflicting/missing evidence abstention, alternatives and source restoration passed (mock corpus).');
 await p.evaluate(()=>{const article=document.querySelector('article');article.replaceChildren();const p=document.createElement('p');p.id='text';article.append(p)});
 await p.evaluate(()=>document.querySelector('#text').textContent='这是一段中文文章，讨论建筑设计与城市生活。');
 await p.waitForFunction(()=>__parenoDailyStatus.state==='same-language'&&__parenoDailyStatus.sourceLanguage==='zh-Hans');
 // A human can correct a detector result without changing the study profile.
 const source=hud.getByRole('combobox',{name:'Page source'});await choose(source,'e');await p.waitForFunction(()=>__parenoDailyStatus.sourceLanguage==='en'&&__parenoDailyStatus.sourceLanguageStatus==='manual');await choose(source,'j');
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
