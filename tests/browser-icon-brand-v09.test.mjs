import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const hash=p=>createHash('sha256').update(read(p)).digest('hex');
test('approved V1.3 independent masters and common geometry',()=>{
 const browser=read('brand/pareno-browser-icon.svg').toString(),conversation=read('brand/pareno-conversation-icon.svg').toString();
 assert.equal(hash('brand/pareno-browser-icon.svg'),'a96501d1213150c283c1f22cbb81a519f99a337c30a9112c56fa3b836118eab7');
 assert.equal(hash('brand/pareno-conversation-icon.svg'),'267d0148d9163dd0fa0a94e53424b7d268a88974c170c95a12889402e4667723');
 assert.notEqual(browser,conversation);
 assert.deepEqual(read('browser-extension/brand/browser-icon.svg'),read('brand/pareno-browser-icon.svg'));
 assert.deepEqual(read('website/public/lab/pareno-browser-icon.svg'),read('brand/pareno-browser-icon.svg'));
 assert.deepEqual(read('website/public/lab/pareno-conversation-icon.svg'),read('brand/pareno-conversation-icon.svg'));
 const bars=s=>s.match(/<rect x=.*?\/>/g);
 assert.deepEqual(bars(browser),bars(conversation));
 for(const [i,w] of [624,320,480].entries())assert.ok(browser.includes('x="200" y="'+(336+i*168)+'" width="'+w+'" height="80" rx="40"'));
 assert.equal(browser.match(/<path d="M590[^"]+"/)?.[0],conversation.match(/<path d="M590[^"]+"/)?.[0]);
 assert.doesNotMatch(browser,/<text\b/);assert.doesNotMatch(conversation,/<text\b/);
});
test('native package uses exact approved V1.3 PNGs',()=>{
 const manifest=JSON.parse(read('browser-extension/manifest.json'));
 const hashes={16:'2eb4aa4987c9c48949556160d730021fae039ed3933958604498f76781a86eb4',32:'659de318640efaeccae727f0757546e5dcf8d124f8b9d9f81bbfa934d6e98b28',48:'7568d4b617313819c71d82bc68161ba4fdd59ec4ea70cf006ca205743d2e9011',128:'27e06e18d0bff4ee68445ec3c91126ff5d2b4c281c0191c7a5f2b6eccc1f31d7'};
 for(const [size,digest] of Object.entries(hashes)){const p='brand/icon-'+size+'.png';assert.equal(manifest.icons[size],p);assert.equal(manifest.action.default_icon[size],p);const png=read('browser-extension/'+p);assert.equal(png.readUInt32BE(16),Number(size));assert.equal(png.readUInt32BE(20),Number(size));assert.equal(hash('browser-extension/'+p),digest)}
});
test('Conversation uses its own approved asset',()=>{
 for(const page of ['index','interactive','v03']){
  const html=read('website/public/lab/conversation/'+page+'.html').toString();
  assert.ok(html.includes('src="../pareno-conversation-icon.svg"'));
  assert.ok(!html.includes('src="../pareno-browser-icon.svg"'));
 }
});
