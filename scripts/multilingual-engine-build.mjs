import {readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';import {build} from 'esbuild';
const root=resolve(process.argv[2]??'artifacts/multilingual-engine/dependencies'),out=resolve('website/public/lab/multilingual/generated');await mkdir(out,{recursive:true});
const versions={'franc':'6.2.0','trigram-utils':'2.0.1','collapse-white-space':'2.1.0','n-gram':'2.0.2'};
const licenses=[];
for(const [name,version] of Object.entries(versions)){const dir=resolve(root,'node_modules',name),p=JSON.parse(await readFile(resolve(dir,'package.json'),'utf8'));if(p.version!==version||p.license!=='MIT')throw Error('Unexpected package or license '+name);licenses.push({name,version,license:p.license,dependencies:p.dependencies??{}});let content;for(const filename of ['license','LICENSE','license.md','LICENSE.md']){try{content=await readFile(resolve(dir,filename),'utf8');break}catch{}}if(!content){try{content=await readFile(resolve('docs/research/multilingual-v0.4/licenses',name+'-'+version+'.txt'),'utf8')}catch{throw Error('Missing packaged and reviewed upstream license '+name)}}if(!content.includes('Permission is hereby granted'))throw Error('Unexpected license text '+name);await writeFile(resolve(out,name+'-LICENSE.txt'),content);}
for(const p of licenses)for(const name of Object.keys(p.dependencies))if(!Object.hasOwn(versions,name))throw Error('Unreviewed dependency '+name);
await build({stdin:{contents:"export {francAll} from 'franc';",resolveDir:root,sourcefile:'franc-entry.mjs'},outfile:resolve(out,'franc.mjs'),bundle:true,format:'esm',platform:'browser',legalComments:'eof',minify:true});
await writeFile(resolve(out,'dependency-manifest.json'),JSON.stringify(licenses,null,2));console.log('ENGINE_BUILD '+JSON.stringify(licenses));
