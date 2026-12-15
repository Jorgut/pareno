import {readFile,readdir,stat} from 'node:fs/promises';import {join,resolve} from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const root=resolve(process.env.PARENO_STORE_ROOT||'browser-wxt/.output/chrome-mv3');
const ledger=JSON.parse(await readFile('docs/release/chrome-browser/acceptance.json','utf8'));
const required=['grade-fixture','bilingual-csv','real-site','native-permission','mac-tts','first-run','lexical-rights','privacy','security','listing','package','publisher'];
assert.equal(ledger.schema,1);assert.deepEqual(ledger.gates.map(g=>g.id).sort(),required.sort());
for(const g of ledger.gates){assert.ok(['pass','blocked'].includes(g.state));assert.ok(g.state==='pass'?g.evidence&&g.scope:g.reason)}
const m=JSON.parse(await readFile(join(root,'manifest.json'),'utf8'));
assert.equal(m.manifest_version,3);assert.deepEqual([...new Set(m.permissions)].sort(),['activeTab','scripting','sidePanel','storage'].sort());assert.equal(m.host_permissions?.length??0,0);assert.deepEqual(m.optional_host_permissions,['https://*/*']);assert.equal(m.content_scripts?.length??0,0);assert.equal(m.content_security_policy?.extension_pages,"script-src 'self'; object-src 'none'; connect-src 'self'; img-src 'self' data: blob:; frame-src 'none'; base-uri 'none'; form-action 'none'");assert.equal(m.externally_connectable,undefined);assert.equal(m.web_accessible_resources?.length??0,0);
const paths=[];async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const path=join(dir,e.name);if(e.isSymbolicLink())throw Error('Unexpected symlink in build');if(e.isDirectory())await walk(path);else if(e.isFile())paths.push(path)}}await walk(root);
const inventory=[];for(const p of paths.sort()){const rel=p.slice(root.length+1),s=await stat(p);if(/(^|\/)(ecdict\.csv|candidate\.json|cefr-daily-v052\.json|\d{5}\.json|[^/]+\.sqlite|[^/]+\.zip)$/i.test(rel))throw Error('Research corpus artifact in extension package: '+rel);inventory.push({path:rel,bytes:s.size,sha256:createHash('sha256').update(await readFile(p)).digest('hex')})}
const blocked=ledger.gates.filter(g=>g.state!=='pass').map(g=>({id:g.id,reason:g.reason}));
if(/development|prototype|pilot/i.test(m.name+' '+m.description))blocked.push({id:'development-metadata',reason:'Development metadata must be replaced for reviewed store build'});
if(!m.icons?.['128'])blocked.push({id:'store-icon',reason:'128px manifest icon not configured'});else await stat(join(root,m.icons['128']));
const report={schema:1,mode:process.argv.includes('--require-ready')?'release-gate':'audit-only',manifest:{name:m.name,version:m.version,permissions:m.permissions,optionalHosts:m.optional_host_permissions},inventory,blocked,ready:blocked.length===0};
console.log(JSON.stringify(report,null,2));
if(process.argv.includes('--require-ready')&&blocked.length){console.error('Store submission blocked. Resolve all listed gates; audit-only success is not approval.');process.exitCode=1}
