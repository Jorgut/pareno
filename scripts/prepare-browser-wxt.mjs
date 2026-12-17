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
const bundle='globalThis.__parenoDailyGlossary='+JSON.stringify(glossary)+';\n'+await readFile(source+'/daily-reader.js','utf8');
if(bundle!==await readFile(source+'/daily-reader-bundle.js','utf8'))throw Error('Committed runtime bundle differs from source');
await writeFile(base+'/public/daily-reader-bundle.js',bundle);
