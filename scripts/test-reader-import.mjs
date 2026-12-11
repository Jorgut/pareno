import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFile,stat,readdir,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
const root=resolve('examples/reader-import/dist'),fixtures=resolve('reader-fixtures');
const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!path.startsWith(root+'/')){res.writeHead(403);res.end();return}const bytes=await readFile(path);res.setHeader('content-type',types[extname(path)]||'application/octet-stream');res.end(bytes)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});const results=[];
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const external=[],errors=[];page.on('console',m=>{if(m.type()==='error')console.log('BROWSER_CONSOLE_ERROR',m.text())});page.on('response',r=>{if(r.url().endsWith('.svg'))console.log('SVG_HTTP_RESPONSE',r.status(),r.url(),r.headers()['content-type'])});page.on('requestfailed',r=>console.log('REQUEST_FAILED',r.url(),r.failure()));page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.push(r.url())});page.on('pageerror',e=>errors.push(e.message));
 const until=async(fn,_unused={},opts={})=>{const deadline=Date.now()+(opts.timeout||30000);while(Date.now()<deadline){if(await page.evaluate(fn))return;await new Promise(r=>setTimeout(r,150))}throw Error('Timed out: '+fn.toString().slice(0,300))};
 await page.goto(base+'/index.html');await until(()=>document.querySelector('#status').textContent.includes('Local library ready')||document.querySelector('#status').textContent.includes('storage unavailable'));
 const logo=await page.locator('.apphead .brand img').evaluate(e=>({src:e.getAttribute('src'),complete:e.complete,width:e.naturalWidth,height:e.naturalHeight}));
 console.log('READER_BRAND_ICON',JSON.stringify(logo));
 const logoResponse=await page.request.get(base+'/pareno-reader-icon.svg');
 assert.equal(logoResponse.status(),200,'Reader icon must be served');
 assert.match(logoResponse.headers()['content-type']||'',/^image\/svg\+xml/,'SVG response needs correct image/svg+xml MIME');
 assert.ok(logo.complete&&logo.width>0&&logo.height>0,'Reader V1.0 icon must load successfully in the real browser');
 assert.match(await page.locator('#status').innerText(),/Local library ready/);
 if(process.env.REQUIRE_PUBLISHED==='1')await stat(join(fixtures,'published.epub'));
 const names=['epub2.epub','epub3.epub','sample.fb2','sample.txt','sample.md','sample.html',...((await readdir(fixtures)).filter(n=>/^(?:sample\.(mobi|azw3)|published\.epub)$/.test(n)))];
 for(const name of names){
  const result=await page.evaluate(async({name,bytes})=>{const {importPublication}=await import('./import.js');const f=new File([new Uint8Array(bytes)],name);const b=await importPublication(f);return {title:b.title,author:b.author,format:b.format,sections:b.chapters.length,first:b.chapters[0].slice(0,250),cover:!!b.cover,original:b.original.size,id:b.id,toc:b.chapterTitles}}, {name,bytes:Array.from(await readFile(join(fixtures,name)))});
  assert.ok(result.sections>0&&result.original>0&&result.id.length===64,name);if(name==='published.epub'){assert.match(result.title,/Moby[ -]Dick/i);assert.match(result.author,/Melville/i)}else assert.match(result.first,/Architects evaluate design options/,name);if(name.startsWith('epub')){assert.equal(result.author,'ArchIntera');assert.equal(result.cover,true);assert.equal(result.sections,2);assert.match(result.toc[0],/First chapter/)}
  results.push({name,...result});console.log('FORMAT',name,JSON.stringify(result))
 }
 for(const name of ['invalid.epub','invalid.txt','traversal.epub','encrypted.epub','empty.txt']){const rejection=await page.evaluate(async({name,bytes})=>{const {importPublication}=await import('./import.js');try{await importPublication(new File([new Uint8Array(bytes)],name));return false}catch{return true}},{name,bytes:Array.from(await readFile(join(fixtures,name)))});assert.ok(rejection,name);results.push({name,rejected:true})}
 await page.locator('#file').setInputFiles(join(fixtures,'epub3.epub'));await until(()=>document.querySelector('#reader h1').textContent==='Reader Fixture 3.0');assert.match(await page.locator('#reader').innerText(),/ArchIntera/);
 await page.getByRole('button',{name:'Next chapter'}).click();await until(()=>document.querySelector('.chapter').textContent.includes('Second original chapter'));
 await until(async()=>{const db=await new Promise((resolve,reject)=>{const req=indexedDB.open('pareno-reader-v011',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});try{const s=await new Promise((resolve,reject)=>{const req=db.transaction('state').objectStore('state').get('reading');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});return s?.positions?.[s.lastId]===1}finally{db.close()}});
 await page.reload();await until(()=>document.querySelector('#reader h1').textContent==='Reader Fixture 3.0'&&document.querySelector('.chapter').textContent.includes('Second original chapter'));
 await page.locator('#file').setInputFiles(join(fixtures,'epub3.epub'));await until(()=>document.querySelector('#status').textContent.includes('already in library'));
 for(const d of ['mac','ipad','iphone','duo-closed','duo-open','duo-book']){await page.locator('button[data-device="'+d+'"]').click();assert.ok(await page.locator('#device').evaluate(e=>e.scrollWidth<=e.clientWidth+1),d);assert.match(await page.locator('.chapter').textContent(),/Second original chapter/)}
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(process.env.REQUIRE_FULL_DICT==='1'){
  await until(()=>document.querySelector('#inspector').textContent.includes('185,081'),{},{timeout:120000});
  const workerResult=await page.evaluate(async()=>{const w=new Worker('./dictionary-worker.js',{type:'module'});let id=0;const call=(op,args={})=>new Promise((resolve,reject)=>{const n=++id;w.onmessage=e=>{if(e.data.id===n)e.data.error?reject(Error(e.data.error)):resolve(e.data.result)};w.postMessage({id:n,op,...args})});try{const init=await call('init');const lookup=await call('lookup',{term:'bank',context:'river bank'});return {init,alternatives:lookup.hits.length,selected:lookup.selected?.key??null}}finally{w.terminate()}});
  assert.equal(workerResult.init.count,185081);assert.ok(workerResult.alternatives>1);results.push({dictionary:workerResult});
  await page.setViewportSize({width:1440,height:1000});await page.locator('button[data-device="mac"]').click();
  await page.locator('#inspector').getByLabel('Offline dictionary lookup').fill('bank');
  await page.locator('#inspector').getByRole('button',{name:'Look up',exact:true}).click();
  await until(()=>document.querySelectorAll('#inspector .dict-result').length>1);
  await page.locator('#inspector .dict-result').first().getByRole('button',{name:'Keep learning',exact:true}).click();
  await until(()=>document.querySelector('#status').textContent.includes('Sense feedback recorded'));
  await page.locator('#library').getByRole('button',{name:'Vocabulary',exact:true}).click();
  assert.equal(await page.locator('.wordlist li[data-sense-key]').count(),1);
  await page.getByLabel('Save vocabulary on this device').check();
  await until(()=>document.querySelector('#status').textContent.includes('persistence enabled'));
  await page.locator('#library').getByRole('button',{name:'Reading now',exact:true}).click();
  await page.getByLabel('Assistance density').selectOption('Intensive');
  await until(async()=>{const {loadPrefs}=await import('./storage.js');return (await loadPrefs())?.mode==='Intensive'});
  await page.reload();await until(()=>document.querySelector('#inspector').textContent.includes('185,081'),{},{timeout:120000});
  assert.equal(await page.getByLabel('Assistance density').inputValue(),'Intensive');
  await page.locator('#library').getByRole('button',{name:'Vocabulary',exact:true}).click();
  assert.equal(await page.locator('.wordlist li[data-sense-key]').count(),1);
  assert.equal(await page.getByLabel('Save vocabulary on this device').isChecked(),true);
  await page.getByLabel('Save vocabulary on this device').uncheck();
  await until(async()=>{const {loadVocabulary}=await import('./storage.js');const v=await loadVocabulary();return v?.enabled===false&&v.words.length===0});
  await page.reload();await until(()=>document.querySelector('#inspector').textContent.includes('185,081'),{},{timeout:120000});
  await page.locator('#library').getByRole('button',{name:'Vocabulary',exact:true}).click();
  assert.equal(await page.locator('.wordlist li[data-sense-key]').count(),0);
  assert.equal(await page.getByLabel('Save vocabulary on this device').isChecked(),false);
  results.push({vocabulary:'opt-in, sense feedback, persistence, withdrawal and local deletion verified',preferences:'restore verified'});

 }
 // V0.12 Reading Continuity: real TXT paragraphs, bookmarks and persisted resume.
 await page.setViewportSize({width:1440,height:1000});
 await page.locator('button[data-device="mac"]').click();
 const continuityText=Array.from({length:12},(_,i)=>'Paragraph '+(i+1)+': '+('Original reading-flow text with stable paragraph anchors. '.repeat(9))).join('\n\n');
 await page.locator('#file').setInputFiles({name:'continuity.txt',mimeType:'text/plain',buffer:Buffer.from(continuityText)});
 await until(()=>document.querySelector('#reader h1')?.textContent==='continuity');
 assert.equal(await page.locator('.reading-paragraph').count(),12,'twelve independently addressable paragraphs');
 const sourceText=await page.locator('.chapter').evaluate(e=>{const clone=e.cloneNode(true);clone.querySelectorAll('rt').forEach(n=>n.remove());return clone.textContent});
 assert.equal(sourceText,continuityText,'paragraph rendering retains all source characters and separators');
 const readSaved=()=>page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-reader-v011',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  try{
   return await new Promise((resolve,reject)=>{const t=db.transaction('state','readonly');const r=t.objectStore('state').get('reading');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  } finally {db.close()}
 });
 const untilSaved=async check=>{for(let attempt=0;attempt<100;attempt++){const v=await readSaved();if(check(v))return v;await new Promise(r=>setTimeout(r,100))}throw Error('Reader persisted state did not reach expected value')};
 await page.locator('.reading-paragraph').nth(3).click({position:{x:4,y:4}});
 await untilSaved(v=>v?.anchors?.[v.lastId]?.paragraphIndex===3);
 await page.getByRole('button',{name:'Bookmark paragraph',exact:true}).click();
 await untilSaved(v=>v?.bookmarks?.length===1&&v.bookmarks[0].paragraphIndex===3);
 await page.reload();
 await until(()=>document.querySelector('#reader h1')?.textContent==='continuity');
 assert.equal(await page.locator('.reading-paragraph').count(),12);
 assert.equal(await page.locator('.bookmark-item').count(),1,'bookmarks restored from local IndexedDB');
 await until(()=>{const e=document.querySelector('.reading-paragraph[data-paragraph-index="3"]');return e&&e.getBoundingClientRect().top>=-50&&e.getBoundingClientRect().top<300},{},{timeout:15000});
 const resumed=await readSaved();assert.equal(resumed.anchors[resumed.lastId].paragraphIndex,3);
 await page.setViewportSize({width:390,height:844});
 await page.locator('button[data-device="iphone"]').click();
 await page.locator('#mobile').getByRole('button',{name:'Library',exact:true}).click();
 assert.equal(await page.locator('.bookmark-item').count(),1,'bookmark list visible in mobile library');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile library overflow');
 await page.screenshot({path:'reader-captures/reader-continuity-mobile-bookmarks.png',fullPage:true});
 await page.locator('.bookmark-open').first().click();
 assert.equal(await page.locator('#reader h1').innerText(),'continuity');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile Reader overflow');
 await page.screenshot({path:'reader-captures/reader-continuity-mobile-reading.png',fullPage:true});
 await page.locator('#mobile').getByRole('button',{name:'Library',exact:true}).click();
 await page.getByRole('button',{name:'Delete bookmark',exact:true}).click();
 await untilSaved(v=>v?.bookmarks?.length===0);
 await page.reload();
 await until(()=>document.querySelector('#reader h1')?.textContent==='continuity');
 assert.equal(await page.locator('.bookmark-item').count(),0,'deleted bookmarks do not return after reload');
 results.push({continuity:'12 real paragraphs, preserved source text, paragraph-level resume, bookmark add/jump/delete, reload persistence verified'});

 // V0.12 selected-text anchors: measure UTF-16 offsets in actual browser DOM.
 await page.setViewportSize({width:1440,height:1000});
 await page.locator('button[data-device="mac"]').click();
 const wanted='stable paragraph anchors';
 const wordOffset=await page.evaluate((wanted)=>{
  const paragraph=document.querySelector('.reading-paragraph[data-paragraph-index="5"]');
  if(!paragraph)throw Error('Missing paragraph 6');
  const node=[...paragraph.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.includes(wanted));
  if(!node)throw Error('Original source text node missing');
  const offset=node.textContent.indexOf(wanted);
  const range=document.createRange();range.setStart(node,offset);range.setEnd(node,offset+wanted.length);
  const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
  return offset;
 },wanted);
 await until(()=>window.getSelection()?.toString()==='stable paragraph anchors');
 await page.getByRole('button',{name:'Bookmark selected text',exact:true}).click();
 await untilSaved(v=>v?.bookmarks?.length===1&&v.bookmarks[0].paragraphIndex===5
   &&v.bookmarks[0].selectionQuote==='stable paragraph anchors'&&v.bookmarks[0].charOffset===wordOffset);
 await page.reload();
 await until(()=>document.querySelector('#reader h1')?.textContent==='continuity');
 assert.equal(await page.locator('.bookmark-item').count(),1,'selected text bookmark restored');
 await until(()=>window.getSelection()?.toString()==='stable paragraph anchors',{},{timeout:15000});
 await page.locator('.bookmark-open').first().click();
 await until(()=>window.getSelection()?.toString()==='stable paragraph anchors',{},{timeout:15000});
 await page.getByRole('button',{name:'Delete bookmark',exact:true}).click();
 await untilSaved(v=>v?.bookmarks?.length===0);
 results.push({selectedText:'exact UTF-16 source offset saved, selected quote and bookmark recovered after reload'});

 // Existing EPUB3 supports distinct chapter bookmarks with the same local state.
 await page.locator('#booklist').getByRole('button',{name:/Reader Fixture 3.0/}).click();
 await page.getByRole('button',{name:'Previous',exact:true}).click();
 await until(()=>document.querySelector('#reader .chapter')?.textContent.includes('Architects evaluate design options'));
 await page.getByRole('button',{name:'Bookmark paragraph',exact:true}).click();
 await untilSaved(v=>v?.bookmarks?.length===1&&v.bookmarks[0].chapterIndex===0);
 await page.getByRole('button',{name:'Next chapter',exact:true}).click();
 await page.getByRole('button',{name:'Bookmark paragraph',exact:true}).click();
 await untilSaved(v=>v?.bookmarks?.length===2&&v.bookmarks[0].chapterIndex===1);
 await page.locator('.bookmark-open').nth(1).click();
 assert.match(await page.locator('#reader .chapter').innerText(),/Architects evaluate design options/,'cross-chapter bookmark 1');
 await page.locator('.bookmark-open').first().click();
 assert.match(await page.locator('#reader .chapter').innerText(),/Second original chapter/,'cross-chapter bookmark 2');
 results.push({crossChapter:'two EPUB3 bookmarks navigate between separate chapters'});



 // V0.13 experimental multilingual lexicon: user-controlled local import, exact lookup and no auto sense choice.
 const localPack={schemaVersion:1,source:{id:'archintera-original-zh-fixture',version:'2026-12',license:'CC-BY-4.0',attribution:'Original test definitions, ArchIntera',sourceLanguage:'zh-Hans',supportLanguage:'en'},entries:[
  {form:'设计',forms:['設計'],senseId:'noun',pos:'noun',definition:'The planning of form and function.',contextCues:['研究','空间']},
  {form:'设计',forms:['設計'],senseId:'verb',pos:'verb',definition:'To plan the form or function of something.',contextCues:['创造','规划']},
  {form:'学习',senseId:'verb',pos:'verb',definition:'To acquire knowledge or skills.'}
 ]};
 await page.locator('#dict-pack-file').setInputFiles({name:'test-lexicon.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(localPack))});
 await until(()=>document.querySelector('#status')?.textContent.includes('Local lexicon loaded for this session'));
 await page.locator('#inspector').getByLabel('Offline dictionary lookup').fill('设计');
 await page.locator('#inspector').getByRole('button',{name:'Look up',exact:true}).click();
 const baseline=await page.locator('#inspector').innerText();
 console.log('LEXICON_SINGLE_DIAGNOSTIC',JSON.stringify({status:await page.locator('#status').innerText(),inspector:baseline.slice(0,1100)}));
 await until(()=>document.querySelectorAll('#inspector .dict-result').length===2,{},{timeout:15000});
 assert.equal(await page.locator('#inspector .dict-result').count(),2,'do not collapse ambiguous senses');
 assert.match(await page.locator('#inspector').innerText(),/Original test definitions, ArchIntera/,'show required attribution');
 assert.match(await page.locator('#inspector').innerText(),/CC-BY-4.0/,'show imported pack license');
 await page.locator('#file').setInputFiles({name:'zh-reader.txt',mimeType:'text/plain',buffer:Buffer.from('我们研究空间设计与学习。\n\nDesign and research.','utf8')});
 await until(()=>document.querySelector('#reader h1')?.textContent==='zh-reader');
 await page.evaluate(()=>{
  const p=document.querySelector('.reading-paragraph[data-paragraph-index="0"]');
  const node=p.firstChild,index=node.textContent.indexOf('设计');
  if(index<0)throw Error('Chinese source text not found');
  const range=document.createRange();range.setStart(node,index);range.setEnd(node,index+2);
  const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
 });
 await page.getByRole('button',{name:'Look up selection',exact:true}).click();
 assert.equal(await page.locator('#inspector .dict-result').count(),2,'Chinese Reader selection must use exact imported lexicon');
 assert.match(await page.locator('#inspector').innerText(),/Source cues support reviewing this sense/,'selected paragraph should expose source-only cue evidence');
 assert.match(await page.locator('#inspector').innerText(),/研究, 空间/,'show the exact matched source-provided cues');
 await page.locator('#inspector').getByRole('button',{name:'Choose sense (session)',exact:true}).first().click();
 assert.match(await page.locator('#inspector').innerText(),/Your choice for this lookup \(session only\)/,'manual choice is explicit and ephemeral');
 await page.locator('#inspector').getByLabel('Offline dictionary lookup').fill('設計');
 await page.locator('#inspector').getByRole('button',{name:'Look up',exact:true}).click();
 assert.equal(await page.locator('#inspector .dict-result').count(),2,'source-asserted traditional written form resolves both senses');
 assert.match(await page.locator('#inspector').innerText(),/Source-declared form of 设计/);
 assert.match(await page.locator('#inspector').innerText(),/Context: abstained/,'manual lookup without selected paragraph must abstain');
 results.push({wordForms:'only source-asserted traditional form, source cue evidence from selected paragraph, manual choice and no-evidence abstention verified'});
 // Failed import must not silently replace the valid in-session pack.
 await page.locator('#dict-pack-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"schemaVersion":1}')});
 await until(()=>document.querySelector('#status')?.textContent.includes('Lexicon rejected'));
 await page.locator('#inspector').getByLabel('Offline dictionary lookup').fill('设计');
 await page.locator('#inspector').getByRole('button',{name:'Look up',exact:true}).click();
 assert.equal(await page.locator('#inspector .dict-result').count(),2,'rejected import must preserve prior valid pack');
 // V0.14 local corpus shards: all or nothing; preserve source digest, attribution and both Han scripts.
 const d='a'.repeat(64),source={id:'original-synthetic-cedict',version:'2026-test',license:'CC-BY-SA-4.0',
  attribution:'Original synthetic entries by ArchIntera',sourceLanguage:'zh',supportLanguage:'en',
  sourceDigest:d,shards:2,sourceUrl:'https://www.mdbg.net/chinese/dictionary?page=cc-cedict'};
 const part1={schemaVersion:1,source:{...source,shardIndex:1},entries:[
  {form:'设计',senseId:'1:1',definition:'Design (original fixture).',reading:'she4 ji4'},
  {form:'设计',senseId:'1:2',definition:'Plan (original fixture).',reading:'she4 ji4'}]};
 const part2={schemaVersion:1,source:{...source,shardIndex:2},entries:[
  {form:'設計',senseId:'1:1',definition:'Design (original fixture).',reading:'she4 ji4'},
  {form:'設計',senseId:'1:2',definition:'Plan (original fixture).',reading:'she4 ji4'}]};
 const asUpload=(part,name)=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(part))});
 const firstShard=asUpload(part1,'cc-cedict-001.json'),secondShard=asUpload(part2,'cc-cedict-002.json');
 const descriptors=[firstShard,secondShard].map(f=>({name:f.name,bytes:f.buffer.length,entries:2,sha256:createHash('sha256').update(f.buffer).digest('hex')}));
 const manifestFile=asUpload({format:'PARENO-Reader-v0.14-CC-CEDICT-v1-shards',source,entries:4,shards:descriptors},'manifest.json');
 await page.locator('#dict-pack-file').setInputFiles([firstShard,secondShard,manifestFile]);
 await until(()=>document.querySelector('#status')?.textContent.includes('2 SHA-256-checked shard(s)'));
 await page.locator('#inspector').getByLabel('Offline dictionary lookup').fill('設計');
 await page.locator('#inspector').getByRole('button',{name:'Look up',exact:true}).click();
 assert.equal(await page.locator('#inspector .dict-result').count(),2,'traditional form indexed without guessing conversion');
 assert.match(await page.locator('#inspector').innerText(),/SHA-256 aaaaaaaaaaaaaaaa/,'source digest visible');
 await page.locator('#dict-pack-file').setInputFiles([firstShard,manifestFile]);
 await until(()=>document.querySelector('#status')?.textContent.includes('Lexicon rejected'));
 // Corruption with unchanged source metadata must be caught by the per-shard byte digest.
 const alteredShard={...secondShard,buffer:Buffer.from(JSON.stringify({...part2,entries:[{...part2.entries[0],definition:'Xesign (original fixture).'},part2.entries[1]]}))};
 await page.locator('#dict-pack-file').setInputFiles([firstShard,alteredShard,manifestFile]);
 await until(()=>document.querySelector('#status')?.textContent.includes('SHA-256 mismatch'));
 await page.locator('#inspector').getByLabel('Offline dictionary lookup').fill('設計');
 await page.locator('#inspector').getByRole('button',{name:'Look up',exact:true}).click();
 assert.equal(await page.locator('#inspector .dict-result').count(),2,'incomplete conversion must not replace complete pack');
 results.push({cedictShards:'source digest metadata, two checked shard SHA-256 values, traditional/simplified forms and atomic rejection verified'});
 await page.reload();
 await until(()=>document.querySelector('#reader h1')?.textContent==='zh-reader');
 await page.locator('#inspector').getByLabel('Offline dictionary lookup').fill('设计');
 await page.locator('#inspector').getByRole('button',{name:'Look up',exact:true}).click();
 assert.match(await page.locator('#status').innerText(),/Import an authorized local lexicon/,'lexicon is not persisted without permission');
 results.push({localLexicon:'manual source-attributed zh-Hans exact lookup, polysemy preserved, rejected import safe, cross-session cleanup verified'});

 assert.equal(await page.evaluate(()=>window.PARENO_INJECTION),undefined,'Imported script never ran');assert.deepEqual(external,[],'No external publication requests');assert.deepEqual(errors,[],'No unhandled browser errors');
 await mkdir('reader-captures',{recursive:true});await page.screenshot({path:'reader-captures/reader-mobile-import.png',fullPage:true});await writeFile('reader-captures/report.json',JSON.stringify({results,externalRequests:external,layouts:6,storage:'chapter restore and dedup verified',note:'synthetic fixtures unless named published; native and audio not tested'},null,2));
 console.log('Reader import browser acceptance passed.');
}finally{await browser.close();server.close()}
