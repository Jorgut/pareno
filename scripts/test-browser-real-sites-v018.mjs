// V0.18 real-site compatibility observation. Public pages only; the test copy
// adds loopback-observation host permissions for exactly these origins so the
// native Chrome permission prompt is not exercised here. No remote markup or
// script is injected and no page text is written to the report.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {MULTILINGUAL_PINS} from '../browser-extension/multilingual-zh-v011.mjs';

const packPath=resolve(process.argv[2]),multiDir=process.argv[3]&&resolve(process.argv[3]);
const sites=[
 {id:'wikipedia-en',url:'https://en.wikipedia.org/wiki/Vocabulary',root:'main',kind:'en',lang:'en'},
 {id:'mdn-web',url:'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a',root:'main',kind:'en',lang:'en'},
 {id:'github-readme',url:'https://github.com/Jorgut/pareno/blob/feat/dictionary-v0.10-unified/README.md',root:'article',kind:'en',lang:'en'},
 {id:'substack-post',url:'https://drfeifei.substack.com/p/worldlabs-joining-amd',root:'article',kind:'en',lang:'en'},
 ...(multiDir?[
  {id:'wikipedia-ja',url:'https://ja.wikipedia.org/wiki/%E8%AA%AD%E6%9B%B8',root:'main',kind:'multi',lang:'ja'},
  {id:'wikipedia-ko',url:'https://ko.wikipedia.org/wiki/%EB%8F%85%EC%84%9C',root:'main',kind:'multi',lang:'ko'},
  {id:'wikipedia-ru',url:'https://ru.wikipedia.org/wiki/%D0%A7%D1%82%D0%B5%D0%BD%D0%B8%D0%B5',root:'main',kind:'multi',lang:'ru'},
  {id:'wikipedia-es',url:'https://es.wikipedia.org/wiki/Lectura',root:'main',kind:'multi',lang:'es'}
 ]:[])
];
const profile=await mkdtemp(join(tmpdir(),'pareno-real-sites-')),ext=join(profile,'extension');
let ctx,panel;const report={schema:1,scope:'Live public pages using actual unpacked MV3 build, local full research packs and registered content scripts; no native permission prompt, no account/login content, no remote markup/script injection',testedAt:new Date().toISOString(),browser:null,sites:[]};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,timeout=30000,step=200){const end=Date.now()+timeout;let last;for(;;){try{last=await fn();if(last)return last}catch{}if(Date.now()>end)throw Error('Timed out waiting for condition');await sleep(step)}}
async function browserStatus(tabId){return panel.evaluate(async id=>{const [r]=await chrome.scripting.executeScript({target:{tabId:id},func:()=>globalThis.__parenoDailyStatus});return r?.result||null},tabId)}
async function control(tabId,mode){return panel.evaluate(async({tabId,mode})=>{const [r]=await chrome.scripting.executeScript({target:{tabId},func:async m=>globalThis.__parenoDailyControl(m),args:[mode]});return r?.result||null},{tabId,mode})}
try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-extension'),ext,{recursive:true});
 const mf=join(ext,'manifest.json'),config=JSON.parse(await readFile(mf,'utf8'));
 config.host_permissions=[...new Set(sites.map(s=>new URL(s.url).origin+'/*'))];await writeFile(mf,JSON.stringify(config));
 ctx=await chromium.launchPersistentContext(profile,{channel:process.env.PARENO_CHROME_EXECUTABLE?undefined:'chromium',...(process.env.PARENO_CHROME_EXECUTABLE?{executablePath:process.env.PARENO_CHROME_EXECUTABLE}:{}),headless:process.env.PARENO_HEADLESS==='1',args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 report.browser=ctx.browser()?.version()||null;
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');const items=manager.locator('extensions-item');await items.first().waitFor({state:'attached'});let id;
 for(let i=0;i<50&&!id;i++){id=await items.evaluateAll((xs,name)=>xs.find(e=>e.data?.name===name)?.data?.id,config.name);if(!id)await manager.waitForTimeout(200)}assert.match(id||'',/^[a-p]{32}$/);
 panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/sidepanel.html');
 await panel.locator('#bilingual-dictionary summary').click();await panel.locator('#bilingual-files').setInputFiles(packPath);await panel.locator('#bilingual-install').click();
 await poll(async()=>{const s=await panel.evaluate(async()=>{const m=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return m.bilingualStatus()});return s?.count===80969},120000);
 console.log('Real-site setup: installed full local bilingual pack');
 if(multiDir){
  await panel.locator('#multilingual-zh-dictionary summary').click();
  for(const code of ['ja','ko','ru','es']){await panel.locator('#multi-zh-locale').selectOption(code);await panel.locator('#multi-zh-file').setInputFiles(join(multiDir,code+'.json'));await panel.locator('#multi-zh-install').click();await poll(async()=>{const n=await panel.evaluate(async code=>{const m=await import(chrome.runtime.getURL('multilingual-zh-v011.mjs'));return (await m.multilingualStatus(code))?.headwords||0},code);return n===MULTILINGUAL_PINS[code].headwords},120000)}
  await panel.evaluate(()=>chrome.storage.local.set({parenoMultiInlineV012:Object.fromEntries(['ja','ko','ru','es'].map(code=>[code,'preview']))}));
 }
 // Reset localized labels to one locale at a time in storage below.
 const originPatternSet=sites.map(s=>new URL(s.url).origin+'/*');
 await panel.evaluate(async({patterns,originPatternSet})=>{await chrome.storage.local.set({parenoDailySites:[],parenoRegionalDetectionV014:false,parenoContextualAssistV015:false,languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:30,unknownGrades:true},...Object.fromEntries(['ja','ko','ru','es'].map(code=>['parenoMultiInlineV012:'+code,'preview']))});await chrome.scripting.registerContentScripts([{id:'v018-real-site-observation',matches:patterns,js:['daily-reader-bundle.js'],runAt:'document_idle',persistAcrossSessions:true}])},{patterns:originPatternSet,originPatternSet});
 for(const site of sites){
  const origin=new URL(site.url).origin,page=await ctx.newPage();let result={id:site.id,url:site.url,kind:site.kind,sourceLang:site.lang};
  try{
   const response=await page.goto(site.url,{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});
   await page.bringToFront();
   const tabId=await poll(async()=>panel.evaluate(async prefix=>{const tabs=await chrome.tabs.query({});return tabs.find(t=>t.url?.startsWith(prefix))?.id||null},new URL(site.url).origin),15000);
 const original=await page.evaluate(({root,lang})=>{const r=document.querySelector(root),a=document.documentElement;return {text:r?.textContent||null,title:document.title,docLang:a.lang,htmlLength:document.documentElement.outerHTML.length,lang}},site);
   result.title=original.title;result.docLang=original.docLang;result.finalURL=page.url();result.httpStatus=response?.status?.()??null;
   if(!original.text||original.text.length<=400)await page.screenshot({path:'artifacts/browser-v018-real-sites/'+site.id+'-failed.png'}).catch(()=>{});
   assert.ok(original.text&&original.text.length>400,site.id+' readable root text');
   assert.equal(await page.locator('[data-pareno-daily-v051],[data-pareno-multi-inline]').count(),0,'no annotations before site enable');
   await panel.evaluate(origin=>chrome.storage.local.set({parenoDailySites:[origin]}),origin);
   const status=await poll(async()=>{const s=await browserStatus(tabId);return s&&!['starting','site-off'].includes(s.state)?s:null},40000);
   result.originalRootChars=original.text.length;result.status={state:status.state,annotations:status.annotations,scannedChars:status.scannedChars,sourceLanguage:status.sourceLanguage,sourceLanguageBasis:status.sourceLanguageBasis,gradeFramework:status.gradeFramework,gradePreference:status.gradePreference,rootKind:status.rootKind,dictionaryEntries:status.dictionaryEntries,unifiedInstalled:status.unifiedInstalled,multiInline:status.multiInline||null};result.selector=site.kind==='multi'?'[data-pareno-multi-inline]':'[data-pareno-daily-v051]';
   const marks=page.locator(result.selector);const count=await marks.count();result.annotations=count;assert.ok(count>0,site.id+' should show local hints; state='+status.state);
   const unique=await marks.evaluateAll(xs=>new Set(xs.map(x=>x.getAttribute('data-pareno-daily-v051'))).size);result.uniqueTerms=unique;assert.equal(unique,count,'no duplicate headword marks');
   result.excludedMarks=await page.evaluate(sel=>document.querySelectorAll('nav '+sel+',aside '+sel+',header '+sel+',footer '+sel+',a '+sel+',button '+sel+',textarea '+sel+',[contenteditable=true] '+sel).length,result.selector);assert.equal(result.excludedMarks,0);
   const box=await page.locator('[data-pareno-hud-v09] header').boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=await page.evaluate(()=>innerWidth)&&box.y+box.height<=await page.evaluate(()=>innerHeight),'HUD must be reachable');
   await mkdir('artifacts/browser-v018-real-sites',{recursive:true});await page.screenshot({path:'artifacts/browser-v018-real-sites/'+site.id+'.png'});
   await control(tabId,'paused');await page.waitForFunction(sel=>document.querySelectorAll(sel).length===0,result.selector,{timeout:20000});
   const restored=await page.evaluate(root=>document.querySelector(root)?.textContent||null,site.root);result.restoreEqual=restored===original.text;assert.equal(restored,original.text,'pause must restore exact article text');
   await control(tabId,'auto');await page.waitForFunction(sel=>document.querySelectorAll(sel).length>0,result.selector,{timeout:30000});
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(sel=>document.querySelectorAll(sel).length>0,result.selector,{timeout:30000});
   const afterReload=await browserStatus(tabId);result.reload={state:afterReload.state,annotations:await page.locator(result.selector).count()};assert.ok(result.reload.annotations>0,'annotations persist after reload');
   result.scroll=[];for(const f of [.25,.75]){await page.evaluate(f=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*f),f);const b=await page.locator('[data-pareno-hud-v09] header').boundingBox();const ok=b&&b.x>=0&&b.y>=0&&b.x+b.width<=await page.evaluate(()=>innerWidth)&&b.y+b.height<=await page.evaluate(()=>innerHeight);result.scroll.push({fraction:f,hudReachable:Boolean(ok)});assert.ok(ok,site.id+' HUD reachable after scroll')}
   await panel.evaluate(()=>chrome.storage.local.set({parenoDailySites:[]}));await sleep(300);
   report.sites.push(result);console.log('REAL SITE PASS',site.id,JSON.stringify(result.status),'marks',count,'unique',unique,'restore',result.restoreEqual,'reload',result.reload.annotations);
  }catch(e){result.error=e.message.split('\n')[0];report.sites.push(result);console.error('REAL SITE FAIL',site.id,result.error,JSON.stringify({title:result.title,finalURL:result.finalURL,httpStatus:result.httpStatus}))}
  finally{await page.close()}
 }
 await mkdir('artifacts/browser-v018-real-sites',{recursive:true});await writeFile('artifacts/browser-v018-real-sites/report.json',JSON.stringify(report,null,2)+'\n');
 console.log('REAL SITE REPORT',JSON.stringify({sites:report.sites.map(s=>({id:s.id,ok:!s.error,annotations:s.annotations,state:s.status?.state,restore:s.restoreEqual,reload:s.reload?.annotations,error:s.error}))}));
 const failed=report.sites.filter(s=>s.error);if(failed.length)throw Error('Real sites failed: '+failed.map(x=>x.id).join(', '));
}finally{await ctx?.close().catch(()=>{});await rm(profile,{recursive:true,force:true})}
