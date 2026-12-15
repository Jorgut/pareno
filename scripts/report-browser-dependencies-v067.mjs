// Distinguish known advisories from audit service errors. Never auto-fix or mutate dependency versions.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir='artifacts/browser-dependencies-v067',bytes=await readFile(dir+'/package-lock.candidate.json'),lock=JSON.parse(bytes),manifest=JSON.parse(await readFile('browser-wxt/package.json','utf8')),audit=JSON.parse(await readFile(dir+'/npm-audit.json','utf8')),code=Number(process.argv[2]);
assert.ok(Number.isInteger(code)&&code>=0);assert.equal(lock.lockfileVersion,3);assert.deepEqual(lock.packages[''].devDependencies,manifest.devDependencies);
const rows=Object.entries(lock.packages).filter(([path])=>path).map(([path,p])=>({path,version:p.version??null,resolved:p.resolved??null,integrity:typeof p.integrity==='string',dev:p.dev===true,hasInstallScript:p.hasInstallScript===true}));
for(const p of rows){if(p.resolved!==null){assert.ok(p.resolved.startsWith('https://registry.npmjs.org/'),'Unexpected dependency source: '+p.path);assert.ok(p.integrity,'Missing integrity: '+p.path)}}
const counts=audit.metadata?.vulnerabilities,valid=counts&&['info','low','moderate','high','critical','total'].every(k=>Number.isSafeInteger(counts[k])&&counts[k]>=0)&&!audit.error&&audit.vulnerabilities&&typeof audit.vulnerabilities==='object';
const vulnerabilities=valid?Object.entries(audit.vulnerabilities).map(([name,r])=>({name,severity:r.severity,isDirect:r.isDirect,range:r.range,fixAvailable:r.fixAvailable??null})):null;
const result={schema:1,scope:'WXT build-time and transitive npm dependencies; audit database coverage is limited; no automatic upgrades',lockSha256:createHash('sha256').update(bytes).digest('hex'),packages:rows.length,installScriptPackages:rows.filter(p=>p.hasInstallScript).map(p=>p.path),auditExit:code,auditAvailable:!!valid,counts:valid?counts:null,vulnerabilities,readyForDependencyReview:!!valid&&counts.high===0&&counts.critical===0};
await writeFile(dir+'/summary.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(!valid||counts.high>0||counts.critical>0||((code!==0)!==(counts.total>0))){console.error('Dependency audit requires review: audit unavailable, inconsistent exit status or high/critical advisory.');process.exitCode=1}
