// Controlled original general reading examples, not independent language quality.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const edition='0.9.0-general-draft-1';
const source=await readFile('browser-extension/daily-reader.js','utf8');
const glossary=JSON.parse(await readFile('browser-extension/daily-glossary.json','utf8'));
const current=await readFile('browser-extension/daily-reader-bundle.js','utf8');
assert.equal(current,'globalThis.__parenoDailyGlossary='+JSON.stringify(glossary)+';\n'+source);
const old={...glossary,entries:glossary.entries.filter(e=>e.sourceVersion!==edition)};
assert.equal(old.entries.length,256);
const baseline='globalThis.__parenoDailyGlossary='+JSON.stringify(old)+';\n'+source;
const cases=[
 {text:'A consistent routine helps build confidence. Small setbacks need patience and a sense of purpose.',expected:['routine','confidence','patience','purpose']},
 {text:'The newsletter gives its audience a fresh perspective on personal growth and decision-making.',expected:['newsletter','audience','perspective','personal growth','decision-making']},
 {text:'A meaningful commitment calls for empathy, boundaries and a willingness to reconsider.',expected:['meaningful','commitment','empathy','boundaries','reconsider']},
 {text:'A venture needs a realistic budget, a clear objective and credible feedback.',expected:['venture','budget','objective','credible','feedback']}
];
const browser=await chromium.launch();
const report=[];
try{
 for(const c of cases){
  const counts={};
  for(const [kind,bundle] of [['baseline',baseline],['expanded',current]]){
   const context=await browser.newContext({viewport:{width:1024,height:768},serviceWorkers:'block'});
   try{
    await context.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><main><div id="note"><p id="body"></p></div><aside><p>motivation</p></aside><form><textarea>purpose</textarea></form></main>'}));
    const page=await context.newPage();await page.goto('https://substack.com/note/c-fixture');
    await page.evaluate(text=>{
     document.querySelector('#body').textContent=text;
     const settings={parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{density:60,unknownGrades:true}};
     globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]]))},onChanged:{addListener(){}}}});
    },c.text);
    await page.addScriptTag({content:bundle});await page.waitForFunction(()=>__parenoDailyStatus.state==='site-off');
    await page.evaluate(()=>__parenoDailyControl('once'));
    await page.evaluate(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#body'));const s=getSelection();s.removeAllRanges();s.addRange(r)});
    const hud=page.locator('[data-pareno-hud-v09]');
    const expand=hud.getByRole('button',{name:'Expand',exact:true});if(await expand.isVisible().catch(()=>false))await expand.click();
    await hud.getByRole('button',{name:'Read selection'}).click();
    await page.waitForFunction(()=>__parenoDailyStatus.rootKind==='manual-region'&&['annotated','no-matches'].includes(__parenoDailyStatus.state));
    const marks=await page.locator('#body [data-pareno-daily-v051]').evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051')));
    if(kind==='expanded')for(const term of c.expected)assert.ok(marks.includes(term),term+' missing');
    assert.equal(await page.locator('aside [data-pareno-daily-v051],form [data-pareno-daily-v051]').count(),0);
    counts[kind]=marks.length;
    await hud.getByRole('button',{name:'Pause',exact:true}).click();await hud.getByText('Reading paused · original text').waitFor();
    assert.equal(await page.locator('#body').textContent(),c.text);
   }finally{await context.close()}
  }
  assert.ok(counts.expanded>counts.baseline);
  report.push(counts);
 }
 console.log(JSON.stringify({status:'general-editorial-coverage-fixture-passed',baselineEntries:old.entries.length,expandedEntries:glossary.entries.length,cases:report,scope:'authored controlled examples, manual region, no independent quality or live Notes claim'}));
}finally{await browser.close()}
