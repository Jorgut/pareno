// Controlled Notes-like page, not a captured Substack DOM.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const bundle=await readFile('browser-extension/daily-reader-bundle.js','utf8');
const browser=await chromium.launch();
const out='artifacts/hud-v12';await mkdir(out,{recursive:true});const measurements=[];
try{
 const context=await browser.newContext({viewport:{width:1024,height:768},serviceWorkers:'block'});
 await context.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><main><div id="note"><p id="body">Empirical methodology and inference.</p></div><div id="reply"><p>Provocative nonfiction.</p><textarea>rubric</textarea></div></main>'}));
 const page=await context.newPage();await page.goto('https://substack.com/note/c-123');
 await page.evaluate(()=>{const state=globalThis.__settings={parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:30,unknownGrades:true}};globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in state).map(k=>[k,state[k]])),set:async patch=>Object.assign(state,patch)},onChanged:{addListener(fn){globalThis.__change=fn}}}})});
 await page.addScriptTag({content:bundle});
 const hud=page.locator('[data-pareno-hud-v09]'),mark='[data-pareno-daily-v051]';
 await page.waitForFunction(()=>__parenoDailyStatus.state==='site-off');assert.equal(await hud.count(),0);
 await page.evaluate(()=>__parenoDailyControl('once'));await hud.waitFor();
 await hud.getByRole('button',{name:'Expand',exact:true}).click();
 await hud.getByText('No supported article region. Select text to read.').waitFor();
 assert.equal(await page.locator(mark).count(),0);
 await page.evaluate(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#body'));const s=getSelection();s.removeAllRanges();s.addRange(r)});
 await hud.getByRole('button',{name:'Read selection'}).click();
 await page.waitForFunction(()=>__parenoDailyStatus.rootKind==='manual-region'&&__parenoDailyStatus.annotations===3);
 assert.equal(await page.locator('#reply '+mark).count(),0);
 await hud.getByRole('button',{name:'Collapse',exact:true}).click();
 await hud.getByRole('button',{name:'Expand',exact:true}).waitFor();assert.equal(await hud.getByRole('button',{name:'Pause',exact:true}).isVisible(),true);
 assert.equal(await hud.locator('#drawer').isVisible(),false);
 assert.deepEqual(await page.evaluate(()=>__settings.parenoHUDPreferencesV1),{corner:'bottom-right',collapsed:true,skin:'champagne'});
 await hud.getByRole('button',{name:'Expand',exact:true}).click();
 // selectOption dispatches synthetic change events; the HUD intentionally
 // rejects them. Use trusted keyboard actions and assert each saved value.
 const position=hud.getByRole('combobox',{name:'Position'});
 const geometry=await hud.locator('header').boundingBox();assert.equal(geometry.height,38);
 assert.equal(await hud.locator('strong svg').getAttribute('viewBox'),'168 300 688 488');
 assert.equal(await hud.locator('strong svg rect[height="80"]').count(),3);
 assert.equal(await hud.locator('strong svg rect').count(),3,'no app icon background');
 assert.equal(await hud.locator('strong svg rect[fill="currentColor"]').count(),3);
 for(const width of [320,390,768,1024,1440,2560]){
  await page.setViewportSize({width,height:768});
  const rect=await hud.locator('header').boundingBox();
  assert.ok(rect.x>=0&&rect.x+rect.width<=width,'HUD outside viewport '+width);
  assert.equal(rect.height,38);
  const overflow=await hud.locator('header').evaluate(el=>el.scrollWidth>el.clientWidth);
  assert.equal(overflow,false,'toolbar contents overflow '+width);
  measurements.push({width,height:rect.height,toolbarWidth:rect.width});
  await page.screenshot({path:out+'/viewport-'+width+'.png'});
 }
 await page.setViewportSize({width:1024,height:768});
 await hud.getByRole('combobox',{name:'Reading assistance level'}).focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');
 await page.waitForFunction(()=>document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('#hud-level').value==='A1');
 assert.equal(await page.evaluate(()=>__settings.readingPrefs.level),undefined);
 const theme=hud.getByRole('combobox',{name:'Theme'});await theme.focus();await page.keyboard.press('End');
 await page.waitForFunction(()=>__settings.parenoHUDPreferencesV1.skin==='ink');
 assert.equal(await hud.locator('section').getAttribute('data-skin'),'ink');
 for(const [key,skin] of [['Home','champagne'],['ArrowDown','paper'],['End','ink']]){
  await theme.focus();await page.keyboard.press(key);
  await page.waitForFunction(v=>__settings.parenoHUDPreferencesV1.skin===v,skin);
  await page.screenshot({path:out+'/theme-'+skin+'.png'});
 }
 await writeFile(out+'/geometry.json',JSON.stringify({scope:'controlled DOM with mocked storage; not installed extension or live Substack',measurements},null,2));
 
 async function choosePosition(key,expected){await position.focus();await page.keyboard.press(key);await page.waitForFunction(v=>__settings.parenoHUDPreferencesV1?.corner===v,expected)}
 await choosePosition('End','top-left');
 await page.waitForFunction(()=>document.querySelector('[data-pareno-hud-v09]').style.left==='16px'&&document.querySelector('[data-pareno-hud-v09]').style.top==='16px');
 const brand=await hud.locator('strong').boundingBox();await page.mouse.move(brand.x+brand.width/2,brand.y+brand.height/2);await page.mouse.down();await page.mouse.move(900,650,{steps:12});await page.mouse.up();
 await page.waitForFunction(()=>__settings.parenoHUDPreferencesV1.corner==='bottom-right');assert.equal(await hud.evaluate(el=>el.style.right),'16px');
 await hud.getByRole('combobox',{name:'Density'}).focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('#density').value==='10');
 await page.waitForFunction(()=>__parenoDailyStatus.annotations===3);
 assert.equal(await page.evaluate(()=>__settings.readingPrefs.density),30,'page override must not change saved preferences');
 await choosePosition('End','top-left');await choosePosition('ArrowUp','top-right');
 await hud.getByRole('button',{name:'Hide',exact:true}).click();await page.evaluate(()=>__parenoDailyControl('once'));await hud.waitFor();
 assert.equal(await hud.locator('section').getAttribute('data-skin'),'ink');
 assert.equal(await hud.getByRole('combobox',{name:'Position'}).inputValue(),'top-right');
 await choosePosition('Home','bottom-right');

 await hud.getByRole('button',{name:'Pause',exact:true}).click();
 await hud.getByText('Reading paused · original text').waitFor();assert.equal(await page.locator(mark).count(),0);assert.equal(await page.locator('#body').textContent(),'Empirical methodology and inference.');
 await hud.getByRole('button',{name:'Resume',exact:true}).click();await page.waitForFunction(()=>__parenoDailyStatus.annotations===3);
 await hud.getByRole('button',{name:'Auto region'}).click();await page.waitForFunction(()=>__parenoDailyStatus.state==='no-readable-root');assert.equal(await page.locator(mark).count(),0);
 await hud.getByRole('button',{name:'Hide',exact:true}).click();assert.equal(await hud.count(),0);
 await page.evaluate(()=>__parenoDailyControl('once'));await hud.waitFor();
 await page.evaluate(()=>__parenoDailyControl('auto'));await page.waitForFunction(()=>__parenoDailyStatus.state==='site-off');assert.equal(await hud.count(),0);
 await page.evaluate(()=>{__settings.parenoDailySites=[location.origin];return __parenoDailyControl('auto')});await hud.waitFor();
 await hud.getByRole('button',{name:'Pause',exact:true}).click();await hud.getByText('Reading paused · original text').waitFor();
 await page.evaluate(()=>{__settings.parenoDailySites=[];__change({parenoDailySites:{}},'local')});await page.waitForFunction(()=>__parenoDailyStatus.state==='site-off');assert.equal(await hud.count(),0);
 await page.evaluate(()=>{__settings.languagePrefs={target:'fr',support:'en'};return __parenoDailyControl('once')});
 if(await hud.getByRole('button',{name:'Expand',exact:true}).isVisible())await hud.getByRole('button',{name:'Expand',exact:true}).click();
 await hud.getByRole('button',{name:'Use EN → 中文',exact:true}).click();
 await page.waitForFunction(()=>__parenoDailyStatus.state==='no-readable-root');
 assert.deepEqual(await page.evaluate(()=>__settings.languagePrefs),{target:'fr',support:'en'});
 await hud.getByRole('button',{name:'Use saved languages',exact:true}).click();
 await page.waitForFunction(()=>__parenoDailyStatus.state==='language-mismatch');
 // Device emulation exercises CSS pixels, touch targets and real raster output.
 const deviceResults=[];
 for(const [width,dpr,touch] of [[320,1,true],[390,2,true],[390,3,true],[1024,1,false],[1440,2,false]]){
  const device=await browser.newContext({viewport:{width,height:768},deviceScaleFactor:dpr,hasTouch:touch,serviceWorkers:'block',reducedMotion:'reduce'});
  await device.route('**/*',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><article><p>Empirical methodology and inference.</p></article>'}));
  const p=await device.newPage();await p.goto('https://example.org/reading');
  await p.evaluate(()=>{const state={parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:30,unknownGrades:true}};globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in state).map(k=>[k,state[k]])),set:async patch=>Object.assign(state,patch)},onChanged:{addListener(){}}}})});
  await p.addScriptTag({content:bundle});await p.waitForFunction(()=>__parenoDailyStatus.state==='site-off');
  const start=Date.now();await p.evaluate(()=>__parenoDailyControl('once'));const h=p.locator('[data-pareno-hud-v09]');await h.waitFor();const activationMs=Date.now()-start;
  const metrics=await h.locator('header').evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,overflow:el.scrollWidth>el.clientWidth,coarse:matchMedia('(pointer:coarse)').matches,dpr:devicePixelRatio,targets:[...el.querySelectorAll('button,select')].map(x=>({width:x.getBoundingClientRect().width,height:x.getBoundingClientRect().height}))}));
  assert.equal(metrics.dpr,dpr);assert.equal(metrics.coarse,touch);assert.equal(metrics.height,touch?56:38);assert.equal(metrics.overflow,false);
  if(touch)for(const target of metrics.targets){assert.ok(target.width>=44&&target.height>=44,JSON.stringify(target))}
  await p.screenshot({path:out+'/device-'+width+'-'+dpr+'x.png'});
  if(touch){await h.getByRole('button',{name:'Expand',exact:true}).tap();await h.locator('#drawer').waitFor();await h.getByRole('button',{name:'Pause',exact:true}).tap();await p.waitForFunction(()=>__parenoDailyStatus.state==='page-paused')}
  deviceResults.push({width,dpr,touch,activationMs,...metrics});await device.close();
 }
 await writeFile(out+'/devices.json',JSON.stringify({scope:'emulated devices, mocked storage, controlled article; activation is fixture wall time, not installed extension startup',deviceResults},null,2));
 console.log('HUD device metrics',JSON.stringify(deviceResults));
 console.log('P02 HUD layout: collapse, keyboard-accessible corner selector, trusted pointer drag, local layout persistence and document-local overrides passed.');
 console.log('P02 HUD fixture: explicit activation, no feed fallback, manual paragraph reading, pause/resume, restore, hide/reopen, site-off cleanup passed.');
}finally{await browser.close()}
