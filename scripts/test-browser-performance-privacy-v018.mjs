// V0.18 local performance/privacy audit in the installed headful Chrome.
// The article is original synthetic text on an intercepted loopback-style HTTPS
// URL; the full local 80,969-entry pack is installed. Only aggregate timing,
// node/heap counts and storage-key metadata are written to the report.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';

const packPath=resolve(process.argv[2]),outDir=resolve(process.env.PARENO_AUDIT_OUT||'artifacts/browser-v018-audit');
const profile=await mkdtemp(join(tmpdir(),'pareno-v018-audit-')),ext=join(profile,'extension');
const sentinel='PARENO_V018_PRIVATE_SENTINEL_9f42d7c1';
const url='https://example.org/v018-long',origin=new URL(url).origin,pattern=origin+'/*';
const fill=i=>`<p>Chapter ${i}. The public library opens onto a shaded courtyard where visitors read and discuss the history of the city. ${i===0?sentinel+' ':' '}${i===0?'Empirical methodology and inference. ':''}${i%7===0?'Research evidence and interpretation support robust decisions. ':''}</p>`;
const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>V0.18 synthetic long article</title><article>'+Array.from({length:360},(_,i)=>fill(i)).join('')+'</article></html>';
const report={schema:1,scope:'Installed headful Google Chrome, fresh temporary profile, original synthetic 360-paragraph article, actual MV3 content script and 80,969-entry local pack; timing is one local run, not a benchmark guarantee',startedAt:new Date().toISOString(),browser:null,headless:false,launchChannel:'chrome',fixture:{paragraphs:360,characters:html.length,sentinelPresent:true},privacy:{}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function poll(fn,timeout=30000,step=150){const end=Date.now()+timeout;let last;for(;;){try{last=await fn();if(last)return last}catch{}if(Date.now()>end)throw Error('Timed out waiting for condition');await sleep(step)}}
let ctx,panel,recording=false,privacyRequests=[];
try{
 await mkdir(outDir,{recursive:true});
 await cp(resolve('browser-extension'),ext,{recursive:true});
 const mf=join(ext,'manifest.json'),config=JSON.parse(await readFile(mf,'utf8'));config.host_permissions=[pattern];await writeFile(mf,JSON.stringify(config));
 ctx=await chromium.launchPersistentContext(join(profile,'chrome-profile'),{channel:'chrome',headless:false,viewport:{width:1280,height:900},ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']});
 const browser=ctx.browser(),cdp=await browser.newBrowserCDPSession(),version=await cdp.send('Browser.getVersion');report.browser={product:version.product,userAgent:version.userAgent,channel:'chrome',headless:false};
 await ctx.route(url,r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}));
 ctx.on('request',r=>{if(recording)privacyRequests.push({method:r.method(),url:r.url(),hasSentinel:r.url().includes(sentinel)||Boolean(r.postData()?.includes(sentinel))})});
 const loaded=await cdp.send('Extensions.loadUnpacked',{path:ext});
 panel=await ctx.newPage();await panel.goto('chrome-extension://'+loaded.id+'/sidepanel.html');
 await panel.locator('#bilingual-dictionary summary').click();await panel.locator('#bilingual-files').setInputFiles(packPath);await panel.locator('#bilingual-install').click();
 await poll(async()=>{const n=await panel.evaluate(async()=>{const m=await import(chrome.runtime.getURL('bilingual-store-v010.mjs'));return (await m.bilingualStatus())?.count||0});return n===80969},120000);
 await panel.evaluate(async({pattern})=>{await chrome.scripting.registerContentScripts([{id:'v018-perf-privacy',matches:[pattern],js:['daily-reader-bundle.js'],runAt:'document_idle',persistAcrossSessions:true}]);await chrome.storage.local.set({parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:30,unknownGrades:true}})},{pattern});
 const page=await ctx.newPage();await page.goto(url,{waitUntil:'domcontentloaded'});await page.bringToFront();
 const tabId=await poll(async()=>panel.evaluate(async prefix=>{const tabs=await chrome.tabs.query({});return tabs.find(t=>t.url?.startsWith(prefix))?.id||null},origin),15000);
 const pageCdp=await ctx.newCDPSession(page);await pageCdp.send('Runtime.enable');
 const gc=async()=>{await pageCdp.send('HeapProfiler.collectGarbage')};
 const mem=async()=>{await gc();const h=await pageCdp.send('Runtime.getHeapUsage'),d=await pageCdp.send('Memory.getDOMCounters');return {heapUsed:h.usedSize,heapTotal:h.totalSize,domNodes:d.nodes,documents:d.documents,jsEventListeners:d.jsEventListeners}};
 const getStatus=async()=>panel.evaluate(async id=>{const [r]=await chrome.scripting.executeScript({target:{tabId:id},func:()=>globalThis.__parenoDailyStatus});return r?.result||null},tabId);
 const control=async mode=>panel.evaluate(async({tabId,mode})=>{const [r]=await chrome.scripting.executeScript({target:{tabId},func:async m=>globalThis.__parenoDailyControl(m),args:[mode]});return r?.result||null},{tabId,mode});
 const original=await page.evaluate(()=>document.querySelector('article').textContent),before=await mem();report.memory={before,scans:[],pauses:[]};
 assert.ok(original.includes(sentinel));assert.equal(await page.locator('[data-pareno-daily-v051]').count(),0);
 await sleep(400);privacyRequests=[];recording=true;
 const t0=performance.now();await panel.evaluate(origin=>chrome.storage.local.set({parenoDailySites:[origin]}),origin);
 const first=await poll(async()=>{const s=await getStatus();return s?.state==='annotated'&&Number.isFinite(s.scanMs)?s:null},30000,100);const enabledWallMs=performance.now()-t0;
 report.first={state:first.state,annotations:first.annotations,scannedChars:first.scannedChars,dictionaryEntries:first.dictionaryEntries,scanMs:first.scanMs,enableToStatusMs:enabledWallMs};
 report.memory.scans.push({iteration:0,scanMs:first.scanMs,annotations:first.annotations,...await mem()});
 for(let i=1;i<=8;i++){
  await control('paused');await page.waitForFunction(()=>!document.querySelector('[data-pareno-daily-v051]'));assert.equal(await page.evaluate(()=>document.querySelector('article').textContent),original);
  report.memory.pauses.push({iteration:i,...await mem()});
  const t=performance.now(),s=await control('auto'),wall=performance.now()-t;
  await page.waitForFunction(()=>document.querySelectorAll('[data-pareno-daily-v051]').length>0);
  report.memory.scans.push({iteration:i,wallMs:wall,scanMs:s.scanMs,annotations:s.annotations,...await mem()});
 }
 await control('paused');await page.waitForFunction(()=>!document.querySelector('[data-pareno-daily-v051]'));report.memory.pauses.push({iteration:9,...await mem()});
 recording=false;await sleep(200);
 const times=report.memory.scans.map(x=>x.scanMs).sort((a,b)=>a-b),pct=(arr,p)=>arr[Math.max(0,Math.ceil(arr.length*p)-1)];
 report.timing={samples:times,p50Ms:pct(times,.5),p95Ms:pct(times,.95),maxMs:times.at(-1),note:'content-script scanMs excludes inter-process round trip; wallMs includes one executeScript round trip'};
 report.privacy.requestsDuringScan=privacyRequests;report.privacy.anyRequestDuringScan=privacyRequests.length>0;report.privacy.sentinelInRequests=privacyRequests.some(x=>x.hasSentinel);
 const storage=await panel.evaluate(async()=>{const all=await chrome.storage.local.get(null);return {keys:Object.keys(all).sort(),serialized:JSON.stringify(all)}});
 report.privacy.storageKeys=storage.keys;report.privacy.sentinelInExtensionStorage=storage.serialized.includes(sentinel);report.privacy.storageSerializedChars=storage.serialized.length;
 report.privacy.manifestPermissions=config.permissions;report.privacy.manifestHostPermissions=config.host_permissions;report.privacy.manifestOptionalHostPermissions=config.optional_host_permissions;report.privacy.note='temporary test copy adds one host_permissions pattern; repository manifest is audited separately';
 assert.equal(report.privacy.sentinelInExtensionStorage,false);assert.equal(report.privacy.sentinelInRequests,false);assert.equal(report.privacy.anyRequestDuringScan,false,'scan must not issue browser network requests');
 await panel.evaluate(()=>chrome.storage.local.set({parenoDailySites:[]}));await page.waitForFunction(()=>!document.querySelector('[data-pareno-hud-v09]')&&!document.querySelector('[data-pareno-daily-v051]'));await sleep(1000);report.memory.afterSiteOff=await mem();
 assert.equal(new Set(report.memory.scans.map(x=>x.domNodes)).size,1,'annotation cycles must not accumulate DOM nodes');assert.equal(new Set(report.memory.pauses.map(x=>x.domNodes)).size,1,'pause cycles must not accumulate DOM nodes');assert.equal(report.memory.afterSiteOff.domNodes,report.memory.before.domNodes,'site-off cleanup must remove reader DOM additions');
 report.finishedAt=new Date().toISOString();await writeFile(join(outDir,'performance-privacy-v018.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{await ctx?.close().catch(()=>{});await rm(profile,{recursive:true,force:true})}
