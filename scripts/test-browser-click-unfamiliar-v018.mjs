// Reader-bundle interaction regression: click an unannotated article word,
// choose "unfamiliar" in the local prompt, then see the saved gloss. The pages
// and dictionary are controlled local fixtures; this is not an accuracy claim.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';

const terms=['empirical','methodology','inference','hypothesis','validation','architecture','annotation','assumption','evaluate','evidence','strategy','perspective','framework','rationale','premise'];
const filler='The public library opens onto a shaded courtyard where visitors read and discuss the history of the city.';
const html='<!doctype html><meta charset="utf-8"><main><article id="reading">'+terms.map((term,i)=>'<p id="click-'+i+'">'+filler+' '+term+'.</p>').join('')+'</article></main>';
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(html)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch();
const report={schema:1,testedAt:new Date().toISOString(),scope:'controlled local article + mocked chrome.storage; real Chromium clicks, not live-site or language-quality evidence'};
try{
 const page=await browser.newPage();
 await page.goto(origin);
 const glossary=JSON.parse(await readFile('browser-extension/daily-glossary.json','utf8'));
 const raw=await readFile('browser-extension/daily-reader-bundle.js','utf8');
 await page.evaluate(({origin})=>{
  const listeners=[];const settings={parenoDailySites:[origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:10,unknownGrades:true}};
  const notify=patch=>{const changes={};for(const key of Object.keys(patch)){changes[key]={oldValue:settings[key],newValue:patch[key]};settings[key]=patch[key]}for(const fn of listeners)fn(changes,'local')};
  globalThis.chrome??={};
  Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{
   get:async keys=>{if(keys==null)return structuredClone(settings);if(Array.isArray(keys))return structuredClone(Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]])));return structuredClone(keys in settings?{[keys]:settings[keys]}:{})},
   set:async patch=>notify(patch),
   remove:async keys=>{const patch={};for(const key of [].concat(keys)){if(key in settings){patch[key]=undefined;delete settings[key]}}notify(patch)},
  },onChanged:{addListener:fn=>listeners.push(fn)}}});
  globalThis.__pilotSettings=()=>structuredClone(settings);
 },{origin});
 await page.addScriptTag({content:raw});
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus?.state==='annotated'&&globalThis.__parenoDailyStatus.annotations===10);
 const diag=await page.evaluate(()=>globalThis.__parenoDailyStatus);
 assert.equal(diag.eligibleNewTerms,15);assert.equal(diag.budgetReached,true);
 const mark='[data-pareno-daily-v051]';
 const marked=()=>page.locator('#reading '+mark).evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051')));
 const initial=await marked();assert.equal(initial.length,10);assert.equal(new Set(initial).size,10);
 // Choose a deterministic dictionary word outside the exhausted density budget.
 const target=terms.find(term=>!initial.includes(term));assert.ok(target,'an unannotated candidate is required');
 const targetGloss=glossary.entries.find(e=>e.term===target).gloss;
 assert.equal(await page.locator('#reading [data-pareno-daily-v051="'+target+'"]').count(),0);

 async function wordCenter(term){
  return page.evaluate(term=>{
   const root=document.querySelector('#reading');const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
   while(node=walker.nextNode()){
    if(node.parentElement?.closest('[data-pareno-daily-v051]'))continue;
    const at=node.data.toLowerCase().indexOf(term);if(at<0)continue;
    const range=document.createRange();range.setStart(node,at);range.setEnd(node,at+term.length);
    const rect=[...range.getClientRects()][0];if(!rect)continue;
    node.parentElement.scrollIntoView({block:'center'});
    const updated=[...range.getClientRects()][0]||rect;
    window.getSelection().removeAllRanges();
    return {x:updated.left+updated.width/2,y:updated.top+updated.height/2};
   }
   throw Error('No visible word range for '+term);
  },term);
 }

const point=await wordCenter(target);await page.mouse.click(point.x,point.y);
const prompt=page.getByRole('dialog',{name:'PARENO word check'});await prompt.waitFor();
await mkdir('artifacts/browser-click-unfamiliar',{recursive:true});await page.screenshot({path:'artifacts/browser-click-unfamiliar/word-check-prompt.png'});
 assert.equal((await prompt.textContent()).includes(targetGloss),false,'meaning must wait for the unfamiliar choice');
 assert.equal((await page.locator('#reading '+mark).count()),10);
 const unknown=prompt.getByRole('button',{name:'不认识，显示解释',exact:true});assert.equal(await unknown.count(),1);
 await unknown.click();
await page.waitForFunction(term=>[...document.querySelectorAll('[data-pareno-daily-v051]')].some(el=>el.getAttribute('data-pareno-daily-v051')===term),target);
const targetMark=page.locator('#reading [data-pareno-daily-v051="'+target+'"]');assert.equal(await targetMark.count(),1);
assert.equal((await marked()).length,10,'marking unfamiliar must still respect the density budget');
await page.screenshot({path:'artifacts/browser-click-unfamiliar/after-unfamiliar.png'});
 assert.ok((await targetMark.textContent()).includes(targetGloss),'the explanation must appear after marking unfamiliar');
 assert.equal(await page.getByRole('dialog',{name:'PARENO word check'}).count(),0);
 const saved=await page.evaluate(term=>Object.entries(globalThis.__pilotSettings()).filter(([k,v])=>k.startsWith('parenoDailyFeedbackV1:')&&k.endsWith(':'+term)&&v==='unfamiliar'),target);
 assert.equal(saved.length,1);
 // The new annotation remains a normal vocabulary dialog with the existing feedback state.
 await targetMark.click();
 const full=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await full.waitFor();
 assert.ok((await full.textContent()).includes(targetGloss));assert.ok((await full.textContent()).includes('Learning: unfamiliar'));
 await page.keyboard.press('Escape');await full.waitFor({state:'detached'});
 // Pause must restore the literal text, and resume must restore the unfamiliar mark.
 const sourceText=await page.locator('#reading').evaluate(el=>el.textContent);
 await page.evaluate(()=>globalThis.__parenoDailyControl('paused'));
 await page.waitForFunction(()=>globalThis.__parenoDailyStatus.state==='page-paused');
 assert.equal(await page.locator('#reading').evaluate(el=>el.textContent),sourceText.replace(/（[^）]*）/g,''));
 await page.evaluate(()=>globalThis.__parenoDailyControl('auto'));
 await targetMark.waitFor();assert.ok((await marked()).includes(target));
 // "Known" is still available in the same local prompt and suppresses the hint.
 const after=await marked();const knownTarget=terms.find(term=>!after.includes(term));assert.ok(knownTarget);
 const knownPoint=await wordCenter(knownTarget);await page.mouse.click(knownPoint.x,knownPoint.y);
 await prompt.waitFor();await prompt.getByRole('button',{name:'认识',exact:true}).click();
 await page.waitForFunction(term=>Object.entries(globalThis.__pilotSettings()).some(([k,v])=>k.startsWith('parenoDailyFeedbackV1:')&&k.endsWith(':'+term)&&v==='known'),knownTarget);
 assert.equal(await page.locator('#reading [data-pareno-daily-v051="'+knownTarget+'"]').count(),0);
 assert.equal(await page.getByRole('dialog',{name:'PARENO word check'}).count(),0);

 report.firstWord={word:target,gloss:targetGloss,beforeAnnotations:10,beforeAnnotated:false,clickedWithTrustedMouse:true,glossHiddenUntilChoice:true,afterMarked:true,savedFeedback:'unfamiliar',afterAnnotations:(await marked()).length,explanation:await targetMark.textContent(),pauseRestoredExact:true};
 report.knownWord={word:knownTarget,savedFeedback:'known',annotated:false};
 report.browserVersion=await browser.version();
 await writeFile('artifacts/browser-click-unfamiliar/report.json',JSON.stringify({status:'click-unfamiliar-fixture-passed',...report},null,2)+'\n');
 console.log(JSON.stringify({status:'click-unfamiliar-fixture-passed',...report},null,2));
}finally{await browser.close();await new Promise(r=>server.close(r))}
