// V0.18 installed macOS Google Chrome check. This launches the actual
// /Applications Chrome binary (channel: chrome), headful, with a fresh temporary
// profile. It uses Chrome's test-only CDP Extensions.loadUnpacked command to
// install an unpacked research copy; no user profile, product setting or
// published build is modified. Native host-permission prompts are not exercised.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';

const packPath=resolve(process.argv[2]),outDir=resolve(process.env.PARENO_MACOS_OUT||'artifacts/macos-chrome-v018');
const target='https://en.wikipedia.org/wiki/Vocabulary',origin=new URL(target).origin,pattern=origin+'/*',mark='[data-pareno-daily-v051]';
const profile=await mkdtemp(join(tmpdir(),'pareno-macos-chrome-v018-')),ext=join(profile,'extension');
await mkdir(outDir,{recursive:true});
const report={schema:1,scope:'Actual installed Google Chrome, headful, fresh profile, real public-page rendering and trusted HUD interactions; temporary per-origin test manifest grant, native permission prompt not exercised',platform:process.platform,arch:process.arch,startedAt:new Date().toISOString(),headless:false,launchChannel:'chrome',extensionLoader:'CDP Extensions.loadUnpacked (test-only --enable-unsafe-extension-debugging)'};
let ctx,panel;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,timeout=30000,step=200){const end=Date.now()+timeout;let last;for(;;){try{last=await fn();if(last)return last}catch{}if(Date.now()>end)throw Error('Timed out waiting for condition');await sleep(step)}}
async function status(tabId){return panel.evaluate(async id=>{const [r]=await chrome.scripting.executeScript({target:{tabId:id},func:()=>globalThis.__parenoDailyStatus});return r?.result||null},tabId)}
async function hudPrefs(){return panel.evaluate(async()=> (await chrome.storage.local.get('parenoHUDPreferencesV1')).parenoHUDPreferencesV1||null)}
try{
 await cp(resolve('browser-extension'),ext,{recursive:true});
 const mf=join(ext,'manifest.json'),config=JSON.parse(await readFile(mf,'utf8'));config.host_permissions=[pattern];await writeFile(mf,JSON.stringify(config));
 ctx=await chromium.launchPersistentContext(join(profile,'chrome-profile'),{channel:'chrome',headless:false,viewport:{width:1280,height:900},ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']});
 const browser=ctx.browser();const cdp=await browser.newBrowserCDPSession();const version=await cdp.send('Browser.getVersion');report.chromeProduct=version.product;report.chromeUserAgent=version.userAgent;
 const loaded=await cdp.send('Extensions.loadUnpacked',{path:ext});const id=loaded.id;assert.match(id||'',/^[a-p]{32}$/);report.extensionId=id;
 const panelPage=await ctx.newPage();panel=panelPage;await panel.goto('chrome-extension://'+id+'/sidepanel.html');
 await panel.locator('#bilingual-dictionary summary').click();await panel.locator('#bilingual-files').setInputFiles(packPath);await panel.locator('#bilingual-install').click();
 await poll(async()=>{const n=await panel.evaluate(async()=>{const m=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return (await m.bilingualStatus())?.count||0});return n===80969},120000);
 await panel.evaluate(async({pattern})=>{await chrome.scripting.registerContentScripts([{id:'v018-macos-real',matches:[pattern],js:['daily-reader-bundle.js'],runAt:'document_idle',persistAcrossSessions:true}]);await chrome.storage.local.set({parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:30,unknownGrades:true}})},{pattern});
 const page=await ctx.newPage();await page.goto(target,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});await page.bringToFront();
 const info=await page.evaluate(()=>({dpr:devicePixelRatio,screen:[screen.width,screen.height],inner:[innerWidth,innerHeight],title:document.title,lang:document.documentElement.lang}));report.display=info;
 const tabId=await poll(async()=>panel.evaluate(async prefix=>{const tabs=await chrome.tabs.query({});return tabs.find(t=>t.url?.startsWith(prefix))?.id||null},origin),15000);
 const original=await page.evaluate(()=>document.querySelector('main')?.textContent||null);assert.ok(original&&original.length>1000);assert.equal(await page.locator(mark).count(),0);
 await panel.evaluate(origin=>chrome.storage.local.set({parenoDailySites:[origin]}),origin);
 const first=await poll(async()=>{const s=await status(tabId);return s&&!['starting','site-off'].includes(s.state)?s:null},40000);
 report.firstStatus={state:first.state,annotations:first.annotations,scannedChars:first.scannedChars,sourceLanguage:first.sourceLanguage,basis:first.sourceLanguageBasis,rootKind:first.rootKind,dictionaryEntries:first.dictionaryEntries};
 assert.equal(first.state,'annotated');assert.ok(first.annotations>0);const count=await page.locator(mark).count();assert.equal(count,first.annotations);
 const hud=page.locator('[data-pareno-hud-v09]');await hud.waitFor();
 // Trusted click pause/resume and exact text restoration in the actual window.
 await hud.getByRole('button',{name:'Pause',exact:true}).click();await page.waitForFunction(m=>document.querySelectorAll(m).length===0,mark);assert.equal(await page.evaluate(()=>document.querySelector('main').textContent),original);
 await hud.getByRole('button',{name:'Resume',exact:true}).click();await page.waitForFunction(m=>document.querySelectorAll(m).length>0,mark);report.pauseRestore=true;
 await hud.getByRole('button',{name:'Expand',exact:true}).click();await hud.locator('#drawer').waitFor();
 const theme=hud.getByRole('combobox',{name:'Theme'});await theme.focus();await page.keyboard.press('i');await poll(async()=> (await hud.locator('section').getAttribute('data-skin'))==='ink',5000,100);assert.equal((await hudPrefs())?.skin,'ink');
 const density=hud.getByRole('combobox',{name:'Density'});await density.focus();await page.keyboard.press('l');await page.waitForFunction(m=>document.querySelectorAll(m).length===10,mark,{timeout:15000});report.lowDensityMarks=await page.locator(mark).count();
 await page.waitForTimeout(1100);await density.focus();await page.keyboard.press('d');await page.waitForFunction(m=>document.querySelectorAll(m).length>10,mark,{timeout:15000});
 await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).click();await hud.getByRole('button',{name:'Restore toolbar',exact:true}).waitFor();const mini=await hud.locator('header').boundingBox();assert.ok(mini&&Math.abs(mini.width-38)<1);report.minimizedWidth=mini.width;await page.screenshot({path:join(outDir,'macos-chrome-minimized.png')});
 await hud.getByRole('button',{name:'Restore toolbar',exact:true}).click();await hud.getByRole('button',{name:'Minimize toolbar',exact:true}).waitFor();
 const movedBefore=await hud.locator('header').boundingBox(),brandBox=await hud.locator('strong').boundingBox();await page.mouse.move(brandBox.x+brandBox.width/2,brandBox.y+brandBox.height/2);await page.mouse.down();await page.mouse.move(brandBox.x+brandBox.width/2-160,brandBox.y+brandBox.height/2-110,{steps:12});await page.mouse.up();
 await poll(async()=> (await hudPrefs())?.corner==='free',5000,100);const moved=await hud.locator('header').boundingBox();assert.ok(Math.abs(moved.x-(movedBefore.x-160))<2&&Math.abs(moved.y-(movedBefore.y-110))<2);report.dragDelta={dx:Math.round(moved.x-movedBefore.x),dy:Math.round(moved.y-movedBefore.y)};
 await page.evaluate(()=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.5));await sleep(200);const scrolled=await hud.locator('header').boundingBox();report.hudReachableAfterScroll=Boolean(scrolled&&scrolled.x>=0&&scrolled.y>=0&&scrolled.x+scrolled.width<=1280&&scrolled.y+scrolled.height<=900);assert.ok(report.hudReachableAfterScroll);await page.screenshot({path:join(outDir,'macos-chrome-scrolled.png')});
 await page.reload({waitUntil:'domcontentloaded'});await hud.waitFor();await page.waitForFunction(m=>document.querySelectorAll(m).length>0,mark,{timeout:30000});
 assert.equal(await hud.locator('section').getAttribute('data-skin'),'ink');const restored=await page.locator(mark).count();assert.ok(restored>0);const after=await hud.locator('header').boundingBox();assert.ok(Math.abs(after.x-moved.x)<2&&Math.abs(after.y-moved.y)<2,'saved free HUD position survives real reload');report.reload={annotations:restored,skin:await hud.locator('section').getAttribute('data-skin'),positionPreserved:true};
 report.hudPreferencesAfterReload=await hudPrefs();report.passed=true;report.finishedAt=new Date().toISOString();await mkdir(outDir,{recursive:true});await page.screenshot({path:join(outDir,'macos-chrome-reloaded.png')});await writeFile(join(outDir,'macos-chrome-v018.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
}catch(e){report.error=e.message.split('\n').slice(0,4).join(' | ');await mkdir(outDir,{recursive:true}).catch(()=>{});await writeFile(join(outDir,'macos-chrome-v018.failure.json'),JSON.stringify(report,null,2)+'\n').catch(()=>{});throw e}
finally{await ctx?.close().catch(()=>{});await rm(profile,{recursive:true,force:true})}
