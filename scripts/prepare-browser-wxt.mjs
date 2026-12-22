import {mkdir,copyFile,readFile,writeFile,rm,cp,readdir} from 'node:fs/promises';
const base='browser-wxt',source='browser-extension';
const modules=(await readdir(source)).filter(f=>f.endsWith('.mjs'));
const styles=(await readdir(source)).filter(f=>f.endsWith('.css')||f.endsWith('.svg'));
for(const name of ['popup','sidepanel']){
 const dir=base+'/entrypoints/'+name;
 await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});
 const html=await readFile(source+'/'+name+'.html','utf8');
 await writeFile(dir+'/index.html',html.replace('src="'+name+'.js"','src="./main.js"'));
 await copyFile(source+'/'+name+'.js',dir+'/main.js');
 for(const f of [...modules,...styles])await copyFile(source+'/'+f,dir+'/'+f);
 await cp(source+'/shared',dir+'/shared',{recursive:true});
 await cp(source+'/brand',dir+'/brand',{recursive:true});
}
for(const f of ['popup.html','sidepanel.html','popup.js','sidepanel.js','popup.css','sidepanel.css','lookup.mjs'])await rm(base+'/entrypoints/'+f,{force:true});
await mkdir(base+'/public',{recursive:true});
const lib=base+'/generated-worker';await rm(lib,{recursive:true,force:true});await mkdir(lib,{recursive:true});
for(const f of modules)await copyFile(source+'/'+f,lib+'/'+f);
await cp(source+'/shared',lib+'/shared',{recursive:true});
// Public module copies support the same local research diagnostics as raw MV3.
for(const f of modules)await copyFile(source+'/'+f,base+'/public/'+f);
await cp(source+'/shared',base+'/public/shared',{recursive:true});
await cp(source+'/brand',base+'/public/brand',{recursive:true});
for(const f of styles)await copyFile(source+'/'+f,base+'/public/'+f);
await copyFile(source+'/dictionary.json',base+'/public/dictionary.json');
const glossary=JSON.parse(await readFile(source+'/daily-glossary.json','utf8'));
const readerSource=await readFile(source+'/daily-reader.js','utf8');
const canonicalPolicy=(await readFile(source+'/shared/reading-support-v010.mjs','utf8')).trim().replace('export function readingSupport','function readingSupport');
const runtimePolicy=readerSource.split('/* reading-support:start */')[1]?.split('/* reading-support:end */')[0]?.trim();
if(runtimePolicy!==canonicalPolicy)throw Error('Classic content-script reading policy differs from shared policy');
const bundle='globalThis.__parenoDailyGlossary='+JSON.stringify(glossary)+';\n'+readerSource;
if(bundle!==await readFile(source+'/daily-reader-bundle.js','utf8'))throw Error('Committed runtime bundle differs from source');
await writeFile(base+'/public/daily-reader-bundle.js',bundle);

// Local Full research build, explicitly opted in by the builder.
// Always remove stale embedded data when preparing the standard Lite build.
const embedded=base+'/public/embedded-dictionary-v010';
await rm(embedded,{recursive:true,force:true});
if(process.env.PARENO_EMBEDDED_INDEX){
 const {createHash}=await import('node:crypto');
 const {join}=await import('node:path');
 const {verifyManifest}=await import('../browser-extension/shared/range-manifest-v010.mjs');
 const {BILINGUAL_PIN}=await import('../browser-extension/bilingual-store-v010.mjs');
 const root=process.env.PARENO_EMBEDDED_INDEX,bytes=await readFile(join(root,'manifest.json'));
 const m=await verifyManifest(bytes,BILINGUAL_PIN);
 if(m.distributionApproved!==false||m.definitionLocale!=='zh'||m.shards.length!==27)throw Error('Invalid local research index');
 // Verify before writing anything to the extension build directory.
 for(const sh of m.shards){const data=await readFile(join(root,sh.file));if(data.length!==sh.bytes||createHash('sha256').update(data).digest('hex')!==sh.sha256)throw Error('Embedded shard checksum mismatch: '+sh.file)}
 await mkdir(embedded,{recursive:true});await writeFile(embedded+'/manifest.json',bytes);
 for(const sh of m.shards)await copyFile(join(root,sh.file),embedded+'/'+sh.file);
 console.log('Full local research build: '+m.forms+' dictionary forms; distribution approval pending.');
}

// The complete out-of-box build bundles all four audited Chinese-gloss
// dictionaries beside the English index. Remove stale copies for standard Lite
// builds so a later build cannot silently keep an earlier optional bundle.
const bundledMulti=base+'/public/bundled-multilingual';
await rm(bundledMulti,{recursive:true,force:true});
if(process.env.PARENO_EMBEDDED_MULTILINGUAL_DIR){
 const {createHash}=await import('node:crypto');
 const {join}=await import('node:path');
 const {MULTILINGUAL_PINS}=await import('../browser-extension/multilingual-zh-v011.mjs');
 const root=process.env.PARENO_EMBEDDED_MULTILINGUAL_DIR,locales=['ja','ko','ru','es'],manifest={schema:1,locales:{}};
 for(const locale of locales){
  const pin=MULTILINGUAL_PINS[locale],file=join(root,locale+'.json'),data=await readFile(file);
  if(data.length!==pin.bytes||createHash('sha256').update(data).digest('hex')!==pin.digest)throw Error('Bundled multilingual checksum mismatch: '+locale);
  const payload=JSON.parse(data.toString('utf8'));
  if(payload.schema!==1||payload.source!=='kaikki-zhwiktionary'||payload.sourceLocale!==locale||payload.definitionLocale!=='zh'||payload.distributionApproved!==false||payload.gradeEvidence!=='none'||payload.entries?.length!==pin.headwords||payload.forms?.length!==pin.formSurfaces)throw Error('Bundled multilingual identity mismatch: '+locale);
  await mkdir(bundledMulti,{recursive:true});await copyFile(file,join(bundledMulti,locale+'.json'));
  manifest.locales[locale]={bytes:pin.bytes,digest:pin.digest,headwords:pin.headwords};
 }
 await writeFile(join(bundledMulti,'manifest.json'),JSON.stringify(manifest));
 console.log('Out-of-box multilingual build: '+locales.join(', ')+' bundled; distribution approval pending.');
}
