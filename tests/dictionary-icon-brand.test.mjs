import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const digest=p=>createHash('sha256').update(read(p)).digest('hex');
test('Dictionary B2 approved master and static copy are exact',()=>{
 const path='brand/pareno-dictionary-icon.svg',svg=read(path).toString();
 assert.equal(digest(path),'b914beac355c8e0b992b54eba0299127a2795ea3eb5eff4348c66ca638e91716');
 assert.deepEqual(read(path),read('website/public/pareno-dictionary-icon.svg'));
 assert.match(svg,/viewBox="0 0 1024 1024"/);
 assert.match(svg,/rx="224" fill="#12100D"/);
 assert.match(svg,/id="d-bowl"/);assert.match(svg,/id="book-page"/);
 assert.equal((svg.match(/A 40 40 /g)||[]).length,7);
 assert.match(svg,/A 296 296 /);assert.match(svg,/A 148 148 /);
 assert.doesNotMatch(svg,/<(?:text|image|script)\b/);
});
test('Dictionary small-size raster samples match approved bytes',()=>{
 for(const [n,h] of Object.entries({16:'7a7dd9b6d24b367f784e1c24eefe23aba1a70837f76b092e52f5c862eeacc7c3',32:'8680eb7bc562fe245b225949d0255881e2e9b68fefd13e13ecae755c7efa30cb',48:'8ed1d860f5068bed1d60ec39c5b8da7b79f87c3cd74bdf36321a34768d3b56b7'})){
  const path='brand/dictionary/icon-'+n+'.png',png=read(path);
  assert.equal(png.readUInt32BE(16),Number(n));assert.equal(png.readUInt32BE(20),Number(n));assert.equal(digest(path),h);
 }
});
test('Both repository homepages reference the approved Dictionary master',()=>{
 for(const p of ['README.md','README.zh-CN.md']){const s=read(p).toString();assert.ok(s.includes('src="brand/pareno-dictionary-icon.svg"'));assert.ok(s.includes('docs/design/icon-system-v1.3.md'))}
});
