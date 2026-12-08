import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, readdir, stat, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {parseReaderLexicon,mergeReaderLexiconPacks,verifyReaderLexiconManifest,lookupReaderLexicon} from '../examples/reader-import/reader-lexicon.js';

const tmp=await mkdtemp(join(tmpdir(),'pareno-cedict-test-'));
try {
 const lines=[
  '# Original synthetic v1 test entries, no third-party dictionary distributed',
  '設計 设计 [she4 ji4] /design noun/plan verb/',
  '河岸 河岸 [he2 an4] /river bank/shore/'
 ];
 for(let i=0;i<8200;i++) lines.push('詞'+i+' 词'+i+' [ci2] /original synthetic example '+i+'/');
 const source=join(tmp,'source.txt'), directory=join(tmp,'converted');
 const raw=lines.join('\n')+'\n';
 await writeFile(source,raw,'utf8');
 const digest=createHash('sha256').update(Buffer.from(raw)).digest('hex');
 const cli=join('scripts','convert-reader-cedict.mjs');
 const run=(out,sha)=>spawnSync(process.execPath,[cli,source,out,sha,'2026-test'],{encoding:'utf8'});
 const bad=run(join(tmp,'bad'),digest.replace(/^./,digest[0]==='a'?'b':'a'));
 assert.notEqual(bad.status,0,'wrong digest must fail');
 await assert.rejects(stat(join(tmp,'bad')),'mismatch must not create files');
 const ok=run(directory,digest);
 assert.equal(ok.status,0,'converter failed: '+ok.stderr);
 const manifest=JSON.parse(await readFile(join(directory,'manifest.json'),'utf8'));
 assert.equal(manifest.source.sourceDigest,digest);
 assert.equal(manifest.source.license,'CC-BY-SA-4.0');
 assert.equal(manifest.skipped,0);
 assert.ok(manifest.shards.length>=2,'large input should split into shards');
 const parts=[],sourceFiles=[];
 for(const f of manifest.shards){
  const bytes=await readFile(join(directory,f.name));
  assert.ok(bytes.length<=2_000_000,'each pack must fit the Reader file-size gate');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256,'manifest must record actual shard digest');
  const parsed=parseReaderLexicon(bytes.toString('utf8'));
  assert.equal(parsed.source.sourceDigest,digest);
  assert.equal(parsed.source.shards,manifest.shards.length);
  parts.push(parsed);
  sourceFiles.push({name:f.name,size:bytes.length,arrayBuffer:async()=>bytes});
 }
 const merged=mergeReaderLexiconPacks(parts);
 assert.equal(await verifyReaderLexiconManifest(JSON.stringify(manifest),sourceFiles,merged),true);
 const modified={...sourceFiles[0],arrayBuffer:async()=>Buffer.from('tampered but identical metadata')};
 await assert.rejects(verifyReaderLexiconManifest(JSON.stringify(manifest),[modified,...sourceFiles.slice(1)],merged),/SHA-256 mismatch/);
 assert.equal(merged.entries,manifest.entries);
 assert.equal(merged.source.shards,manifest.shards.length);
 assert.equal(lookupReaderLexicon(merged,'设计').length,2,'two unranked senses per simplified form');
 assert.equal(lookupReaderLexicon(merged,'設計').length,2,'traditional form is explicitly present');
 assert.equal(lookupReaderLexicon(merged,'河岸').length,2,'identical trad/simplified forms must not duplicate');
 assert.deepEqual(lookupReaderLexicon(merged,'not present'),[]);
 assert.throws(()=>mergeReaderLexiconPacks(parts.slice(1)),/Incomplete|Missing/);
 assert.throws(()=>mergeReaderLexiconPacks([...parts,parts[0]]),/Incomplete|Mixed|duplicated/);
 const altered=structuredClone({...parts[0],source:{...parts[0].source,sourceDigest:'0'.repeat(64)}});
 assert.throws(()=>mergeReaderLexiconPacks([altered,...parts.slice(1)]),/Mixed|source/);
 assert.notEqual(run(directory,digest).status,0,'converter must not overwrite an existing conversion');
 console.log('CC-CEDICT SHA-256, offline bounded conversion, attribution, dual forms and atomic shard checks passed');
} finally {await rm(tmp,{recursive:true,force:true});}
