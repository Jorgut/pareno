// V0.6.1 baseline: actual extension documents, not native toolbar/side-panel chrome.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const root=resolve('browser-wxt/.output/chrome-mv3'),temp=await mkdtemp(join(tmpdir(),'pareno-ux-')),out='artifacts/browser-v061/ux-baseline';
await mkdir(out,{recursive:true});let ctx;const results=[],errors=[];
try{
 ctx=await chromium.launchPersistentContext(temp,{headless:false,acceptDownloads:true,args:['--disable-extensions-except='+root,'--load-extension='+root]});
 const manager=await ctx.newPage();await manager.goto('chrome://extensions');
 const id=await manager.evaluate(async()=>{for(let i=0;i<100;i++){const list=document.querySelector('extensions-manager')?.shadowRoot?.querySelector('extensions-item-list');const item=[...(list?.shadowRoot?.querySelectorAll('extensions-item')||[])].find(x=>x.data?.name==='PARENO Browser (Development)');if(item?.data?.id)return item.data.id;await new Promise(r=>setTimeout(r,100))}return null});assert.ok(id);
 const open=async(name,width,height)=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push({document:name,error:e.message}));await p.setViewportSize({width,height});await p.goto('chrome-extension://'+id+'/'+name+'.html');await p.waitForFunction(()=>document.querySelector('#target')?.options.length>0);if(name==='sidepanel')await p.waitForFunction(()=>document.querySelector('#daily-pack-status')?.textContent.trim()&&document.querySelector('#vocab-counts')?.textContent.trim());return p};
 const measure=async(p,name,width,height)=>{
  const metrics=await p.evaluate(()=>{const all=[...document.querySelectorAll('button,input,select,textarea,summary,a[href]')],visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'},controls=all.filter(visible),rect=e=>e.getBoundingClientRect(),above=controls.filter(e=>rect(e).top>=0&&rect(e).bottom<=innerHeight),labelled=e=>!!(e.labels?.length||e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')),idlist=[...document.querySelectorAll('[id]')].map(e=>e.id);
   return {viewport:{width:innerWidth,height:innerHeight},documentHeight:document.documentElement.scrollHeight,horizontalOverflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),allButtons:document.querySelectorAll('button').length,allDisclosureSections:document.querySelectorAll('details').length,visibleControls:controls.length,firstViewportControls:above.length,firstViewportButtons:above.filter(e=>e.tagName==='BUTTON').map(e=>e.id||e.textContent.trim()),visibleControlsUnder24px:controls.filter(e=>Math.min(rect(e).width,rect(e).height)<24).map(e=>e.id||e.tagName),visibleControlsUnder44px:controls.filter(e=>rect(e).height<44).length,unlabelledFields:[...document.querySelectorAll('input,select,textarea')].filter(e=>!labelled(e)).map(e=>e.id),duplicateIds:idlist.filter((v,i)=>idlist.indexOf(v)!==i),checkboxWidths:controls.filter(e=>e.type==='checkbox').map(e=>({id:e.id,width:Math.round(rect(e).width),height:Math.round(rect(e).height)})),lookupTop:document.querySelector('#lookup')?Math.round(rect(document.querySelector('#lookup')).top):null,resultTop:Math.round(rect(document.querySelector('#results')).top),bodyFont:getComputedStyle(document.body).fontSize}
  });
  assert.equal(metrics.duplicateIds.length,0);results.push({name,width,height,...metrics});await p.screenshot({path:out+'/'+name+'.png',fullPage:true,animations:'disabled'});console.log(JSON.stringify({name,...metrics}));
 };
 const popup=await open('popup',350,600);await measure(popup,'popup-350-first-run',350,600);
 await popup.locator('#level').selectOption('A1');await popup.getByText('Reading preferences saved locally.',{exact:true}).waitFor();await popup.reload();await popup.waitForFunction(()=>document.querySelector('#level').value==='A1');await measure(popup,'popup-350-preference',350,600);
 const panel=await open('sidepanel',360,800);
 for(const width of [280,360,480,768]){await panel.setViewportSize({width,height:800});await measure(panel,'panel-'+width+'-first-run',width,800)}
 await panel.setViewportSize({width:360,height:800});await panel.locator('#term').fill('spatial perception');await panel.locator('#lookup').click();await panel.getByText('空间感知',{exact:false}).waitFor();await measure(panel,'panel-360-lookup',360,800);
 await panel.getByText('My vocabulary',{exact:true}).click();await panel.evaluate(async()=>{await chrome.storage.local.set({'parenoDailyFeedbackV1:editorial-0.5.1-editorial-1:prototype':'unfamiliar','parenoDailyFeedbackV1:editorial-0.5.1-editorial-1:provocative':'unsure'})});await panel.getByText('2 recorded · 0 known · 1 unfamiliar · 1 unsure',{exact:true}).waitFor();await measure(panel,'panel-360-learning',360,800);
 await panel.getByText('Portable learning profile',{exact:true}).click();await measure(panel,'panel-360-profile',360,800);
 await panel.evaluate(()=>{for(const e of document.querySelectorAll('details'))e.open=true});await measure(panel,'panel-360-all-expanded',360,800);
 assert.equal(errors.length,0,JSON.stringify(errors));console.log('V0.6.1 baseline capture complete; usability findings are diagnostic, not pass/fail gates.');
}finally{await writeFile(out+'/metrics.json',JSON.stringify({schema:1,scope:'extension documents in Chromium; synthetic local feedback; no native toolbar or permission prompt',results,errors},null,2));await ctx?.close();await rm(temp,{recursive:true,force:true})}
