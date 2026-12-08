#!/usr/bin/env node
// Local, offline CC-CEDICT v1 converter. No dictionary data or downloaded source is committed.
// Usage: node scripts/convert-reader-cedict.mjs INPUT_UTF8_TXT NEW_OUTPUT_DIRECTORY SHA256 VERSION
import {readFile, mkdir, writeFile, stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve, join} from 'node:path';

const [input, output, expected, version] = process.argv.slice(2);
if (!input || !output || !/^[0-9a-fA-F]{64}$/.test(expected || '') || !/^[A-Za-z0-9._-]{1,60}$/.test(version || '')) {
 console.error('Usage: node scripts/convert-reader-cedict.mjs INPUT_UTF8_TXT NEW_OUTPUT_DIRECTORY SHA256 VERSION');
 process.exit(2);
}
const size = (await stat(input)).size;
if (size <= 0 || size > 40_000_000) throw Error('Source text must be nonempty and <=40 MB. Decompress MDBG .gz locally before conversion.');
const bytes = await readFile(input);
const digest = createHash('sha256').update(bytes).digest('hex');
if (digest !== expected.toLowerCase()) throw Error('Source SHA-256 mismatch; no output written');
let raw;
try { raw = new TextDecoder('utf-8', {fatal:true}).decode(bytes); }
catch {throw Error('Source must be valid UTF-8');}
const source = {
 id:'cc-cedict', version, license:'CC-BY-SA-4.0', attribution:'CC-CEDICT community contributors / MDBG',
 sourceLanguage:'zh', supportLanguage:'en', sourceDigest:digest,
 sourceUrl:'https://www.mdbg.net/chinese/dictionary?page=cc-cedict',
 licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
 conversion:'PARENO v0.14 local unranked v1 converter; unchanged definitions; both written forms indexed'
};
const MAX_ROWS=8000, MAX_JSON_BYTES=1_650_000, MAX_LINES=300000;
const chunks=[]; let current=[], estimated=0, imported=0, skipped=0, sourceLines=0;
function flush() {if(current.length){chunks.push(current);current=[];estimated=0;}}
for(const line of raw.replace(/^\uFEFF/,'').split(/\r?\n/)){
 if (!line || line.startsWith('#')) continue;
 sourceLines++;
 if (sourceLines>MAX_LINES) throw Error('Too many dictionary rows');
 const m=line.match(/^(\S+) (\S+) \[([^\]]{1,120})\] \/(.+)\/$/u);
 if (!m) {skipped++;continue;}
 const [,traditional,simplified,reading,glosses]=m;
 const definitions=glosses.split('/').filter(Boolean);
 if (!definitions.length || definitions.length>40 || traditional.length>100 || simplified.length>100 || reading.length>120 ||
     definitions.some(v=>v.length>800)) {skipped++;continue;}
 for(const [sense,definition] of definitions.entries()){
  for(const form of new Set([traditional,simplified])){
   const row={form,senseId:String(sourceLines)+':'+String(sense+1),definition,reading};
   const bytes=Buffer.byteLength(JSON.stringify(row),'utf8')+2;
   if(bytes>MAX_JSON_BYTES/2) throw Error('Oversized dictionary entry');
   if(current.length>=MAX_ROWS || estimated+bytes>MAX_JSON_BYTES){flush();}
   current.push(row);estimated+=bytes;imported++;
  }
 }
}
flush();
if (!sourceLines || !imported || skipped>Math.max(4,Math.floor(sourceLines*0.02)) || chunks.length>80 || imported>600000)
 throw Error('Unexpected dictionary format or too many malformed entries: '+skipped+'/'+sourceLines);
const folder=resolve(output);
await mkdir(folder); // Deliberately fail if destination exists: never clobber a user's prior conversion.
const files=[];
for (let i=0; i<chunks.length; i++){
 const name='cc-cedict-'+String(i+1).padStart(3,'0')+'.json';
 const payload={schemaVersion:1,source:{...source,shardIndex:i+1,shards:chunks.length},entries:chunks[i]};
 const text=JSON.stringify(payload);
 if(Buffer.byteLength(text)>2_000_000) throw Error('Generated shard exceeded Reader 2 MB limit');
 await writeFile(join(folder,name),text);
 files.push({name,entries:chunks[i].length,bytes:Buffer.byteLength(text),sha256:createHash('sha256').update(text,'utf8').digest('hex')});
}
const manifest={format:'PARENO-Reader-v0.14-CC-CEDICT-v1-shards',source,sourceLines,skipped,entries:imported,shards:files,
 notes:'Locally derived adaptation; preserve CC BY-SA 4.0 attribution and share-alike obligations when redistributing output. No corpus is bundled in PARENO.'};
await writeFile(join(folder,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({digest,sourceLines,skipped,entries:imported,shards:files.length,output:folder}));
