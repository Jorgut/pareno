import {mkdir,copyFile,readFile,writeFile,rm,cp} from 'node:fs/promises';
const base='browser-wxt';
await rm(base+'/entrypoints/popup',{recursive:true,force:true});await rm(base+'/entrypoints/sidepanel',{recursive:true,force:true});
for(const f of ['popup.html','sidepanel.html','popup.js','sidepanel.js','popup.css','sidepanel.css','lookup.mjs'])await rm(base+'/entrypoints/'+f,{force:true});
await mkdir(base+'/public',{recursive:true});
for(const name of ['popup','sidepanel']){
 const dir=base+'/entrypoints/'+name;await mkdir(dir,{recursive:true});
 const html=await readFile('browser-extension/'+name+'.html','utf8');
 await writeFile(dir+'/index.html',html.replace('src="'+name+'.js"','src="./main.js"'));
 await copyFile('browser-extension/'+name+'.js',dir+'/main.js');
 for(const f of ['popup.css','lookup.mjs'])await copyFile('browser-extension/'+f,dir+'/'+f);
 if(name==='popup'){await copyFile('browser-extension/daily-site.mjs',dir+'/daily-site.mjs');await copyFile('browser-extension/reading.mjs',dir+'/reading.mjs');await mkdir(dir+'/shared',{recursive:true});await copyFile('browser-extension/shared/reading-policy-v05.mjs',dir+'/shared/reading-policy-v05.mjs');}
 if(name==='sidepanel'){await copyFile('browser-extension/daily-vocabulary-review.mjs',dir+'/daily-vocabulary-review.mjs');await copyFile('browser-extension/daily-vocabulary.mjs',dir+'/daily-vocabulary.mjs');await copyFile('browser-extension/daily-vocabulary-panel.mjs',dir+'/daily-vocabulary-panel.mjs');await copyFile('browser-extension/daily-advanced-grade-pack.mjs',dir+'/daily-advanced-grade-pack.mjs');await copyFile('browser-extension/daily-morphology-import.mjs',dir+'/daily-morphology-import.mjs');await copyFile('browser-extension/daily-grade-pack.mjs',dir+'/daily-grade-pack.mjs');await copyFile('browser-extension/daily-grade-archive.mjs',dir+'/daily-grade-archive.mjs');await copyFile('browser-extension/daily-csv-import.mjs',dir+'/daily-csv-import.mjs');await copyFile('browser-extension/daily-pack-panel.mjs',dir+'/daily-pack-panel.mjs');await copyFile('browser-extension/daily-bilingual-pack.mjs',dir+'/daily-bilingual-pack.mjs');await copyFile('browser-extension/sharded-resource-panel.mjs',dir+'/sharded-resource-panel.mjs');await copyFile('browser-extension/sharded-resource-adapters.mjs',dir+'/sharded-resource-adapters.mjs');await copyFile('browser-extension/core-settings-panel.mjs',dir+'/core-settings-panel.mjs');await copyFile('browser-extension/parallel-panel.mjs',dir+'/parallel-panel.mjs');await copyFile('browser-extension/sidepanel.css',dir+'/sidepanel.css');await cp('browser-extension/shared',dir+'/shared',{recursive:true});await copyFile('browser-extension/speech.mjs',dir+'/speech.mjs');await copyFile('browser-extension/full-index.mjs',dir+'/full-index.mjs');await copyFile('browser-extension/chinese-index.mjs',dir+'/chinese-index.mjs');await copyFile('browser-extension/resource-adapters.mjs',dir+'/resource-adapters.mjs');await copyFile('browser-extension/japanese-research-index.mjs',dir+'/japanese-research-index.mjs');}
}
await copyFile('website/public/lab/multilingual/dictionary.json',base+'/public/dictionary.json');
await copyFile('browser-extension/daily-glossary.json',base+'/public/daily-glossary.json');

const glossary=JSON.parse(await readFile('browser-extension/daily-glossary.json','utf8'));
await writeFile(base+'/public/daily-reader-bundle.js','globalThis.__parenoDailyGlossary='+JSON.stringify(glossary)+';\n'+await readFile('browser-extension/daily-grade-policy.js','utf8')+'\n'+await readFile('browser-extension/daily-morphology.js','utf8')+'\n'+await readFile('browser-extension/daily-context-hints.js','utf8')+'\n'+await readFile('browser-extension/daily-text-runs.js','utf8')+'\n'+await readFile('browser-extension/daily-reader.js','utf8'));
