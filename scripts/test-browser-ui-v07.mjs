import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
const root=new URL('../browser-extension/',import.meta.url);
const files=new Set(['popup.html','sidepanel.html','popup.css','sidepanel.css','design-tokens-v07.css','components-v07.css','icons-v07.svg','brand/icon-32.png']);
const types={html:'text/html; charset=utf-8',css:'text/css',svg:'image/svg+xml',png:'image/png'};
const server=createServer(async(req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1);
 if(!files.has(name)){res.writeHead(404);res.end();return}
 try{const data=await readFile(new URL(name,root));res.setHeader('Content-Type',types[name.split('.').at(-1)]);res.end(data)}catch{res.writeHead(500);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch();
 // Real CSS/HTML assets, no extension API simulation or claim of installed Chrome validation.
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:360,height:800}});
 const page=await context.newPage();
 await mkdir('artifacts/browser-v07',{recursive:true});
 for(const mode of ['light','dark']){
  await page.emulateMedia({colorScheme:mode});
  for(const name of ['popup','sidepanel']){
   await page.setViewportSize({width:name==='popup'?360:240,height:800});
   await page.goto('http://127.0.0.1:'+server.address().port+'/'+name+'.html');
   await page.locator('main').waitFor();
   await page.waitForFunction(()=>{const img=document.querySelector('img.brand-mark');return img?.complete&&img.naturalWidth===32&&img.naturalHeight===32});
   const expected=mode==='dark'?'rgb(33, 35, 31)':'rgb(250, 249, 245)';
   assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),expected);
   assert.ok(await page.locator('body').evaluate(el=>el.scrollWidth<=innerWidth+1),name+' horizontal overflow');
   const primary=page.locator(name==='popup'?'#annotate':'#lookup');
   assert.equal(await primary.evaluate(el=>getComputedStyle(el).backgroundColor),mode==='dark'?'rgb(228, 205, 160)':'rgb(34, 34, 31)');
   await page.locator('.ui-icon use').first().waitFor({state:'attached'});
   await page.waitForFunction(()=>[...document.querySelectorAll('.ui-icon use')].every(el=>el.getBBox().width>0));
   await page.screenshot({path:'artifacts/browser-v07/'+name+'-'+mode+'.png'});
  }
 }
 // R06: narrow layout and system high-contrast keyboard controls.
 await page.emulateMedia({forcedColors:'active'});
 for(const name of ['popup','sidepanel']){
  await page.setViewportSize({width:name==='popup'?360:240,height:600});
  await page.goto('http://127.0.0.1:'+server.address().port+'/'+name+'.html');
  const control=page.locator(name==='popup'?'#reading-report summary':'#daily-dictionary summary');
  await control.focus();
  assert.equal(await control.evaluate(el=>document.activeElement===el),true);
  assert.equal(await control.evaluate(el=>getComputedStyle(el).outlineStyle),'solid');
  assert.ok(await page.locator('body').evaluate(el=>el.scrollWidth<=innerWidth+1));
  await page.keyboard.press('Enter');
  assert.equal(await control.evaluate(el=>el.parentElement.open),true);
 }
 // Model the narrow initial viewport used by popup autosizing. The document
 // must retain intrinsic width even before Chrome chooses its final bounds.
 for(const width of [160,240,360,800]){
  await page.setViewportSize({width,height:600});
  await page.goto('http://127.0.0.1:'+server.address().port+'/popup.html');
  const geometry=await page.evaluate(()=>({root:document.documentElement.getBoundingClientRect().width,body:document.body.getBoundingClientRect().width,content:document.body.scrollWidth}));
  assert.equal(geometry.root,360);assert.equal(geometry.body,360);assert.ok(geometry.content<=361,JSON.stringify(geometry));
 }
 console.log('P02 popup intrinsic width 360 CSS px at initial viewports 160/240/360/800; no internal overflow. Actual toolbar popup bounds not measured.');
 console.log('R06 popup and narrow side-panel forced colors, keyboard summary focus and activation passed');
 console.log('P06 actual extension HTML/CSS fixtures: light/dark, primary action styles, local SVG icons and narrow layout passed.');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
