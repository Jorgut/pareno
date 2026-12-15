// Local Chromium benchmark against the actual bundled content script.
import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {validateBlind,sha} from './browser-language-eval-v07.mjs';
const [input,output]=process.argv.slice(2);
if(!input||!output||input===output)throw Error('Usage: node scripts/run-browser-language-eval-v07.mjs BLIND.json NEW_PREDICTIONS.json');
const bytes=await readFile(input);if(bytes.length>8_000_000)throw Error('Manifest exceeds 8 MB');
const blind=validateBlind(JSON.parse(bytes.toString('utf8')));
const bundle=await readFile(new URL('../browser-extension/daily-reader-bundle.js',import.meta.url),'utf8');
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><main><article id="reading"></article></main>')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch();const page=await browser.newPage(),cases=[];
 for(const c of blind.cases.filter(x=>x.split==='validation')){
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.evaluate(text=>{
   document.querySelector('#reading').textContent=text;
   const settings={parenoDailySites:[location.origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{level:'unset',density:60,unknownGrades:true}};
   globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>structuredClone(Array.isArray(keys)?Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]])):settings)},onChanged:{addListener(){}}}});
  },c.text);
  const start=performance.now();await page.addScriptTag({content:bundle});
  await page.waitForFunction(()=>['annotated','no-matches','no-readable-text','no-readable-root'].includes(globalThis.__parenoDailyStatus?.state),{},{timeout:10000});
  const elapsedMs=performance.now()-start;
  const marks=page.locator('[data-pareno-daily-v051]'),terms=await marks.evaluateAll(xs=>xs.map(x=>x.getAttribute('data-pareno-daily-v051')));
  const contexts=[];
  for(let i=0;i<terms.length;i++){
   await marks.nth(i).focus();await page.keyboard.press('Enter');
   const dialog=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await dialog.waitFor();
   const result=await dialog.locator('strong').allTextContents();
   const hint=result.find(s=>s.startsWith('Tentative contextual meaning: '));
   contexts.push({term:terms[i],meaning:hint?hint.slice('Tentative contextual meaning: '.length):null});
   await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
  }
  await page.evaluate(()=>globalThis.__parenoDailyControl('paused'));
  const restored=await page.locator('#reading').textContent()===c.text;
  cases.push({id:c.id,terms,contexts,elapsedMs,restored});
 }
 await writeFile(output,JSON.stringify({schema:1,blindDigest:sha(bytes),engineDigest:sha(bundle),cases},null,2)+'\n',{flag:'wx',mode:0o600});
 console.log(JSON.stringify({cases:cases.length,origin:blind.origin,engineDigest:sha(bundle),scope:'actual bundle in local Chromium fixture, bundled glossary only'}));
}finally{await browser?.close();await new Promise(r=>server.close(r))}
