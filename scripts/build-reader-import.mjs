import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile,copyFile,readdir,cp,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
const core='d31c154047f72119fd2a3546107ca4588f2108e9',foliate='78914aef4466eb960965702401634c2cb348e9b1';
const root=resolve('.'),out=resolve('examples/reader-import/dist'),src=resolve('examples/reader-import'),scratch=resolve('.reader-core'),up=resolve('.reader-foliate');
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});await mkdir(join(scratch,'src'),{recursive:true});
const git=(args,cwd=root)=>execFileSync('git',args,{cwd,maxBuffer:100*1024*1024});
try{git(['cat-file','-e',core+'^{commit}'])}catch{git(['fetch','--no-tags','origin',core])}
for(const f of ['dictionary.ts','lexical-levels.ts','language-profile.ts'])await writeFile(join(scratch,'src',f),git(['show',core+':src/'+f]));
await rm(up,{recursive:true,force:true});await mkdir(up,{recursive:true});git(['init'],up);git(['remote','add','origin','https://github.com/johnfactotum/foliate-js.git'],up);git(['fetch','--depth','1','origin',foliate],up);git(['checkout','--detach','FETCH_HEAD'],up);
if(git(['rev-parse','HEAD'],up).toString().trim()!==foliate)throw Error('Unexpected Foliate revision');
const dest=join(out,'vendor/foliate');await mkdir(join(dest,'vendor'),{recursive:true});
for(const f of ['epub.js','epubcfi.js','mobi.js','fb2.js','LICENSE','README.md','package-lock.json'])await copyFile(join(up,f),join(dest,f));
for(const f of ['zip.js','fflate.js'])await copyFile(join(up,'vendor',f),join(dest,'vendor',f));
// The pinned vendor bundle is distributed alongside notices from the corresponding dependency lock.
const lock=JSON.parse(await readFile(join(up,'package-lock.json'),'utf8'));
for(const [name,license] of [['@zip.js/zip.js','ZIP-JS-LICENSE.txt'],['fflate','FFLATE-LICENSE.txt']]){
 const version=lock.packages['node_modules/'+name].version;
 const pack=JSON.parse(execFileSync('npm',['pack',name+'@'+version,'--json','--pack-destination',scratch],{encoding:'utf8'}))[0];
 const names=execFileSync('tar',['-tzf',join(scratch,pack.filename)],{encoding:'utf8'}).split('\n');
 const path=names.find(n=>/^package\/(?:LICENSE|LICENSE\.txt|LICENSE\.md)$/i.test(n));if(!path)throw Error('Dependency license missing '+name);
 await writeFile(join(dest,license),execFileSync('tar',['-xOf',join(scratch,pack.filename),path]));
}
for(const f of ['index.html','app.js','import.js','storage.js','reading-state.js','reading-selection.js','reader-lexicon.js','reader-sense-evidence.js'])await copyFile(join(src,f),join(out,f));
await copyFile('brand/pareno-reader-icon.svg',join(out,'pareno-reader-icon.svg'));
await build({entryPoints:[join(src,'dictionary-worker.ts')],outfile:join(out,'dictionary-worker.js'),bundle:true,platform:'browser',format:'esm',target:'es2022'});
await mkdir(join(out,'dictionary'),{recursive:true});for(const f of ['LICENSE.md','WNDB_License.txt','SOURCE.md'])await writeFile(join(out,'dictionary',f),git(['show',core+':datasets/dictionary/oewn/'+f]));
const archive=process.env.PARENO_OEWN_ARCHIVE;if(archive){const prepare=join(scratch,'prepare-oewn.py');await writeFile(prepare,git(['show',core+':scripts/prepare-oewn.py']));execFileSync('python3',[prepare,archive,join(out,'dictionary')],{stdio:'inherit'})}
await writeFile(join(out,'BUILD.json'),JSON.stringify({core,foliate,dictionary:archive?'OEWN 2025 WNDB supplied archive; corpus count verified on init':'not bundled',mode:'safe extracted text edition, not native Foliate paginator'},null,2));
console.log('Reader built:',out);
