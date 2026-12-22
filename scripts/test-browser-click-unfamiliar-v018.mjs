// Reader-bundle interaction regression: four-level manual feedback updates only
// the clicked word, inserts/removes its inline gloss in place, and never starts
// a whole-page scan. Controlled local article and mocked chrome.storage.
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
 await page.evaluate(()=>{globalThis.__initialStatus=globalThis.__parenoDailyStatus;globalThis.__initialMarkRefs=[...document.querySelectorAll('#reading [data-pareno-daily-v051]')]});
 const sameStatus=()=>page.evaluate(()=>globalThis.__initialStatus===globalThis.__parenoDailyStatus);
 const originalRefsConnected=()=>page.evaluate(()=>globalThis.__initialMarkRefs.every(el=>el.isConnected));
 const stateOf=term=>page.evaluate(term=>Object.entries(globalThis.__pilotSettings()).filter(([k])=>k.startsWith('parenoDailyFeedbackV1:')&&k.endsWith(':'+term)).map(([,v])=>v),term).then(rows=>rows[0]??null);
 const unannotated=()=>marked().then(current=>terms.filter(term=>!current.includes(term)));

 async function wordCenter(term){
  return page.evaluate(term=>{
   const root=document.querySelector('#reading');const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
   while(node=walker.nextNode()){
    if(node.parentElement?.closest('[data-pareno-daily-v051]'))continue;
    const at=node.data.toLowerCase().indexOf(term);if(at<0)continue;
    const range=document.createRange();range.setStart(node,at);range.setEnd(node,at+term.length);
    const first=[...range.getClientRects()][0];if(!first)continue;
    node.parentElement.scrollIntoView({block:'center'});
    const rect=[...range.getClientRects()][0]||first;window.getSelection().removeAllRanges();
    return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
   }
   throw Error('No visible word range for '+term);
  },term);
 }
 async function chooseUnannotated(term,label,state){
  const before=await marked();const point=await wordCenter(term);await page.mouse.click(point.x,point.y);
  const prompt=page.getByRole('dialog',{name:'PARENO word check'});await prompt.waitFor();
  assert.equal((await prompt.textContent()).includes(glossary.entries.find(e=>e.term===term).gloss),false,'gloss must wait for the choice');
  for(const name of ['不认识','比较模糊','感觉熟悉','认识'])assert.equal(await prompt.getByRole('button',{name,exact:true}).count(),1);
  await prompt.getByRole('button',{name:label,exact:true}).click();
  await page.waitForFunction(({term,state})=>Object.entries(globalThis.__pilotSettings()).some(([k,v])=>k.startsWith('parenoDailyFeedbackV1:')&&k.endsWith(':'+term)&&v===state),{term,state});
  await page.waitForTimeout(600);
  assert.equal(await sameStatus(),true,'choosing a level must not trigger a new scan');
  assert.equal(await originalRefsConnected(),true,'existing annotations must remain the same DOM nodes');
  assert.equal(await page.evaluate(()=>globalThis.__parenoDailyStatus.annotations),await page.locator('#reading '+mark).count());
  if(state==='known'){assert.equal((await marked()).includes(term),false,'known must not add an inline hint');assert.equal((await marked()).length,before.length)}
  else{assert.equal((await marked()).includes(term),true,label+' must add an inline hint');assert.equal((await marked()).length,before.length+1);const m=page.locator('#reading '+mark+'[data-pareno-daily-v051="'+term+'"]');assert.ok((await m.textContent()).startsWith('（'));assert.equal(await m.getAttribute('data-pareno-feedback'),state)}
  assert.equal(await stateOf(term),state);
 }

 const openUnannotated=await unannotated();assert.equal(openUnannotated.length,5);
 const [wordUnknown,wordUnsure,wordFamiliar,wordKnown]=openUnannotated;
 await chooseUnannotated(wordUnknown,'不认识','unfamiliar');
 await page.screenshot({path:'artifacts/browser-click-unfamiliar/after-unfamiliar.png'});
 await chooseUnannotated(wordUnsure,'比较模糊','unsure');
 await chooseUnannotated(wordFamiliar,'感觉熟悉','familiar');
 await chooseUnannotated(wordKnown,'认识','known');
 assert.equal((await marked()).length,13);
 report.firstPhrase={words:{unknown:wordUnknown,unsure:wordUnsure,familiar:wordFamiliar,known:wordKnown},annotationsBefore:10,annotationsAfterFourChoices:13,stateOrder:['unfamiliar','unsure','familiar','known'],unannotatedChoiceNoScan:true,inlineGlossAddedForFirstThree:true,knownChoiceNoInline:true};

 // Re-open the same marked word and move it through levels in place.
 const word=wordUnknown,gloss=glossary.entries.find(e=>e.term===word).gloss,target=page.locator('#reading '+mark+'[data-pareno-daily-v051="'+word+'"]');
 await target.click();let full=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await full.waitFor();assert.ok((await full.textContent()).includes('当前标记：不认识'));
 for(const [label,state] of [['比较模糊','unsure'],['感觉熟悉','familiar']]){
  await full.getByRole('button',{name:label,exact:true}).click();await page.waitForFunction(({term,state})=>Object.entries(globalThis.__pilotSettings()).some(([k,v])=>k.startsWith('parenoDailyFeedbackV1:')&&k.endsWith(':'+term)&&v===state),{term:word,state});
  await page.waitForTimeout(250);assert.equal(await target.count(),1);assert.ok((await target.textContent()).includes(gloss));assert.equal(await target.getAttribute('data-pareno-feedback'),state);assert.equal(await sameStatus(),true);await target.click();await full.waitFor();
 }
 await full.getByRole('button',{name:'认识',exact:true}).click();
 await page.waitForFunction(term=>![...document.querySelectorAll('#reading [data-pareno-daily-v051]')].some(el=>el.getAttribute('data-pareno-daily-v051')===term),word);
 await page.waitForTimeout(600);assert.equal(await sameStatus(),true);assert.equal(await originalRefsConnected(),true);assert.equal(await target.count(),0);assert.equal((await marked()).length,12);
 report.inPlaceTransitions={word,states:['unfamiliar','unsure','familiar','known'],glossAddedThenRemovedOnlyForWord:true,unchangedOtherMarks:true,noRescan:true};

 // Removing an already auto-annotated word by choosing known must not cause the
 // freed density slot to be refilled through a full page scan.
 const originalWord=initial[0],originalMark=page.locator('#reading '+mark+'[data-pareno-daily-v051="'+originalWord+'"]');
 await originalMark.click();full=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await full.waitFor();await full.getByRole('button',{name:'认识',exact:true}).click();
 await page.waitForFunction(term=>![...document.querySelectorAll('#reading [data-pareno-daily-v051]')].some(el=>el.getAttribute('data-pareno-daily-v051')===term),originalWord);
 await page.waitForTimeout(600);assert.equal(await sameStatus(),true);assert.equal(await originalMark.count(),0);assert.equal((await marked()).length,11);
 assert.equal(await stateOf(originalWord),'known');
 report.autoMarkToKnown={word:originalWord,removedOnlyThisHint:true,newHintsNotInjectedByFullScan:true,annotationsAfter:11,otherMarksStable:true};

 // An explicit control refresh still performs a full scan and honors feedback.
 await page.evaluate(()=>globalThis.__parenoDailyControl('once'));await page.waitForFunction(()=>globalThis.__parenoDailyStatus?.state==='annotated');
 assert.ok(!(await marked()).includes(wordUnknown));assert.ok(!(await marked()).includes(wordKnown));assert.ok(!(await marked()).includes(originalWord));
 report.explicitRefresh={honorsManualFeedback:true,annotations:(await marked()).length};
 report.browserVersion=await browser.version();
 await writeFile('artifacts/browser-click-unfamiliar/report.json',JSON.stringify({status:'manual-feedback-inplace-passed',...report},null,2)+'\n');
 console.log(JSON.stringify({status:'manual-feedback-inplace-passed',...report},null,2));
}finally{await browser.close();await new Promise(r=>server.close(r))}
