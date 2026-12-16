import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
test('Browser-specific master preserves family lines and uses annotation parentheses',()=>{
 const master=read('brand/pareno-browser-icon.svg').toString();
 assert.equal(master,read('browser-extension/brand/browser-icon.svg').toString());
 const family=read('brand/pareno-app-icon.svg').toString();
 assert.equal((master.match(/<rect x=.*?\/>/g)||[]).join('\n'),(family.match(/<rect x=.*?fill="#F4EFE4"\/>/g)||[]).join('\n'));
 assert.match(master,/M 760 655 Q 705 751 760 847 M 840 655 Q 895 751 840 847/);
 assert.doesNotMatch(master,/<rect x="740" y="628"/);
});
test('Manifest references exact rendered Browser icons',()=>{
 const manifest=JSON.parse(read('browser-extension/manifest.json'));
 const hashes={16:'c05f809bf4ab0e4a5b69eb0ef8456ebed5809e665a48a54535ea8a3ed7e54034',32:'9e10f6e82afea578d89ae4b8ed4d02da1a8e39f290355b2b5149c85e80c2c8f0',48:'23178c9c7d8fa7ce5dd7b22950d21045ffd3519a7d0915956242c46f4b52d9d5',128:'c3fdd3210e9484c3045b0bcf2a1383b7697d98b7cc79b6c8e519fad94c109701'};
 for(const [size,hash] of Object.entries(hashes)){const p='brand/icon-'+size+'.png';assert.equal(manifest.icons[size],p);assert.equal(manifest.action.default_icon[size],p);const png=read('browser-extension/'+p);assert.equal(png.readUInt32BE(16),Number(size));assert.equal(png.readUInt32BE(20),Number(size));assert.equal(createHash('sha256').update(png).digest('hex'),hash)}
});

test('Conversation reuses the exact Browser asset rather than a separate design',()=>{
 assert.deepEqual(read('website/public/lab/pareno-browser-icon.svg'),read('brand/pareno-browser-icon.svg'));
 for(const page of ['index','interactive','v03']){
  const html=read('website/public/lab/conversation/'+page+'.html').toString();
  assert.ok(html.includes('src="../pareno-browser-icon.svg"'));
  assert.ok(!html.includes('src="../pareno-app-icon.svg"'));
 }
});
