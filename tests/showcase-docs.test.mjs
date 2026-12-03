import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8');
const names=['intelligent-correction','adaptive-vocabulary','cefr-reading','word-wise-dictionary','assistance-density','language-profile'];
function parseGif(b){
 assert.match(b.toString('ascii',0,6),/^GIF8[79]a$/);
 const width=b.readUInt16LE(6),height=b.readUInt16LE(8);
 let i=13,frames=0,loop=null;
 const skipBlocks=()=>{while(i<b.length){const n=b[i++];if(!n)return; i+=n}throw Error('Unterminated blocks')};
 if(b[10]&128)i+=3*(2**((b[10]&7)+1));
 while(i<b.length){
  const type=b[i++];
  if(type===0x3b)return {width,height,frames,loop};
  if(type===0x21){
   const label=b[i++];
   if(label===0xff){const len=b[i++],id=b.toString('ascii',i,i+len);i+=len;if(id==='NETSCAPE2.0'&&b[i]===3&&b[i+1]===1)loop=b.readUInt16LE(i+2);skipBlocks()}
   else skipBlocks();
  }else if(type===0x2c){
   frames++;const packed=b[i+8];i+=9;if(packed&128)i+=3*(2**((packed&7)+1));i++;skipBlocks();
  }else throw Error('Unexpected GIF block '+type);
 }
 throw Error('Missing GIF trailer');
}
test('six versioned GIFs are complete infinite loops with matching capture metadata',()=>{
 const report=JSON.parse(read('assets/demos/capture-report.json'));
 assert.equal(report.animations.length,6);
 let size=0;
 for(const name of names){
  const file=name+'.gif',entry=report.animations.find(x=>x.file===file);
  assert.ok(entry,file);
  const b=readFileSync(resolve(root,'assets/demos',file)),info=parseGif(b);
  assert.equal(info.width,1100);assert.equal(info.height,800);assert.equal(info.loop,0);
  assert.equal(info.frames,entry.frames);assert.ok(info.frames>=2);
  assert.equal(b.length,entry.bytes);assert.ok(b.length<1_500_000);
  size+=b.length;
 }
 assert.equal(size,report.totalBytes);
});
test('bilingual README embeds each actual GIF and preserves official icon and copyright',()=>{
 for(const p of ['README.md','README.zh-CN.md']){
  const s=read(p);
  for(const name of names)assert.ok(s.includes('](assets/demos/'+name+'.gif)'),p+' '+name);
  assert.ok(s.includes('src="brand/pareno-app-icon.svg"'));
  assert.ok(s.includes('© 2026 ArchIntera'));
  assert.ok(s.includes('](examples/interactive-showcase/index.html)'));
  assert.ok(s.includes('](docs/design/interaction-demos.md)'));
  for(const m of s.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)){
   const link=m[1]??m[2];if(/^(?:[a-z]+:|#|\/\/)/i.test(link))continue;
   assert.ok(existsSync(resolve(root,dirname(p),decodeURIComponent(link.split('#')[0]))),p+' missing '+link);
  }
 }
 const html=read('examples/interactive-showcase/index.html');
 assert.ok(html.includes('../../brand/pareno-app-icon.svg'));
 assert.ok(html.includes('DESIGN PROTOTYPE'));
 assert.ok(html.includes('Synthetic learner data'));
 assert.ok(existsSync(resolve(root,'brand/pareno-app-icon.svg')));
 assert.ok(!existsSync(resolve(root,'.github/workflows/showcase-capture-temporary.yml')));
});
