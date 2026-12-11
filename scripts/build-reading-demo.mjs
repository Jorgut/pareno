import {build} from 'esbuild';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const html=await readFile(new URL('examples/adaptive-reading/index.html',root),'utf8');
const result=await build({entryPoints:[new URL('examples/adaptive-reading/runtime.ts',root).pathname],bundle:true,write:false,format:'iife',platform:'browser',target:'es2022'});
const marker='<!-- PARENO_RUNTIME -->';
if(!html.includes(marker))throw Error('Missing runtime marker');
const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const cmuRoot=new URL('datasets/dictionary/cmudict/',root);
const [cmu,license]=await Promise.all([readFile(new URL('cmudict.dict',cmuRoot),'utf8'),readFile(new URL('LICENSE',cmuRoot),'utf8')]);
const pack=JSON.stringify({data:cmu,license,source:'CMUdict · Carnegie Mellon University · 74790861f652b15e4ac49015a90074ad62a27690 · 2c0411740cce3e2026a80b90b650d5f6a7258164'}).replace(/</g,'\\u003c');
let oewnCode='';
const oewnDir=process.env.PARENO_OEWN_DIR;
let oewnLicense='',wordnetLicense='';
if(oewnDir){
 const {join}=await import('node:path');
 const files=await Promise.all(['data.noun','data.verb','data.adj','data.adv'].map(async name=>({name,data:await readFile(join(oewnDir,name),'utf8')})));
 [oewnLicense,wordnetLicense]=await Promise.all(['LICENSE.md','WNDB_License.txt'].map(name=>readFile(new URL('datasets/dictionary/oewn/'+name,root),'utf8')));
 const oewn=JSON.stringify({source:'Open English WordNet Team and Princeton WordNet · 2025 core · https://en-word.net/downloads · extracted WNDB records; source files unchanged',license:oewnLicense+'\n'+wordnetLicense,files}).replace(/</g,'\\u003c');
 oewnCode='globalThis.parenoBundledOEWN='+oewn+';';
}
const output=html.replace(marker,()=>'<script>globalThis.parenoBundledCMUdict='+pack+';'+oewnCode+js+'</script>');
await mkdir(new URL('examples/adaptive-reading/dist/',root),{recursive:true});
await writeFile(new URL('examples/adaptive-reading/dist/index.html',root),output);
await writeFile(new URL('examples/adaptive-reading/dist/CMUdict-LICENSE.txt',root),license);
if(oewnDir){await writeFile(new URL('examples/adaptive-reading/dist/OEWN-LICENSE.md',root),oewnLicense);await writeFile(new URL('examples/adaptive-reading/dist/WordNet-LICENSE.txt',root),wordnetLicense)}
console.log('Built standalone reading demo with CMUdict license.'+(oewnDir?' OEWN full data pack included.':''));
