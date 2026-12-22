import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createServer} from 'node:http';import {mkdtemp,cp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
const tmp=await mkdtemp(join(tmpdir(),'pareno-daily-')),root=join(tmp,'extension');
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><article><p>Nonfiction needs a provocative thought and a rubric.</p><textarea>private anecdote</textarea></article>')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,pattern='http://127.0.0.1/*';
let ctx;try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-extension'),root,{recursive:true});
 const mf=join(root,'manifest.json'),m=JSON.parse(await readFile(mf,'utf8'));
 // Test-only permission fixture, never in distributed build. Bypasses native permission dialog.
 m.host_permissions=[pattern];await writeFile(mf,JSON.stringify(m));
 ctx=await chromium.launchPersistentContext(join(tmp,'profile'),{headless:process.env.PARENO_HEADLESS==='1',...(process.env.PARENO_CHROME_EXECUTABLE?{executablePath:process.env.PARENO_CHROME_EXECUTABLE}:{}),args:['--disable-extensions-except='+root,'--load-extension='+root]});
 const manager=await ctx.newPage();await manager.goto('chrome://extensions');
 const id=await manager.evaluate(async name=>{for(let i=0;i<100;i++){const list=document.querySelector('extensions-manager')?.shadowRoot?.querySelector('extensions-item-list');const item=[...(list?.shadowRoot?.querySelectorAll('extensions-item')||[])].find(x=>x.data?.name===name);if(item?.data?.id)return item.data.id;await new Promise(r=>setTimeout(r,100))}return null},m.name);assert.ok(id);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/popup.html');
 if(process.env.PARENO_ECDICT_CANDIDATE){const manager=await ctx.newPage();await manager.goto('chrome-extension://'+id+'/sidepanel.html');await manager.getByText('Daily English Chinese dictionary (research)',{exact:true}).click();await manager.locator('#daily-pack-file').setInputFiles(process.env.PARENO_ECDICT_CSV||process.env.PARENO_ECDICT_CANDIDATE);await manager.locator('#daily-pack-install').click();await manager.getByText('10,000 bilingual candidate entries installed locally.',{exact:true}).waitFor({timeout:120000});console.log('Bilingual resource installation passed from '+(process.env.PARENO_ECDICT_CSV?'original pinned CSV':'candidate JSON'));await manager.reload();await manager.getByText('Daily English Chinese dictionary (research)',{exact:true}).click();await manager.getByText('10,000 bilingual candidate entries installed locally.',{exact:true}).waitFor();await manager.close()}
 const page=await ctx.newPage();await page.goto(origin);assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);
 await panel.evaluate(async({origin,pattern})=>{await chrome.storage.local.set({parenoDailySites:[origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:30,unknownGrades:true}});await chrome.scripting.registerContentScripts([{id:'fixture-reader',matches:[pattern],js:['daily-reader-bundle.js'],persistAcrossSessions:true,runAt:'document_idle'}])},{origin,pattern});
 await page.reload();await page.locator('[data-pareno-daily-v051]').first().waitFor();assert.equal(await page.locator('[data-pareno-daily-v051][title*="original editorial draft"]').count(),3);assert.equal(await page.locator('textarea').inputValue(),'private anecdote');
 const hud=page.locator('[data-pareno-hud-v09]');await hud.waitFor();
 assert.equal(await hud.locator('strong svg rect').count(),3);
 assert.equal(await hud.locator('header').evaluate(el=>el.getBoundingClientRect().height),38);
 await page.bringToFront();
 await hud.getByRole('button',{name:'Pause',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('[data-pareno-daily-v051]'));
 await hud.getByRole('button',{name:'Resume',exact:true}).click();await page.locator('[data-pareno-daily-v051]').first().waitFor();
 await hud.getByRole('button',{name:'Expand',exact:true}).click();
 // Typeahead is a trusted select change on macOS Chrome too; End only works
 // for this collapsed select in some Linux/Xvfb browser builds.
 await hud.getByRole('combobox',{name:'Theme'}).focus();await page.keyboard.press('i');
 await page.waitForFunction(()=>document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('section').dataset.skin==='ink');
 assert.equal(await panel.evaluate(async()=> (await chrome.storage.local.get('parenoHUDPreferencesV1')).parenoHUDPreferencesV1.skin),'ink');
 await page.reload();await hud.waitFor();assert.equal(await hud.locator('section').getAttribute('data-skin'),'ink');
 await page.locator('[data-pareno-daily-v051]').first().waitFor();
 console.log('Native HUD transparent mark, pause/resume and real storage theme persistence passed');

 // Verify click-to-minimize with actual MV3 storage and a fresh document.
 // Keep annotation state independent of HUD display and dragging.
 await page.bringToFront();
 const annotationCount=await page.locator('[data-pareno-daily-v051]').count();
 assert.equal(annotationCount,3);
 await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).click();
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).waitFor();
 assert.equal(await hud.getByRole('button',{name:'Pause',exact:true}).isVisible(),false);
 assert.equal(await hud.locator('#drawer').isVisible(),false);
 assert.equal(await page.locator('[data-pareno-daily-v051]').count(),annotationCount);
 await panel.waitForFunction(async()=> (await chrome.storage.local.get('parenoHUDPreferencesV1')).parenoHUDPreferencesV1?.minimized===true);
 const mini=await hud.locator('header').boundingBox();assert.ok(mini);assert.equal(mini.width,38);
 const dx=-96,dy=-72;
 await page.mouse.move(mini.x+mini.width/2,mini.y+mini.height/2);
 await page.mouse.down();
 await page.mouse.move(mini.x+mini.width/2+dx,mini.y+mini.height/2+dy,{steps:12});
 await page.mouse.up();
 await panel.waitForFunction(async()=>{const h=(await chrome.storage.local.get('parenoHUDPreferencesV1')).parenoHUDPreferencesV1;return h?.minimized===true&&h.corner==='free'&&Number.isFinite(h.x)&&Number.isFinite(h.y)});
 const moved=await hud.locator('header').boundingBox();
 assert.ok(Math.abs(moved.x-mini.x-dx)<1&&Math.abs(moved.y-mini.y-dy)<1,'dragging collapsed native HUD must not snap');
 const beforeReload=await panel.evaluate(async()=> (await chrome.storage.local.get('parenoHUDPreferencesV1')).parenoHUDPreferencesV1);
 await page.reload();await hud.getByRole('button',{name:'Restore toolbar',exact:true}).waitFor();
 await page.locator('[data-pareno-daily-v051]').first().waitFor();
 assert.equal(await page.locator('[data-pareno-daily-v051]').count(),annotationCount);
 await page.waitForFunction(({x,y})=>{const h=document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('header').getBoundingClientRect();return Math.abs(h.x-x)<1&&Math.abs(h.y-y)<1},{x:moved.x,y:moved.y});
 assert.deepEqual(await panel.evaluate(async()=> (await chrome.storage.local.get('parenoHUDPreferencesV1')).parenoHUDPreferencesV1),beforeReload);
 await mkdir('artifacts/hud-v12',{recursive:true});
 await page.screenshot({path:'artifacts/hud-v12/native-minimized-reload.png'});
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).click();
 await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).waitFor();
 await hud.getByRole('button',{name:'Pause',exact:true}).waitFor();
 await panel.waitForFunction(async()=> (await chrome.storage.local.get('parenoHUDPreferencesV1')).parenoHUDPreferencesV1?.minimized!==true);
 assert.equal(await page.locator('[data-pareno-daily-v051]').count(),annotationCount);
 console.log('Native HUD minimized drag, real Chrome storage, reload position/state and independent reading passed');

 await page.evaluate(()=>{const p=document.createElement('p');p.id='late';p.textContent='Empirical methodology.';document.querySelector('article').append(p)});await page.locator('#late [data-pareno-daily-v051]').first().waitFor();assert.equal(await page.locator('#late [data-pareno-daily-v051][title*="original editorial draft"]').count(),2);
 if(process.env.PARENO_ECDICT_CANDIDATE){const entry=await panel.evaluate(async()=>{const p=(await chrome.storage.local.get('parenoDailyBilingualV1')).parenoDailyBilingualV1;return p.entries.find(e=>e.term==='applicable')||p.entries.find(e=>e.term==='abandon')||p.entries.find(e=>e.term==='abundant')});assert.ok(entry,'Independent candidate probe missing');await page.evaluate(term=>{const p=document.createElement('p');p.id='candidate-probe';p.textContent=term;document.querySelector('article').append(p)},entry.term);await page.locator('#candidate-probe [title*="ECDICT research resource"]').waitFor();console.log('Pinned candidate lookup passed before live removal');const manager=await ctx.newPage();await manager.goto('chrome-extension://'+id+'/sidepanel.html');await manager.getByText('Daily English Chinese dictionary (research)',{exact:true}).click();await manager.locator('#daily-pack-remove').click();await manager.getByText('Bundled editorial glossary only.',{exact:true}).waitFor();await page.waitForFunction(()=>!document.querySelector('#candidate-probe [data-pareno-daily-v051]'));assert.equal(await page.locator('#candidate-probe').textContent(),entry.term);await page.reload();await page.locator('[data-pareno-daily-v051]').first().waitFor();assert.equal(await page.locator('[title*="ECDICT research resource"]').count(),0);await manager.close();console.log('Pinned 10,000-entry bilingual resource installed via UI, used on page, removed and restored')}
 const wordRect=await page.evaluate(()=>{const w=document.createTreeWalker(document.querySelector('article'),NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(n.parentElement.closest('[data-pareno-daily-v051]'))continue;const i=n.data.toLowerCase().indexOf('provocative');if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+'provocative'.length);const b=r.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}}}return null});assert.ok(wordRect);await page.bringToFront();await page.mouse.move(wordRect.x,wordRect.y);await page.locator('[data-pareno-hover-v051]').waitFor();await page.keyboard.press('Escape');await page.locator('[data-pareno-hover-v051]').waitFor({state:'detached'});console.log('Original-word hover and Escape dismissal passed');
 const annotation=page.locator('[data-pareno-daily-v051="provocative"]');await annotation.click();const dialog=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await dialog.getByRole('button',{name:'Speak',exact:true}).waitFor();await dialog.getByRole('button',{name:'认识',exact:true}).click();await annotation.waitFor({state:'detached'});await page.reload();await page.locator('[data-pareno-daily-v051="nonfiction"]').waitFor();assert.equal(await annotation.count(),0);const saved=await panel.evaluate(async()=>Object.entries(await chrome.storage.local.get(null)).filter(([k,v])=>k.startsWith('parenoDailyFeedbackV1:')&&k.endsWith(':provocative')&&v==='known'));assert.equal(saved.length,1);await page.mouse.move(0,0);const knownRect=await page.evaluate(()=>{const w=document.createTreeWalker(document.querySelector('article'),NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(n.parentElement.closest('[data-pareno-daily-v051]'))continue;const i=n.data.toLowerCase().indexOf('provocative');if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+11);const b=r.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}}}return null});assert.ok(knownRect);await page.mouse.move(knownRect.x,knownRect.y);await dialog.getByRole('button',{name:'Reset',exact:true}).waitFor();await dialog.getByRole('button',{name:'Reset',exact:true}).click();await annotation.waitFor();console.log('Daily word feedback, persistence, known suppression and reset passed; local speech control present, audio not verified');
 await panel.evaluate(async()=>{await chrome.storage.local.set({parenoDailySites:[]});await chrome.scripting.unregisterContentScripts({ids:['fixture-reader']})});await page.waitForFunction(()=>!document.querySelector('[data-pareno-daily-v051]'));await page.reload();assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);
 const targetTab=await panel.evaluate(async origin=>{const tabs=await chrome.tabs.query({});return tabs.find(t=>t.url?.startsWith(origin))?.id},origin);assert.ok(targetTab);
 const command=mode=>panel.evaluate(async({targetTab,mode})=>{if(mode!=='paused')await chrome.scripting.executeScript({target:{tabId:targetTab},files:['daily-reader-bundle.js']});const [r]=await chrome.scripting.executeScript({target:{tabId:targetTab},func:async m=>globalThis.__parenoDailyControl(m),args:[mode]});return r.result},{targetTab,mode});
 const result=await command('once');assert.equal(result.state,'annotated');assert.equal(result.pageMode,'once');assert.ok(result.annotations>0);assert.deepEqual(await panel.evaluate(async()=>(await chrome.storage.local.get('parenoDailySites')).parenoDailySites),[]);await page.locator('[data-pareno-daily-v051]').first().waitFor();
 const paused=await command('paused');assert.equal(paused.state,'page-paused');assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);await command('once');await page.locator('[data-pareno-daily-v051]').first().waitFor();await page.reload();assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);console.log('Manual page annotation uses daily reader; pause and reload restore original without persistent site opt-in');
 // Measure actual injection and first annotation on fresh documents, not popup or browser process cold start.
 const samples=[];
 for(let i=0;i<10;i++){
  await page.reload();assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);
  const begin=performance.now();const status=await command('once');await page.locator('[data-pareno-daily-v051]').first().waitFor();
  assert.equal(status.state,'annotated');samples.push(performance.now()-begin);
 }
 const sorted=[...samples].sort((a,b)=>a-b);
 const evidence={scope:'installed MV3 extension, fresh local fixture document, warm browser and extension; excludes native permission prompt and popup startup',samplesMs:samples,p50Ms:sorted[Math.ceil(sorted.length*.5)-1],p95Ms:sorted[Math.ceil(sorted.length*.95)-1]};
 console.log('Native injection performance',JSON.stringify(evidence));
 await mkdir('artifacts/hud-v12',{recursive:true});
 await writeFile('artifacts/hud-v12/native-injection.json',JSON.stringify(evidence,null,2));
 await page.screenshot({path:'artifacts/hud-v12/native-extension.png'});
 // Actual installed MV3 content-script detection across naturally written synthetic
 // samples; no fake native API and no external page requests.
 const nativeLanguages=[
 ['ja','日本語の新聞や本を読むことは、言葉の意味だけでなく、文化や社会の背景を理解するためにも重要です。建築家は地域の歴史や人々の暮らしを調査し、公共空間の設計に反映させます。'],
 ['ko','한국어로 쓰인 글을 읽으며 새로운 어휘를 배우는 것은 매우 중요합니다. 건축가는 도시의 역사와 주민들의 일상생활을 자세히 조사하고, 그 결과를 새로운 공공 공간의 설계에 반영합니다.'],
 ['ru','В этой статье исследователи обсуждают развитие городской среды. Они изучают историю архитектуры, привычки людей и общественные пространства, чтобы лучше понять, как меняется повседневная жизнь жителей города.'],
 ['es','Este artículo analiza la historia de la arquitectura y la vida cotidiana en las ciudades. Los investigadores estudian los espacios públicos para comprender cómo las personas utilizan los edificios y cómo se relacionan con su comunidad.']
 ];
 for(const [code,passage] of nativeLanguages){await page.evaluate(text=>document.querySelector('article p').textContent=text,passage);const result=await command('once');assert.equal(result.sourceLanguage,code);assert.equal(result.state,'page-language-unsupported');assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);console.log('Installed native language route',code,result.sourceLanguageBasis,result.gradeFramework)}
 // Actual native local detection across four untagged prose blocks and two
 // sentences in one text node. No downloaded dictionaries or detector mocks.
 await panel.evaluate(()=>chrome.storage.local.set({parenoRegionalDetectionV014:true}));
 const nativeBefore=await page.evaluate(languages=>{
  const article=document.querySelector('article');article.replaceChildren();
  const p=document.createElement('p');p.id='regional-cjk';
  p.textContent=languages[0][1]+' '+languages[1][1];article.append(p);
  for(const [code,text] of languages.slice(2)){const p=document.createElement('p');p.id='regional-'+code;p.textContent=text;article.append(p)}
  const short=document.createElement('p');short.id='regional-short';short.textContent='日本語 학생 texto';article.append(short);
  return article.textContent
 },nativeLanguages);
 const regional=await command('once');assert.equal(regional.sourceLanguageStatus,'mixed');assert.equal(regional.sourceLanguageBasis,'regional-evidence');assert.deepEqual(regional.regionalLocales,['es','ja','ko','ru']);assert.ok(regional.regionalClassified>=4);assert.ok(regional.regionalSkipped>=1);assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);assert.equal(await page.locator('article').textContent(),nativeBefore);
 console.log('Installed native regional sentence detection',JSON.stringify({locales:regional.regionalLocales,classified:regional.regionalClassified,skipped:regional.regionalSkipped}));
 await panel.evaluate(()=>chrome.storage.local.remove('parenoRegionalDetectionV014'));
 // V0.17 installed reader, long document and same-tab replacement.
 const article=page.locator('article');
 const original=await article.evaluate(a=>{
  a.lang='en';a.replaceChildren();
  for(let i=0;i<360;i++){
   const p=document.createElement('p');
   p.textContent='Chapter '+i+'. The public library opens onto a shaded courtyard where visitors read and discuss the history of the city. '+(i===0?'Empirical methodology and inference.':'');
   a.append(p);
  }
  return a.textContent;
 });
 const longStatus=await command('once');
 assert.equal(longStatus.sourceLanguage,'en');assert.ok(longStatus.annotations>0);
 const toolbar=page.locator('[data-pareno-hud-v09] header');
 const startBox=await toolbar.boundingBox();assert.ok(startBox);
 for(const fraction of [.25,.5,.95]){
  await page.evaluate(f=>new Promise(resolve=>{scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*f);requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))}),fraction);
  const box=await toolbar.boundingBox();assert.ok(Math.abs(box.x-startBox.x)<1&&Math.abs(box.y-startBox.y)<1);
 }
 assert.ok(await page.evaluate(()=>scrollY>innerHeight));
 await command('paused');assert.equal(await article.textContent(),original);
 await command('once');
 const readStatus=()=>panel.evaluate(async tabId=>(await chrome.scripting.executeScript({target:{tabId},func:()=>globalThis.__parenoDailyStatus}))[0].result,targetTab);
 const changes=[];
 for(const [code,passage] of nativeLanguages){
  await article.evaluate((a,[code,text])=>{const next=document.createElement('article');next.lang=code;const p=document.createElement('p');p.textContent=text;next.append(p);a.replaceWith(next)},[code,passage]);
  const begin=Date.now();let result;
  do{await page.waitForTimeout(100);result=await readStatus()}while(result.sourceLanguage!==code&&Date.now()-begin<6000);
  assert.equal(result.sourceLanguage,code);assert.equal(await article.textContent(),passage);
  changes.push({code,ms:Date.now()-begin,framework:result.gradeFramework});
 }
 console.log('V0.17 long reading',JSON.stringify({characters:original.length,paragraphs:360,scrollChecks:3,changes}));
 // Replay only public prose in an isolated local article. No remote markup,
 // scripts, persisted article text or extension permission changes.
 const publicSamples=[];
 for(const code of ['ja','ko','ru','es']){
  const url='https://raw.githubusercontent.com/mdn/translated-content/main/files/'+code+'/web/html/reference/elements/a/index.md';
  let prose;
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const md=await response.text();
   prose=md.split('~~~')[0].split('\n').filter(line=>line.length>55&&!/^[#<>|{ -]/.test(line)).join(' ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\{\{.*?\}\}|\x60[^\x60]*\x60/g,' ').slice(0,4000);
   if(prose.length<120)throw Error('insufficient prose');
  }catch(e){publicSamples.push({code,url,skip:e.message});continue}
  await article.evaluate((a,text)=>{a.removeAttribute('lang');a.querySelector('p').textContent=text},prose);
  const status=await command('once');
  publicSamples.push({code,url,chars:prose.length,detected:status.sourceLanguage,basis:status.sourceLanguageBasis});
  assert.equal(await article.textContent(),prose);
 }
 console.log('V0.17 public prose',JSON.stringify(publicSamples));
 // V0.18 controlled long-article coverage, exact restoration and exhausted
 // density. This is a regression fixture, not a natural-language accuracy set.
 const v018Marks=id=>page.evaluate(id=>{const root=id?document.getElementById(id):document.querySelector('article');return root?[...root.querySelectorAll('[data-pareno-daily-v051]')].map(el=>el.getAttribute('data-pareno-daily-v051')):null},id??null);
 const v018Seeds={first:['empirical','methodology','inference'],middle:['hypothesis','validation'],last:['architecture'],late:['annotation','assumption'],replacementFirst:['evaluate'],replacementLast:['rationale']};
 const v018Original=await article.evaluate((a,seeds)=>{
  a.lang='en';a.replaceChildren();
  const filler='The public library opens onto a shaded courtyard where visitors read and discuss the history of the city.';
  for(let i=0;i<360;i++){
   const p=document.createElement('p');p.id='v018-p'+i;
   const lead=i===0?'Empirical methodology and inference. ':i===180?'A hypothesis needs validation. ':i===359?'Architecture guides design. ':'';
   p.textContent=lead+filler;a.append(p);
  }
  const excluded=document.createElement('div');excluded.id='v018-excluded';
  excluded.innerHTML='<textarea id="v018-textarea" aria-label="Excluded textarea">Empirical annotation assumption</textarea><code id="v018-code">hypothesis validation</code><button id="v018-button" type="button">architecture</button><a id="v018-link" href="#">methodology</a><p id="v018-hidden" hidden>inference empirical</p><div id="v018-editable" contenteditable="true">annotation evaluate</div>';
  a.append(excluded);
  return {text:a.textContent,textarea:excluded.querySelector('textarea').value,excludedText:excluded.textContent};
 },v018Seeds);
 const v018Initial=await command('once');
 const v018BeforeScroll=await v018Marks();
 console.log('V0.18 coverage baseline',JSON.stringify({state:v018Initial.state,annotations:v018Initial.annotations,first:await v018Marks('v018-p0'),middle:await v018Marks('v018-p180'),last:await v018Marks('v018-p359'),all:v018BeforeScroll}));
 assert.equal(v018Initial.state,'annotated');assert.equal(v018Initial.annotations,6);
 assert.deepEqual(await v018Marks('v018-p0'),v018Seeds.first);
 assert.deepEqual(await v018Marks('v018-p180'),v018Seeds.middle);
 assert.deepEqual(await v018Marks('v018-p359'),v018Seeds.last);
 assert.equal(v018BeforeScroll.length,new Set(v018BeforeScroll).size);
 assert.equal(await page.locator('#v018-excluded [data-pareno-daily-v051]').count(),0);
 assert.equal(await page.locator('#v018-textarea').inputValue(),'Empirical annotation assumption');
 assert.equal(await page.locator('#v018-excluded').evaluate(el=>el.textContent),v018Original.excludedText);
 const v018ScrollStates=[];
 for(const fraction of [.25,.5,.95]){
  await page.evaluate(f=>new Promise(resolve=>{scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*f);requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))}),fraction);
  v018ScrollStates.push({fraction,marks:await v018Marks()});
 }
 await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(100);
 assert.ok(await page.locator('#v018-p359 [data-pareno-daily-v051="architecture"]').evaluate(el=>{const r=el.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0&&r.left>=0&&r.right<=innerWidth}),'last-paragraph mark must be visible after scrolling');
 assert.ok(v018ScrollStates.every(x=>JSON.stringify(x.marks)===JSON.stringify(v018BeforeScroll)));
 await command('paused');assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);assert.equal(await article.textContent(),v018Original.text);assert.equal(await page.locator('#v018-textarea').inputValue(),v018Original.textarea);
 await command('once');
 assert.deepEqual(await v018Marks('v018-p359'),v018Seeds.last);
 await page.evaluate(()=>{const p=document.createElement('p');p.id='v018-late';p.textContent='Annotation records an assumption.';document.querySelector('article').append(p)});
 await page.waitForFunction(()=>document.querySelectorAll('#v018-late [data-pareno-daily-v051]').length===2);
 assert.deepEqual(await v018Marks('v018-late'),v018Seeds.late);
 const v018AfterLate=await v018Marks();assert.equal(v018AfterLate.length,8);assert.equal(v018AfterLate.length,new Set(v018AfterLate).size);
 await page.locator('#v018-late [data-pareno-daily-v051="annotation"]').scrollIntoViewIfNeeded();
 assert.ok(await page.locator('#v018-late [data-pareno-daily-v051="annotation"]').isVisible());
 await page.evaluate(()=>{const old=document.querySelector('article'),next=document.createElement('article');next.id='v018-replacement';next.lang='en';const filler='The public library opens onto a shaded courtyard where visitors read and discuss the history of the city.';for(let i=0;i<60;i++){const p=document.createElement('p');p.id='v018-new-'+i;p.textContent=(i===0?'Evaluate the paragraph carefully. ':i===59?'A clear rationale matters. ':'')+filler;next.append(p)}old.replaceWith(next)});
 const v018ReplacementText=await article.evaluate(a=>a.textContent);
 await page.waitForFunction(()=>document.querySelectorAll('#v018-new-0 [data-pareno-daily-v051]').length===1&&document.querySelectorAll('#v018-new-59 [data-pareno-daily-v051]').length===1);
 assert.equal(await page.locator('#v018-p0').count(),0);
 assert.deepEqual(await v018Marks('v018-new-0'),v018Seeds.replacementFirst);
 assert.deepEqual(await v018Marks('v018-new-59'),v018Seeds.replacementLast);
 assert.deepEqual(await v018Marks(),[...v018Seeds.replacementFirst,...v018Seeds.replacementLast]);
 await command('paused');assert.equal(await article.textContent(),v018ReplacementText);assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);
 await command('once');assert.equal(await page.locator('[data-pareno-daily-v051]').count(),2);
 console.log('V0.18 coverage, scroll, late append, replacement and restoration passed');
 // Exhaust the explicit Low · 10 density and verify that known feedback frees
 // no duplicate mark and excludes its headword even when candidates remain.
 await panel.evaluate(()=>chrome.storage.local.set({readingPrefs:{schema:1,level:'unset',density:10,unknownGrades:true}}));
 const v018DensityTerms=['empirical','methodology','inference','hypothesis','validation','architecture','annotation','assumption','evaluate','evidence','strategy','perspective','framework','rationale','premise'];
 await page.evaluate(terms=>{const old=document.querySelector('article'),next=document.createElement('article');next.id='v018-density';next.lang='en';const filler='The public library opens onto a shaded courtyard where visitors read and discuss the history of the city.';for(const term of terms){const p=document.createElement('p');p.textContent=filler+' '+term+'.';next.append(p)}old.replaceWith(next)},v018DensityTerms);
 const v018Density=await command('once');
 const v018DensityMarks=await v018Marks();
 console.log('V0.18 density baseline',JSON.stringify({state:v018Density.state,annotations:v018Density.annotations,eligible:v018Density.eligibleNewTerms,budgetReached:v018Density.budgetReached,marks:v018DensityMarks}));
 assert.equal(v018Density.state,'annotated');assert.equal(v018Density.annotations,10);assert.equal(v018Density.eligibleNewTerms,15);assert.equal(v018Density.budgetReached,true);
 assert.equal(v018DensityMarks.length,10);assert.equal(v018DensityMarks.length,new Set(v018DensityMarks).size);
 const v018DensityRepeat=await command('once');assert.equal(v018DensityRepeat.annotations,10);assert.equal(v018DensityRepeat.budgetReached,true);
 assert.deepEqual([...await v018Marks()].sort(),[...v018DensityMarks].sort());
 const v018KnownTerm=v018DensityMarks[0];
 await panel.evaluate(async tabId=>chrome.scripting.executeScript({target:{tabId},func:()=>{globalThis.__v018KnownStatus=globalThis.__parenoDailyStatus}}),targetTab);
 await page.locator('[data-pareno-daily-v051="'+v018KnownTerm+'"]').first().click();
 const v018Dialog=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await v018Dialog.getByRole('button',{name:'认识',exact:true}).click();
 await page.waitForFunction(term=>{const xs=[...document.querySelectorAll('article [data-pareno-daily-v051]')].map(el=>el.getAttribute('data-pareno-daily-v051'));return xs.length===9&&!xs.includes(term)},v018KnownTerm);
 await page.waitForTimeout(600);assert.equal(await panel.evaluate(async tabId=>(await chrome.scripting.executeScript({target:{tabId},func:()=>globalThis.__v018KnownStatus===globalThis.__parenoDailyStatus}))[0].result,targetTab),true);assert.equal((await v018Marks()).length,9);
 const v018AfterKnown=await command('once');assert.equal(v018AfterKnown.annotations,10);assert.equal(v018AfterKnown.knownTermsSkipped,1);assert.ok(!(await v018Marks()).includes(v018KnownTerm));
 console.log('V0.18 exhausted density and known-term exclusion passed');
 // Real installed-extension path for four-level feedback: trusted click on an
 // unannotated word, local prompt, persisted state, in-place gloss, no re-scan.
 const v018AfterKnownMarks=await v018Marks();const v018ClickTerm=v018DensityTerms.find(term=>term!==v018KnownTerm&&!v018AfterKnownMarks.includes(term));assert.ok(v018ClickTerm);
 const v018ClickPoint=await page.evaluate(term=>{const walker=document.createTreeWalker(document.querySelector('article'),NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode()){if(node.parentElement?.closest('[data-pareno-daily-v051]'))continue;const at=node.data.toLowerCase().indexOf(term);if(at<0)continue;const range=document.createRange();range.setStart(node,at);range.setEnd(node,at+term.length);const first=[...range.getClientRects()][0];if(!first)continue;node.parentElement.scrollIntoView({block:'center'});const rect=[...range.getClientRects()][0]||first;getSelection().removeAllRanges();return{x:rect.left+rect.width/2,y:rect.top+rect.height/2}}throw Error('No clickable word '+term)},v018ClickTerm);
 await panel.evaluate(async tabId=>chrome.scripting.executeScript({target:{tabId},func:()=>{globalThis.__v018ClickStatus=globalThis.__parenoDailyStatus;globalThis.__v018ClickRefs=[...document.querySelectorAll('article [data-pareno-daily-v051]')]}}),targetTab);
 await page.mouse.click(v018ClickPoint.x,v018ClickPoint.y);const v018ClickPrompt=page.getByRole('dialog',{name:'PARENO word check'});await v018ClickPrompt.waitFor();
 assert.equal(await page.locator('article [data-pareno-daily-v051="'+v018ClickTerm+'"]').count(),0);
 const v018ClickGloss=JSON.parse(await readFile('browser-extension/daily-glossary.json','utf8')).entries.find(e=>e.term===v018ClickTerm)?.gloss;assert.ok(v018ClickGloss);
 assert.equal((await v018ClickPrompt.textContent()).includes(v018ClickGloss),false,'prompt should not reveal the meaning before choosing');
 for(const label of ['不认识','比较模糊','感觉熟悉','认识'])assert.equal(await v018ClickPrompt.getByRole('button',{name:label,exact:true}).count(),1);
 await v018ClickPrompt.getByRole('button',{name:'不认识',exact:true}).click();
 await page.waitForFunction(term=>[...document.querySelectorAll('article [data-pareno-daily-v051]')].some(el=>el.getAttribute('data-pareno-daily-v051')===term),v018ClickTerm);
 const v018ClickMark=page.locator('article [data-pareno-daily-v051="'+v018ClickTerm+'"]');assert.equal(await v018ClickMark.count(),1);const v018ClickText=await v018ClickMark.textContent();assert.ok(v018ClickText.startsWith('（'));
 await page.waitForTimeout(600);assert.equal(await panel.evaluate(async tabId=>(await chrome.scripting.executeScript({target:{tabId},func:()=>globalThis.__v018ClickStatus===globalThis.__parenoDailyStatus}))[0].result,targetTab),true);assert.equal(await panel.evaluate(async tabId=>(await chrome.scripting.executeScript({target:{tabId},func:()=>globalThis.__v018ClickRefs.every(el=>el.isConnected)}))[0].result,targetTab),true);assert.equal((await v018Marks()).length,11);
 const v018ClickSaved=await panel.evaluate(async term=>Object.entries(await chrome.storage.local.get(null)).filter(([k,v])=>k.startsWith('parenoDailyFeedbackV1:')&&k.endsWith(':'+term)&&v==='unfamiliar').length,v018ClickTerm);assert.equal(v018ClickSaved,1);
 await mkdir('artifacts/browser-click-unfamiliar',{recursive:true});await page.screenshot({path:'artifacts/browser-click-unfamiliar/installed-chrome.png'});
 const wordsPage=await ctx.newPage();await wordsPage.goto('chrome-extension://'+id+'/sidepanel.html');const wordGroup=state=>wordsPage.locator('#daily-words-groups [data-state="'+state+'"] li').filter({hasText:v018ClickTerm});
 await wordGroup('unfamiliar').waitFor();assert.equal(await wordGroup('unfamiliar').count(),1);
 await v018ClickMark.click();const v018ClickFull=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await v018ClickFull.waitFor();assert.ok((await v018ClickFull.textContent()).includes('当前标记：不认识'));
 await v018ClickFull.getByRole('button',{name:'认识',exact:true}).click();await v018ClickMark.waitFor({state:'detached'});
 await wordsPage.waitForFunction(term=>{const has=state=>[...document.querySelectorAll('#daily-words-groups [data-state="'+state+'"] li')].some(li=>li.textContent===term);return has('known')&&!has('unfamiliar')},v018ClickTerm);
 assert.equal(await wordGroup('known').count(),1);assert.equal(await wordGroup('unfamiliar').count(),0);assert.equal((await v018Marks()).length,10);await page.waitForTimeout(600);assert.equal(await panel.evaluate(async tabId=>(await chrome.scripting.executeScript({target:{tabId},func:()=>globalThis.__v018ClickStatus===globalThis.__parenoDailyStatus}))[0].result,targetTab),true);
 await wordsPage.screenshot({path:'artifacts/browser-click-unfamiliar/installed-my-words.png'});
 await writeFile('artifacts/browser-click-unfamiliar/installed-report.json',JSON.stringify({schema:1,testedAt:new Date().toISOString(),word:v018ClickTerm,targetAnnotation:v018ClickText,savedFeedback:'known',annotations:await v018Marks(),singleWordUpdateNoRescan:true,otherMarksUnchanged:true,movedUnfamiliarToKnown:true,myWordsListUpdated:true},null,2));
 console.log('V0.18 real extension four-level click feedback persisted, inserted gloss in place, moved unknown list to known without rescan');
 const v018Evidence={schema:1,testedAt:new Date().toISOString(),browserVersion:ctx.browser()?.version(),scope:'Installed MV3 extension in a controlled local English fixture; synthetic editorial headwords, not independent language accuracy or live-site coverage',longArticle:{paragraphs:360,characters:v018Original.text.length,excludedControls:6,seedLocations:['first','middle','last'],seededTerms:v018BeforeScroll.length,annotatedSeededTerms:v018BeforeScroll.length,locationCoverage:1,scrollChecks:v018ScrollStates,lateAppend:v018AfterLate.length,replacementTerms:2,restoration:'exact',duplicateTerms:0},density:{limit:10,candidateTerms:15,annotations:v018Density.annotations,budgetReached:v018Density.budgetReached,repeatCount:10,knownTermExcluded:v018KnownTerm,knownSkipped:v018AfterKnown.knownTermsSkipped}};
 await mkdir('artifacts/hud-v12',{recursive:true});await writeFile('artifacts/hud-v12/reading-v018.json',JSON.stringify(v018Evidence,null,2),);
 await writeFile('artifacts/hud-v12/reading-v017.json',JSON.stringify({changes,publicSamples},null,2));
 console.log('Installed extension registration, reload, dynamic content and opt-out passed (fixture-only host grant; native permission dialog not exercised)');
}finally{await ctx?.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true})}
