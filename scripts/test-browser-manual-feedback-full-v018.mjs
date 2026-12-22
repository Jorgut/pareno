// Full embedded-dictionary acceptance for the exact user examples: now, hand,
// magnificent. Real installed WXT extension, real chrome.storage, trusted mouse
// clicks. unknownGrades=false keeps the article deliberately unannotated first.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdtemp,rm,writeFile,cp,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';

const profile=await mkdtemp(join(tmpdir(),'pareno-full-click-')),ext=join(profile,'extension');
let ctx,server;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-wxt/.output/chrome-mv3'),ext,{recursive:true});
 const mf=join(ext,'manifest.json'),config=JSON.parse(await readFile(mf,'utf8'));
 config.host_permissions=['http://127.0.0.1/*'];await writeFile(mf,JSON.stringify(config));
 server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><main><article id="full-click"><p>We should act now. Raise your hand. This is a magnificent idea.</p></article></main>')});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 ctx=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');
 const id=await manager.evaluate(async name=>{for(let i=0;i<100;i++){const list=document.querySelector('extensions-manager')?.shadowRoot?.querySelector('extensions-item-list');const item=[...(list?.shadowRoot?.querySelectorAll('extensions-item')||[])].find(x=>x.data?.name===name);if(item?.data?.id)return item.data.id;await new Promise(r=>setTimeout(r,100))}return null},config.name);assert.match(id,/^[a-p]{32}$/);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/sidepanel.html');
 await panel.evaluate(async origin=>chrome.storage.local.set({parenoDailySites:[origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:30,unknownGrades:false}}),origin);
 const page=await ctx.newPage();await page.goto(origin);await ctx.setOffline(true);
 const tab=await panel.evaluate(async origin=>(await chrome.tabs.query({})).find(t=>t.url?.startsWith(origin))?.id,origin);assert.ok(tab);
 await panel.evaluate(tab=>chrome.scripting.executeScript({target:{tabId:tab},files:['daily-reader-bundle.js']}),tab);
 const readStatus=()=>panel.evaluate(async tabId=>(await chrome.scripting.executeScript({target:{tabId},func:()=>globalThis.__parenoDailyStatus}))[0].result,tab);
 const setBaseline=()=>panel.evaluate(async tabId=>chrome.scripting.executeScript({target:{tabId},func:()=>{globalThis.__fullClickStatus=globalThis.__parenoDailyStatus}}),tab);
 const stable=()=>panel.evaluate(async tabId=>(await chrome.scripting.executeScript({target:{tabId},func:()=>globalThis.__fullClickStatus===globalThis.__parenoDailyStatus}))[0].result,tab);
 const waitUntil=async(fn,label)=>{const deadline=Date.now()+15000;while(Date.now()<deadline){if(await fn())return;await sleep(100)}throw Error('Timed out: '+label)};
 let initial=null;await waitUntil(async()=>{const s=await readStatus();if(s&&s.annotations===0&&['no-matches','no-readable-text'].includes(s.state)){initial=s;return true}return false},'initial no-matches').catch(async e=>{console.log('INITIAL STATUS',await readStatus());throw e});
 assert.equal(initial.dictionaryEntries,80969);
 await setBaseline();
 await mkdir('artifacts/browser-click-unfamiliar',{recursive:true});

 async function pointFor(term){
  return page.evaluate(term=>{const w=document.createTreeWalker(document.querySelector('#full-click'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const at=n.data.indexOf(term);if(at<0)continue;const r=document.createRange();r.setStart(n,at);r.setEnd(n,at+term.length);const rect=[...r.getClientRects()][0];if(!rect)continue;window.getSelection().removeAllRanges();return{x:rect.left+rect.width/2,y:rect.top+rect.height/2}}throw Error('Missing '+term)},term);
 }
 async function openWord(term){
  const p=await pointFor(term);await page.mouse.click(p.x,p.y);const prompt=page.getByRole('dialog',{name:'PARENO word check'});await prompt.waitFor();
  assert.ok((await prompt.textContent()).includes(term));for(const label of ['不认识','比较模糊','感觉熟悉','认识'])assert.equal(await prompt.getByRole('button',{name:label,exact:true}).count(),1);
  return prompt;
 }
 const stateOf=term=>panel.evaluate(async term=>Object.entries(await chrome.storage.local.get(null)).filter(([k,v])=>k.startsWith('parenoDailyFeedbackV1:')&&k.endsWith(':'+term)).map(([,v])=>v),term).then(rows=>rows[0]??null);

 for(const word of ['now','hand']){
  const prompt=await openWord(word);await prompt.getByRole('button',{name:'认识',exact:true}).click();
  await waitUntil(async()=>(await stateOf(word))==='known','state '+word);
  await sleep(500);assert.equal(await stable(),true);assert.equal(await page.locator('#full-click [data-pareno-daily-v051="'+word+'"]').count(),0);
 }
 const prompt=await openWord('magnificent');assert.equal((await prompt.textContent()).includes('壮丽'),false);
 await prompt.getByRole('button',{name:'不认识',exact:true}).click();
 await page.waitForFunction(()=>document.querySelectorAll('#full-click [data-pareno-daily-v051="magnificent"]').length===1);
 const mark=page.locator('#full-click [data-pareno-daily-v051="magnificent"]');const text=await mark.textContent();assert.match(text,/[\u4e00-\u9fff]/);assert.equal(await stateOf('magnificent'),'unfamiliar');assert.equal(await stable(),true);assert.equal((await readStatus()).annotations,1);
 await page.screenshot({path:'artifacts/browser-click-unfamiliar/full-dictionary-magnificent.png'});
 await mark.click();const full=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await full.waitFor();await full.getByRole('button',{name:'认识',exact:true}).click();await mark.waitFor({state:'detached'});
 await waitUntil(async()=>(await stateOf('magnificent'))==='known','magnificent known');await sleep(500);assert.equal(await stable(),true);assert.equal(await page.locator('#full-click [data-pareno-daily-v051]').count(),0);
 const report={schema:1,testedAt:new Date().toISOString(),browserVersion:ctx.browser()?.version(),dictionaryForms:80969,initialAnnotations:0,unknownGrades:false,words:{now:'known',hand:'known',magnificent:'unfamiliar -> known'},inline:text,noRescan:true,statusIdentityStable:true,noOtherMarks:true};
 await writeFile('artifacts/browser-click-unfamiliar/full-dictionary-report.json',JSON.stringify(report,null,2));
 console.log('Full dictionary manual feedback',JSON.stringify(report));
}finally{await ctx?.close();if(server)await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true})}
