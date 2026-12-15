// Actual installed build; synthetic local network probes only.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,rm,mkdir,writeFile,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve('browser-wxt/.output/chrome-mv3'),temp=await mkdtemp(join(tmpdir(),'pareno-security-')),out='artifacts/browser-security-v067';await mkdir(out,{recursive:true});
let hits=0,ctx;const server=createServer((req,res)=>{hits++;res.writeHead(200,{'Access-Control-Allow-Origin':'*','Content-Type':'text/plain'});res.end('synthetic local probe')});await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/probe';
const report={schema:1,scope:'built extension pages only; synthetic loopback CSP violation probes; no native site, external processor or dependency vulnerability certification',pages:[],files:[]};
try{
 const manifest=JSON.parse(await readFile(join(root,'manifest.json'),'utf8'));assert.equal(manifest.host_permissions?.length??0,0);assert.equal(manifest.externally_connectable,undefined);assert.equal(manifest.web_accessible_resources?.length??0,0);report.csp=manifest.content_security_policy.extension_pages;
 ctx=await chromium.launchPersistentContext(temp,{headless:false,args:['--disable-extensions-except='+root,'--load-extension='+root]});
 const manager=await ctx.newPage();await manager.goto('chrome://extensions');
 const id=await manager.evaluate(async()=>{for(let i=0;i<100;i++){const list=document.querySelector('extensions-manager')?.shadowRoot?.querySelector('extensions-item-list');const item=[...(list?.shadowRoot?.querySelectorAll('extensions-item')||[])].find(x=>x.data?.name==='PARENO Browser (Development)');if(item?.data?.id)return item.data.id;await new Promise(r=>setTimeout(r,100))}return null});assert.ok(id);
 for(const name of ['popup','sidepanel']){
  const p=await ctx.newPage();await p.goto('chrome-extension://'+id+'/'+name+'.html');await p.waitForFunction(()=>document.querySelector('#target')?.options.length>0);
  const result=await p.evaluate(async url=>{
   const violations=[];const handler=e=>violations.push(e.effectiveDirective);document.addEventListener('securitypolicyviolation',handler);
   const local=await fetch(chrome.runtime.getURL('dictionary.json'));const glossary=await fetch(chrome.runtime.getURL('daily-glossary.json'));const d=await local.json(),g=await glossary.json();
   let networkBlocked=false;try{await fetch(url,{cache:'no-store'})}catch{networkBlocked=true}
   const imageBlocked=await new Promise(resolve=>{const image=document.createElement('img');image.onload=()=>{image.remove();resolve(false)};image.onerror=()=>{image.remove();resolve(true)};image.src=url;document.body.append(image)});
   await new Promise(r=>setTimeout(r,100));document.removeEventListener('securitypolicyviolation',handler);
   return {localDictionary:local.ok&&d.entries.length>0,localGlossary:glossary.ok&&g.entries.length===426,networkBlocked,imageBlocked,violations:[...new Set(violations)].sort()}
  },url);
  assert.equal(result.localDictionary,true);assert.equal(result.localGlossary,true);assert.equal(result.networkBlocked,true);assert.equal(result.imageBlocked,true);assert.ok(result.violations.includes('connect-src'),JSON.stringify(result));assert.ok(result.violations.includes('img-src'),JSON.stringify(result));report.pages.push({name,...result});await p.close();
 }
 assert.equal(hits,0,'No probe request should reach the loopback server');
 // Hash only the actual packaged files. The API inventory is a lexical indicator, not a semantic proof.
 async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const path=join(dir,e.name);if(e.isSymbolicLink())throw Error('Unexpected symlink');if(e.isDirectory())await walk(path);else if(e.isFile()){const bytes=await readFile(path),name=path.slice(root.length+1),item={path:name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};if(/\.(?:js|mjs|html)$/i.test(name)){const s=bytes.toString('utf8');item.apiIndicators=Object.fromEntries(Object.entries({fetch:/\bfetch\s*\(/g,xhr:/\bXMLHttpRequest\b/g,websocket:/\bWebSocket\b/g,beacon:/\bsendBeacon\b/g,eval:/\beval\s*\(/g,htmlSink:/\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/g}).map(([k,re])=>[k,(s.match(re)||[]).length]))}report.files.push(item)}}}
 await walk(root);report.loopbackRequests=hits;console.log(JSON.stringify({pages:report.pages,loopbackRequests:hits,packagedFiles:report.files.length}));console.log('Installed extension local resources and CSP network/image denial passed');
}finally{await writeFile(out+'/report.json',JSON.stringify(report,null,2));await ctx?.close();await new Promise(r=>server.close(r));await rm(temp,{recursive:true,force:true})}
