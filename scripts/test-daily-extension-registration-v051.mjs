import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createServer} from 'node:http';import {mkdtemp,cp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
const tmp=await mkdtemp(join(tmpdir(),'pareno-daily-')),root=join(tmp,'extension');
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><article><p>Nonfiction needs a provocative thought and a rubric.</p><textarea>private anecdote</textarea></article>')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,pattern='http://127.0.0.1/*';
let ctx;try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-extension'),root,{recursive:true});
 const mf=join(root,'manifest.json'),m=JSON.parse(await readFile(mf,'utf8'));
 // Test-only permission fixture, never in distributed build. Bypasses native permission dialog.
 m.host_permissions=[pattern];await writeFile(mf,JSON.stringify(m));
 ctx=await chromium.launchPersistentContext(join(tmp,'profile'),{headless:false,args:['--disable-extensions-except='+root,'--load-extension='+root]});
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
 await hud.getByRole('combobox',{name:'Theme'}).focus();await page.keyboard.press('End');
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
 const annotation=page.locator('[data-pareno-daily-v051="provocative"]');await annotation.click();const dialog=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await dialog.getByRole('button',{name:'Speak',exact:true}).waitFor();await dialog.getByRole('button',{name:'known',exact:true}).click();await annotation.waitFor({state:'detached'});await page.reload();await page.locator('[data-pareno-daily-v051="nonfiction"]').waitFor();assert.equal(await annotation.count(),0);const saved=await panel.evaluate(async()=>Object.entries(await chrome.storage.local.get(null)).filter(([k,v])=>k.startsWith('parenoDailyFeedbackV1:')&&k.endsWith(':provocative')&&v==='known'));assert.equal(saved.length,1);await page.mouse.move(0,0);const knownRect=await page.evaluate(()=>{const w=document.createTreeWalker(document.querySelector('article'),NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(n.parentElement.closest('[data-pareno-daily-v051]'))continue;const i=n.data.toLowerCase().indexOf('provocative');if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+11);const b=r.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}}}return null});assert.ok(knownRect);await page.mouse.move(knownRect.x,knownRect.y);await dialog.getByRole('button',{name:'Reset',exact:true}).waitFor();await dialog.getByRole('button',{name:'Reset',exact:true}).click();await annotation.waitFor();console.log('Daily word feedback, persistence, known suppression and reset passed; local speech control present, audio not verified');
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
 await writeFile('artifacts/hud-v12/reading-v017.json',JSON.stringify({changes,publicSamples},null,2));
 console.log('Installed extension registration, reload, dynamic content and opt-out passed (fixture-only host grant; native permission dialog not exercised)');
}finally{await ctx?.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true})}
