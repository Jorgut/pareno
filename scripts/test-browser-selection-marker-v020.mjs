// V0.20 selection fallback for four-level vocabulary feedback. A real WXT
// build, a fresh profile, a local Russian article and an English article:
// select an unlisted word -> floating 标记 button -> four states -> inline
// “未收录” marker; selecting an already annotated word must open its existing
// actions instead of inserting a duplicate.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdtemp,rm,writeFile,cp,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';

const fixtures={
 '/ru':'<!doctype html><meta charset="utf-8"><article id="lang-page" lang="ru"><p>Это простой русский текст. <span id="unknown">неизвестнослово</span> и обучение. Квартира и архитектура.</p></article>',
 '/en':'<!doctype html><meta charset="utf-8"><html lang="en"><article id="lang-page"><p>This is a simple English article about architecture and several other topics. A <span id="unknown">quizzaciousword</span> appears only here.</p></article></html>'
};
const server=createServer((req,res)=>{const body=fixtures[req.url.split('?')[0]];if(!body){res.statusCode=404;res.end('not found');return}res.setHeader('Content-Type','text/html; charset=utf-8');res.end(body)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,profile=await mkdtemp(join(tmpdir(),'pareno-selection-')),ext=join(profile,'extension');let ctx;
try{
 await cp(resolve(process.env.PARENO_EXTENSION_ROOT||'browser-wxt/.output/chrome-mv3'),ext,{recursive:true});
 const mf=join(ext,'manifest.json'),config=JSON.parse(await readFile(mf,'utf8'));config.host_permissions=['http://127.0.0.1/*'];await writeFile(mf,JSON.stringify(config));
 ctx=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 const manager=ctx.pages()[0]||await ctx.newPage();await manager.goto('chrome://extensions/');
 const id=await manager.evaluate(async name=>{for(let i=0;i<100;i++){const list=document.querySelector('extensions-manager')?.shadowRoot?.querySelector('extensions-item-list');const item=[...(list?.shadowRoot?.querySelectorAll('extensions-item')||[])].find(x=>x.data?.name===name);if(item?.data?.id)return item.data.id;await new Promise(r=>setTimeout(r,100))}return null},config.name);assert.match(id,/^[a-p]{32}$/);
 const panel=await ctx.newPage();await panel.goto('chrome-extension://'+id+'/sidepanel.html');
 await panel.evaluate(async origin=>{await chrome.storage.local.set({parenoDailySites:[origin],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{schema:1,level:'unset',density:30,unknownGrades:true}});await chrome.scripting.registerContentScripts([{id:'v020-selection-marker',matches:['http://127.0.0.1/*'],js:['daily-reader-bundle.js'],runAt:'document_idle',persistAcrossSessions:true}])},origin);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const readStatus=tab=>panel.evaluate(async tab=>(await chrome.scripting.executeScript({target:{tabId:tab},func:()=>globalThis.__parenoDailyStatus??null}))[0].result,tab);
 const waitUntil=async(fn,label,ms)=>{const end=Date.now()+ms;while(Date.now()<end){const got=await fn();if(got)return got;await sleep(200)}throw Error('Timed out: '+label)};
 const selectWord=async(page,word)=>{return page.evaluate(word=>{const root=document.querySelector('#lang-page'),w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.parentElement?.closest('[data-pareno-daily-v051]'))continue;const at=n.data.indexOf(word);if(at<0)continue;const r=document.createRange();r.setStart(n,at);r.setEnd(n,at+word.length);const s=getSelection();s.removeAllRanges();s.addRange(r);return true}return false},word)};
 const tabFor=async(url)=>panel.evaluate(async url=>(await chrome.tabs.query({})).find(t=>t.url===url)?.id,url);
 const report={schema:1,testedAt:new Date().toISOString(),browserVersion:ctx.browser()?.version(),cases:{}};
 await mkdir('artifacts/selection-marker-v020',{recursive:true});
 for(const [locale,unknown,existing] of [['ru','неизвестнослово','обучение'],['en','quizzaciousword',null]]){
  const url=origin+'/'+locale,page=await ctx.newPage();await page.goto(url);const tab=await tabFor(url);assert.ok(tab);
  const status=await waitUntil(async()=>{const s=await readStatus(tab);if(s&&['multi-annotated','multi-no-matches','multi-missing','annotated','no-matches','no-readable-text'].includes(s.state))return s;return null},'base status '+locale,240000);
  assert.ok(!['multi-missing','no-readable-text'].includes(status.state),locale+' base state '+status.state);
  assert.equal(await selectWord(page,unknown),true,locale+' unknown word present');
  const marker=page.locator('[data-pareno-selection-marker-v020] button');await marker.waitFor({timeout:5000});assert.equal(await marker.textContent(),'标记');assert.match(await marker.getAttribute('aria-label'),/四档标记/);
  await marker.click();
  const prompt=page.getByRole('dialog',{name:'PARENO word check'});await prompt.waitFor({timeout:5000});assert.match(await prompt.innerText(),/本地词典没有这个词的释义/);for(const label of ['不认识','比较模糊','感觉熟悉','认识'])assert.equal(await prompt.getByRole('button',{name:label,exact:true}).count(),1);
  await prompt.getByRole('button',{name:'不认识',exact:true}).click();
  const inserted=page.locator('[data-pareno-daily-v051="'+unknown+'"]');await inserted.waitFor({timeout:5000});assert.equal((await inserted.textContent()).trim(),'（未收录）');
  const storage=await panel.evaluate(async()=>chrome.storage.local.get(null));const found=Object.entries(storage).filter(([k,v])=>k.endsWith(':'+unknown)&&v==='unfamiliar');assert.ok(found.length>=1,locale+' unfamiliar feedback stored');
  report.cases[locale]={baseState:status.state,unknown,marker:'标记',prompt:'four states',inline:'（未收录）',storedKey:found[0][0]};
  if(existing){
   assert.equal(await selectWord(page,existing),true,'annotated word selectable');
   const m2=page.locator('[data-pareno-selection-marker-v020] button');await m2.waitFor({timeout:5000});await m2.click();
   const actions=page.getByRole('dialog',{name:'PARENO vocabulary actions'});await actions.waitFor({timeout:5000});assert.equal(await actions.getByRole('button',{name:'认识',exact:true}).count(),1);
   assert.equal(await page.locator('[data-pareno-daily-v051="'+existing+'"]').count(),1,locale+' selection did not duplicate an existing mark');
   report.cases[locale].existingMarkSelection='opened existing actions';
  }
  await page.close();
 }
 await writeFile('artifacts/selection-marker-v020/report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({status:'selection-marker-passed',...report},null,2));
}finally{await ctx?.close();await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true})}
