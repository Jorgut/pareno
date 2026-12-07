import {chromium,webkit,firefox} from 'playwright-core';
const engineName=process.env.PARENO_BROWSER||'chromium';const engine={chromium,webkit,firefox}[engineName];if(!engine)throw Error('Unsupported browser engine');
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
const root=resolve('website/public/lab'),out=resolve('artifacts/lexical-panel-v04d');
await mkdir(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.png':'image/png'};
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');const p=resolve(root,'.'+decodeURIComponent(url.pathname));if(!p.startsWith(root+sep)||!types[extname(p)])throw Error('blocked');res.writeHead(200,{'Content-Type':types[extname(p)]});res.end(await readFile(p))}catch{if(!res.headersSent)res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await engine.launch({headless:true});const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const origin='http://127.0.0.1:'+server.address().port;
 const paths={writer:'/writer/index.html',reader:'/reader/index.html',conversation:'/conversation/v03.html'};
 async function open(channel){await page.goto(origin+paths[channel]);const panel=page.locator('[data-lexical-channel="'+channel+'"]');await panel.getByRole('status').filter({hasText:'2 candidate senses'}).waitFor();return panel}
 let panel=await open('writer');const draft=page.locator('#draft'),original=await draft.inputValue();
 assert.equal(await panel.locator('article').count(),2);assert.equal(await page.evaluate(()=>localStorage.getItem('pareno.lexical.v04d.feedback.v1')),null);
 await draft.evaluate(e=>{const i=e.value.indexOf('daylighting');e.focus();e.setSelectionRange(i,i+'daylighting'.length)});
 await panel.getByRole('button',{name:'Use selected text'}).click();
 await panel.getByRole('heading',{name:'daylighting · 自然采光'}).waitFor();
 assert.equal(await draft.inputValue(),original);
 await panel.getByRole('textbox',{name:'Term'}).fill('section');await panel.getByRole('button',{name:'Look up'}).click();await panel.getByRole('status').filter({hasText:'2 candidate senses'}).waitFor();
 await panel.getByRole('combobox',{name:'Professional domain'}).selectOption('architecture');
 await panel.getByRole('heading',{name:'section · 剖面'}).waitFor();assert.equal(await panel.locator('article').count(),1);
 await panel.getByRole('button',{name:'Save as unfamiliar'}).click();await panel.getByText('Feedback: unfamiliar').waitFor();
 for(const channel of ['reader','conversation']){
  panel=await open(channel);const sense=panel.locator('article').filter({hasText:'section · 剖面'});
  await sense.getByText('Feedback: unfamiliar').waitFor();assert.equal(await panel.locator('article').filter({hasText:'section · 章节'}).getByText('Feedback: not recorded').count(),1);
  for(const width of [390,768,1280]){
   await page.setViewportSize({width,height:844});await panel.scrollIntoViewIfNeeded();
   assert.ok(await panel.evaluate(e=>e.shadowRoot.querySelector('.panel').scrollWidth<=e.shadowRoot.querySelector('.panel').clientWidth+1),channel+' panel overflow '+width);
   await page.screenshot({path:out+'/'+channel+'-'+width+'.png'});
  }
 }
 await panel.locator('article').filter({hasText:'section · 剖面'}).getByRole('button',{name:'Remove feedback'}).click();
 panel=await open('writer');await panel.locator('article').filter({hasText:'section · 剖面'}).getByText('Feedback: not recorded').waitFor();
 await panel.getByRole('textbox',{name:'Term'}).fill('الإدراك المكاني');await panel.getByRole('combobox',{name:'Source language'}).selectOption('ar');
 await panel.getByRole('status').filter({hasText:'1 candidate senses'}).waitFor();assert.equal(await panel.locator('article').count(),1);
 await panel.getByText('Sense-specific CEFR: not assigned').waitFor();await page.setViewportSize({width:390,height:844});await panel.scrollIntoViewIfNeeded();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:out+'/writer-mobile.png'});
 assert.deepEqual(errors,[]);console.log('PASS: three local web prototypes, selected draft lookup, original text preservation, same-origin explicit feedback, sense isolation, mobile panel and Arabic sample. No native host or full corpus integration.');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
