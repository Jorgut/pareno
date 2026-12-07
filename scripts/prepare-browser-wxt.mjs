import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('browser-wxt/entrypoints',{recursive:true});await mkdir('browser-wxt/public',{recursive:true});
for(const f of ['popup.html','sidepanel.html','popup.js','sidepanel.js','popup.css','sidepanel.css','lookup.mjs'])await copyFile('browser-extension/'+f,'browser-wxt/entrypoints/'+f);
// Always bundle canonical repository dictionary, not a separately maintained copy.
await copyFile('website/public/lab/multilingual/dictionary.json','browser-wxt/public/dictionary.json');
