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
 await page.evaluate(()=>{const state=globalThis.__settings={parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:30,unknownGrades:true}};globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in state).map(k=>[k,state[k]])),set:async patch=>{const stats=globalThis.__hudStorage;if(!stats||!('parenoHUDPreferencesV1' in patch)){Object.assign(state,patch);return}const old=state.parenoHUDPreferencesV1;stats.writes++;stats.inFlight++;stats.max=Math.max(stats.max,stats.inFlight);await new Promise(r=>setTimeout(r,stats.delay));Object.assign(state,patch);stats.inFlight--;globalThis.__change({parenoHUDPreferencesV1:{oldValue:old,newValue:patch.parenoHUDPreferencesV1}},'local')}},onChanged:{addListener(fn){globalThis.__change=fn}}}})});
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
 await hud.locator('#drawer').waitFor({state:'hidden'});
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
  await page.waitForFunction(()=>{const r=document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('header').getBoundingClientRect();return Math.abs(innerWidth-r.right-16)<1&&Math.abs(innerHeight-r.bottom-16)<1});
  const rect=await hud.locator('header').boundingBox();
  assert.ok(rect.x>=0&&rect.x+rect.width<=width,'HUD outside viewport '+width);
  assert.equal(rect.height,38);
  const overflow=await hud.locator('header').evaluate(el=>el.scrollWidth>el.clientWidth);
  assert.equal(overflow,false,'toolbar contents overflow '+width);
  measurements.push({width,height:rect.height,toolbarWidth:rect.width});
  await page.screenshot({path:out+'/viewport-'+width+'.png'});
 }
 await page.setViewportSize({width:1024,height:768});
 await page.waitForFunction(()=>{const r=document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('header').getBoundingClientRect();return Math.abs(innerWidth-r.right-16)<1});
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
 
 const positions=['bottom-right','bottom-left','top-right','top-left','top-center','middle-left','center','middle-right','bottom-center','free'];
 async function choosePosition(expected){
  await position.focus();await page.keyboard.press('Home');
  await page.waitForFunction(()=>__settings.parenoHUDPreferencesV1?.corner==='bottom-right');
  for(let i=1;i<=positions.indexOf(expected);i++){
   await position.focus();await page.keyboard.press('ArrowDown');await page.waitForFunction(v=>__settings.parenoHUDPreferencesV1?.corner===v,positions[i]);
  }
 }
 async function withinViewport(){
  const header=await hud.locator('header').boundingBox(),drawer=await hud.locator('#drawer').boundingBox(),vp=page.viewportSize();
  for(const r of [header,drawer].filter(Boolean))assert.ok(r.x>=-1&&r.y>=-1&&r.x+r.width<=vp.width+1&&r.y+r.height<=vp.height+1,JSON.stringify({r,vp}));
 }
 for(const preset of ['top-center','center','bottom-center','middle-left','middle-right']){
  await choosePosition(preset);const rect=await hud.locator('header').boundingBox();
  if(preset.includes('center'))assert.ok(Math.abs(rect.x+rect.width/2-512)<1);
  if(preset.startsWith('middle')||preset==='center')assert.ok(Math.abs(rect.y+rect.height/2-384)<1);
  await withinViewport();
 }
 await choosePosition('top-left');
 const brand=await hud.locator('strong').boundingBox(),before=await hud.locator('header').boundingBox();
 const dx=317,dy=219;await page.mouse.move(brand.x+brand.width/2,brand.y+brand.height/2);await page.mouse.down();await page.mouse.move(brand.x+brand.width/2+dx,brand.y+brand.height/2+dy,{steps:12});await page.mouse.up();
 await page.waitForFunction(()=>__settings.parenoHUDPreferencesV1.corner==='free');
 const moved=await hud.locator('header').boundingBox();assert.ok(Math.abs(moved.x-before.x-dx)<1&&Math.abs(moved.y-before.y-dy)<1,'must not snap');
 const saved=await page.evaluate(()=>__settings.parenoHUDPreferencesV1);assert.ok(saved.x>0&&saved.x<1&&saved.y>0&&saved.y<1);
 for(const width of [390,768,1440,1024]){await page.setViewportSize({width,height:600});await page.waitForFunction(x=>{const r=document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('header').getBoundingClientRect();return Math.abs(r.x-(16+x*(innerWidth-r.width-32)))<1},saved.x);await withinViewport();const r=await hud.locator('header').boundingBox();assert.ok(Math.abs(r.x-(16+saved.x*(width-r.width-32)))<1)}
 await page.setViewportSize({width:1024,height:768});await page.waitForFunction(y=>{const r=document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('header').getBoundingClientRect();return Math.abs(r.y-(16+y*(innerHeight-r.height-32)))<1},saved.y);await hud.locator('strong').focus();await page.keyboard.press('ArrowRight');
 const keyed=await hud.locator('header').boundingBox();assert.ok(Math.abs(keyed.x-moved.x-10)<1);
 await page.screenshot({path:out+'/free-position.png'});
 // Brand click is independent of settings folding and reading pause.
 const beforeMin=await page.evaluate(()=>({...__settings.parenoHUDPreferencesV1}));
 await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).click();
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).waitFor();
 assert.equal(await hud.locator('#drawer').isVisible(),false);
 assert.equal(await hud.getByRole('button',{name:'Pause',exact:true}).isVisible(),false);
 assert.equal(await page.locator(mark).count(),3);
 assert.equal((await hud.locator('header').boundingBox()).width,38);
 await page.screenshot({path:out+'/minimized.png'});
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).click();
 await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).waitFor();
 assert.deepEqual(await page.evaluate(()=>__settings.parenoHUDPreferencesV1),beforeMin);
 assert.equal(await hud.locator('#drawer').isVisible(),true);
 await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).focus();await page.keyboard.press('Enter');
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).waitFor();
 const mini=await hud.locator('strong').boundingBox();
 await page.mouse.move(mini.x+mini.width/2,mini.y+mini.height/2);await page.mouse.down();await page.mouse.move(mini.x+mini.width/2+40,mini.y+mini.height/2+30,{steps:8});await page.mouse.up();
 await page.waitForFunction(()=>__settings.parenoHUDPreferencesV1.minimized===true&&__settings.parenoHUDPreferencesV1.corner==='free');
 assert.equal(await hud.getByRole('button',{name:'Restore toolbar',exact:true}).isVisible(),true);
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).focus();await page.keyboard.press('Space');
 await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).waitFor();await withinViewport();
 console.log('HUD minimize: trusted click, reading unchanged, keyboard restore, independent drawer and minimized drag passed.');

 // V0.16 interaction stress: trusted keyboard and mouse, slow storage, echoes.
 await page.evaluate(()=>{
  const root=document.querySelector('[data-pareno-hud-v09]').shadowRoot,brand=root.querySelector('strong');
  globalThis.__hudStorage={delay:180,writes:0,inFlight:0,max:0};
  const m=globalThis.__hudMotionQA={events:[],statusMutations:0,annotationMutations:0,initialAnnotations:document.querySelectorAll('[data-pareno-daily-v051]').length};
  const observer=new MutationObserver(records=>{m.statusMutations+=records.length});
  for(const selector of ['#summary','#details','#page-language-status','#hud-level','#multi-inline'])observer.observe(root.querySelector(selector),{childList:true,characterData:true,subtree:true});
  const articleObserver=new MutationObserver(records=>{m.annotationMutations+=records.length});articleObserver.observe(document.querySelector('#body'),{childList:true,characterData:true,subtree:true});
  let start,before;
  brand.addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='Enter'){start=performance.now();before=brand.getAttribute('aria-expanded')}},true);
  brand.addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='Enter')m.events.push({ms:performance.now()-start,changed:before!==brand.getAttribute('aria-expanded'),minimized:root.querySelector('section').dataset.minimized==='true',inert:root.querySelector('#drawer').inert})});
 });
 await hud.locator('strong').focus();
 for(let i=0;i<23;i++){await page.keyboard.press('Enter');assert.equal(await hud.locator('section').getAttribute('data-minimized'),String(i%2===0))}
 const stress=await page.evaluate(()=>__hudMotionQA);
 assert.equal(stress.events.length,23);assert.ok(stress.events.every(e=>e.changed),'every trusted toggle must apply immediately');
 assert.ok(stress.events.filter(e=>e.minimized).every(e=>e.inert),'minimized drawer must be inert');
 assert.equal(stress.statusMutations,0,'layout actions must not rebuild reading status or language options');
 assert.equal(stress.annotationMutations,0,'layout actions must not modify article');
 assert.equal(await page.locator(mark).count(),stress.initialAnnotations);
 await page.waitForFunction(()=>__hudStorage.inFlight===0&&__settings.parenoHUDPreferencesV1.minimized===true);
 const storageStats=await page.evaluate(()=>({...__hudStorage}));assert.equal(storageStats.max,1);assert.ok(storageStats.writes<23,'intermediate writes must coalesce');
 await page.evaluate(()=>{__hudStorage.delay=0});
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).click();
 await page.waitForFunction(()=>__hudStorage.inFlight===0&&!__settings.parenoHUDPreferencesV1.minimized);
 const foldButton=hud.locator('[data-action=collapse]');
 // Drawer close and reopen use the same node, with immediate inert state.
 if(await foldButton.getAttribute('aria-expanded')==='false')await foldButton.click();
 await foldButton.focus();await page.keyboard.press('Enter');
 assert.equal(await hud.locator('#drawer').evaluate(el=>el.inert&&el.hidden&&el.getAttribute('aria-hidden')==='true'),true);
 await page.keyboard.press('Enter');assert.equal(await hud.locator('#drawer').evaluate(el=>!el.inert&&!el.hidden),true);
 await page.waitForFunction(()=>{const r=document.querySelector('[data-pareno-hud-v09]').shadowRoot;return !r.querySelector('#drawer').dataset.exiting&&[...r.querySelectorAll('*')].every(e=>e.getAnimations().length===0)});
 assert.equal(await hud.locator('.hud-surface').count(),1);assert.equal(await hud.locator('[data-hud-motion]').count(),0);
 // A genuine external preference change applies, stale event payload does not.
 await page.waitForFunction(()=>__hudStorage.inFlight===0);
 await page.evaluate(()=>{const old=__settings.parenoHUDPreferencesV1;__settings.parenoHUDPreferencesV1={...old,skin:'paper'};__change({parenoHUDPreferencesV1:{oldValue:old,newValue:__settings.parenoHUDPreferencesV1}},'local')});
 await page.waitForFunction(()=>document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('section').dataset.skin==='paper');
 await page.evaluate(()=>__change({parenoHUDPreferencesV1:{newValue:{corner:'top-left',skin:'champagne'}}},'local'));
 await page.waitForTimeout(30);assert.equal(await hud.locator('section').getAttribute('data-skin'),'paper');
 await page.emulateMedia({reducedMotion:'reduce'});await hud.locator('strong').focus();await page.keyboard.press('Enter');
 assert.equal(await hud.locator('section').getAttribute('data-minimized'),'true');
 assert.equal(await hud.locator('.hud-surface').evaluate(e=>e.getAnimations().length),0);
 await page.keyboard.press('Enter');await page.emulateMedia({reducedMotion:'no-preference'});
 await page.waitForFunction(()=>__hudStorage.inFlight===0&&!__settings.parenoHUDPreferencesV1.minimized);
 await page.evaluate(()=>{delete globalThis.__hudStorage});
 const durations=stress.events.map(e=>e.ms).sort((a,b)=>a-b);
 const motionMetrics={scope:'Chromium fixture, trusted keyboard event handler elapsed time, not frame rate or Mac hardware',toggles:durations.length,p50Ms:durations[Math.floor(durations.length*.5)],p95Ms:durations[Math.floor(durations.length*.95)],maxMs:durations.at(-1),storageWrites:storageStats.writes,maxConcurrentWrites:storageStats.max,statusMutations:stress.statusMutations,annotationMutations:stress.annotationMutations};
 await writeFile(out+'/motion-v016.json',JSON.stringify(motionMetrics,null,2));console.log('V0.16 HUD interaction metrics',JSON.stringify(motionMetrics));
 await theme.focus();await page.keyboard.press('End');await page.waitForFunction(()=>__settings.parenoHUDPreferencesV1.skin==='ink');
 await hud.getByRole('combobox',{name:'Density'}).focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>document.querySelector('[data-pareno-hud-v09]').shadowRoot.querySelector('#density').value==='10');
 await page.waitForFunction(()=>__parenoDailyStatus.annotations===3);
 assert.equal(await page.evaluate(()=>__settings.readingPrefs.density),30,'page override must not change saved preferences');
 await choosePosition('top-right');
 await hud.getByRole('button',{name:'Hide',exact:true}).click();await page.evaluate(()=>__parenoDailyControl('once'));await hud.waitFor();
 assert.equal(await hud.locator('section').getAttribute('data-skin'),'ink');
 assert.equal(await hud.getByRole('combobox',{name:'Position'}).inputValue(),'top-right');
 await choosePosition('bottom-right');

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
  if(touch){await h.getByRole('button',{name:'Minimize toolbar',exact:true}).tap();await h.getByRole('button',{name:'Restore toolbar',exact:true}).waitFor();assert.equal((await h.locator('header').boundingBox()).width,56);await h.getByRole('button',{name:'Restore toolbar',exact:true}).tap();await h.getByRole('button',{name:'Expand',exact:true}).tap();await h.locator('#drawer').waitFor();await h.getByRole('button',{name:'Pause',exact:true}).tap();await p.waitForFunction(()=>__parenoDailyStatus.state==='page-paused')}
  deviceResults.push({viewportWidth:width,dpr,touch,activationMs,...metrics,toolbarWidth:metrics.width});await device.close();
 }
 await writeFile(out+'/devices.json',JSON.stringify({scope:'emulated devices, mocked storage, controlled article; activation is fixture wall time, not installed extension startup',deviceResults},null,2));
 console.log('HUD device metrics',JSON.stringify(deviceResults));
 console.log('P02 HUD layout: collapse, nine preset positions, arbitrary pointer drag, keyboard movement, responsive viewport containment, local layout persistence and document-local overrides passed.');
 console.log('P02 HUD fixture: explicit activation, no feed fallback, manual paragraph reading, pause/resume, restore, hide/reopen, site-off cleanup passed.');
}finally{await browser.close()}
