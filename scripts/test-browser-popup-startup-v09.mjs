// Actual Popup HTML and JS, with controlled Chrome API delays on loopback.
// Not a measurement of a real toolbar click or Chrome process startup.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
const root=new URL('../browser-extension/',import.meta.url);
const files=new Set(['popup.html','popup.js','popup.css','design-tokens-v07.css','components-v07.css','icons-v07.svg','brand/icon-32.png','daily-site.mjs','shared/reading-policy-v05.mjs','reading.mjs','lookup.mjs','setup-guide.mjs','reading-diagnostic-v08.mjs','dictionary.json']);
let dictionaryRequests=0,releaseDictionary;
const dictionaryGate=new Promise(r=>{releaseDictionary=r});
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',json:'application/json'};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname.slice(1);
 if(!files.has(path)){res.writeHead(404);res.end();return}
 try{if(path==='dictionary.json'){dictionaryRequests++;await dictionaryGate}res.setHeader('Content-Type',types[path.split('.').at(-1)]);res.end(await readFile(new URL(path,root)))}catch{res.writeHead(500);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch();const page=await browser.newPage({viewport:{width:360,height:600}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const state={languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'B1',density:10,unknownGrades:true},parenoDailySites:[],parenoBrowserSetupV1:{schema:1,step:0,dismissed:false},selections:['one saved selection']};
  globalThis.__calls={scripts:0,saved:0};
  globalThis.chrome={runtime:{getURL:p=>new URL(p,location.href).href,getManifest:()=>({version:'0.9.0'})},tabs:{query:async()=>[{id:1,url:'https://example.org/article'}]},storage:{local:{get:async keys=>{if(keys==='selections')__calls.saved++;return Object.fromEntries((Array.isArray(keys)?keys:[keys]).map(k=>[k,state[k]]))},set:async v=>Object.assign(state,v),remove:async k=>{delete state[k]}}},scripting:{executeScript:async()=>{__calls.scripts++;return [{result:{term:'spatial perception',rect:{left:0,bottom:0,top:0}}}]}}};
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/popup.html');
 await page.waitForFunction(()=>performance.getEntriesByName('pareno-popup-preferences-ready').length===1&&performance.getEntriesByName('pareno-popup-site-ready').length===1);
 await page.locator('#setup-guide').waitFor();
 const layout=await page.evaluate(()=>({width:document.body.getBoundingClientRect().width,annotateBottom:document.querySelector('#annotate').getBoundingClientRect().bottom,guideTop:document.querySelector('#setup-guide').getBoundingClientRect().top,viewport:innerHeight}));
 assert.equal(layout.width,360);assert.ok(layout.annotateBottom<=layout.viewport,JSON.stringify(layout));assert.ok(layout.guideTop>=layout.annotateBottom,JSON.stringify(layout));
 assert.equal(await page.locator('#level').inputValue(),'B1');assert.equal(await page.locator('#density').inputValue(),'10');
 assert.equal(dictionaryRequests,0);assert.deepEqual(await page.evaluate(()=>__calls),{scripts:0,saved:0});
 await page.locator('#level').selectOption('A2');await page.getByText('Reading preferences saved locally.').waitFor();assert.equal(dictionaryRequests,0);
 await page.locator('#daily-check').click();await page.waitForFunction(()=>__calls.scripts===1);assert.equal(dictionaryRequests,0);
 await page.locator('#saved-selections summary').click();await page.getByText('one saved selection').waitFor();assert.equal(dictionaryRequests,0);
 await page.locator('#read').click();await page.getByText('Loading local lookup…').waitFor();
 assert.equal(await page.locator('#read').isDisabled(),true);releaseDictionary();
 await page.locator('#results .sense').first().waitFor();assert.match(await page.locator('#results').textContent(),/空间感知/);assert.equal(dictionaryRequests,1);
 await page.locator('#read').click();await page.getByText('Selection captured locally.').waitFor();assert.equal(dictionaryRequests,1);
 assert.deepEqual(errors,[]);
 const marks=await page.evaluate(()=>Object.fromEntries(performance.getEntriesByType('mark').map(x=>[x.name,Math.round(x.startTime)])));
 console.log(JSON.stringify({status:'popup-lazy-startup-fixture-passed',marksMs:marks,initialDictionaryRequests:0,initialPageProbes:0,initialSavedReads:0,dictionaryFetchesAfterTwoLookups:dictionaryRequests,limits:'Loopback UI with mocked APIs, not native toolbar click latency'}));
}finally{releaseDictionary();await browser?.close();await new Promise(r=>server.close(r))}
