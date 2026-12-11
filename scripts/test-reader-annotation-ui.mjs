import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';

const root=resolve('.'),captures=resolve('reader-captures/v017');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const path=resolve(root,'.'+pathname);
  if(!path.startsWith(root+'/')){res.writeHead(403).end();return;}
  const data=await readFile(path);
  res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');
  res.end(data);
 }catch{res.writeHead(404).end();}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',req=>{if(!req.url().startsWith(base)&&!req.url().startsWith('data:')&&!req.url().startsWith('blob:'))external.push(req.url());});
 await page.goto(base+'/examples/reader-annotation/index.html');
 const pack={schemaVersion:1,source:{id:'original-v017-browser',version:'0.1',license:'CC0-1.0',attribution:'Original fixture',sourceLanguage:'en',supportLanguage:'zh-Hans'},entries:[
  {form:'bank',senseId:'finance',definition:'Financial institution.'},
  {form:'bank',senseId:'river',definition:'Edge of a river.'},
  {form:'行',senseId:'walk',definition:'To walk.'},
  {form:'行',senseId:'business',definition:'Line of work.'}
 ]};
 const tasks=[
  {id:'browser-en-1',datasetId:'browser-synthetic-local-test',sourceDocumentId:'doc-en',language:'en',term:'bank',context:'The bank approved the new account.',split:'development',origin:'synthetic',provenance:{sourceUrl:'urn:pareno:original',license:'CC0-1.0'}},
  {id:'browser-zh-1',datasetId:'browser-synthetic-local-test',sourceDocumentId:'doc-zh',language:'zh-Hans',term:'行',context:'我们沿着小路步行。',split:'validation',origin:'synthetic',provenance:{sourceUrl:'urn:pareno:original',license:'CC0-1.0'}}
 ];
 const lines=tasks.map(JSON.stringify).join('\n')+'\n';
 await page.locator('#lexicon').setInputFiles({name:'original-lexicon.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});
 await page.locator('#tasks').setInputFiles({name:'blind-tasks.jsonl',mimeType:'application/json',buffer:Buffer.from(lines)});
 await page.locator('#reviewer').fill('fixture-reviewer-A');
 assert.match(await page.locator('#summary').innerText(),/0 \/ 2 decisions/);
 assert.equal(await page.locator('.option').count(),3);
 assert.doesNotMatch(await page.locator('#review').innerText(),/synthetic-label-A|goldSenseId|modelSuggestion/);
 await page.locator('input[name="sense"][value="finance"]').check();
 await page.locator('#note').fill('Reviewed account context independently.');
 await page.locator('#next').click();
 assert.match(await page.locator('#term').innerText(),/行/);
 await page.locator('input[name="sense"][value="__ABSTAIN__"]').check();
 await page.locator('#note').fill('Too little context.');
 await page.locator('#next').click();
 assert.match(await page.locator('#summary').innerText(),/2 \/ 2 decisions/);
 assert.equal(await page.locator('#export').isDisabled(),false);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'390px review interface overflow');
 await mkdir(captures,{recursive:true});
 await page.screenshot({path:captures+'/reviewer-mobile.png',fullPage:true});
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
 const data=JSON.parse(await readFile(await download.path(),'utf8'));
 assert.equal(data.schemaVersion,1);
 assert.equal(data.datasetId,tasks[0].datasetId);
 assert.equal(data.reviewerId,'fixture-reviewer-A');
 assert.equal(data.taskSha256,createHash('sha256').update(lines).digest('hex'));
 assert.deepEqual(data.decisions.map(d=>d.senseId),['finance',null]);
 assert.ok(data.decisions.every(d=>!('context' in d)), 'Reviewer file should not republish source passages');
 await page.setViewportSize({width:1440,height:900});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'1440px interface overflow');
 await page.screenshot({path:captures+'/reviewer-desktop.png',fullPage:true});
 assert.deepEqual(errors,[],'No browser JS errors');
 assert.deepEqual(external,[],'No third-party requests or uploads');
 console.log(JSON.stringify({status:'passed',screens:['390x844','1440x900'],decisions:2,
   bilingualReview:true,abstention:true,sourceTextsNotExported:true,noExternalRequests:true}));
}finally{await browser.close();await new Promise(done=>server.close(done));}
