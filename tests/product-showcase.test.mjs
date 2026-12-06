import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url),path=p=>new URL(p,root),read=p=>readFileSync(path(p),'utf8');
test('showcase SVG and GIF sources exist; official icon unchanged',()=>{
const l='website/public/lab/';assert.equal(read(l+'pareno-app-icon.svg'),read('brand/pareno-app-icon.svg'));
for(const n of ['hero','universal-ai','interaction-tiers','browser-extension','portable-profile','reader-devices','chat-basic','chat-enhanced','chat-native']){const s=read(l+'assets/'+n+'.svg');assert.match(s,/<svg /);assert.match(s,/© 2026 ArchIntera/);}
for(const n of ['adaptive-vocabulary','assistance-density','cefr-reading','intelligent-correction','language-profile','word-wise-dictionary','conversation-tiers','profile-consent-export','reader-annotation-modes','reader-device-layouts','reader-txt-import','reader-epub-import'])assert.match(readFileSync(path(l+'assets/'+n+'.gif')).subarray(0,6).toString(),/^GIF8[79]a$/);
for(const p of ['README.md','README.zh-CN.md']){const text=read(p);for(const m of text.matchAll(/\]\((website\/public\/lab\/[^)]+)\)/g))assert.ok(existsSync(path(m[1])),m[1]);assert.match(text,/brand\/pareno-app-icon.svg/);}
for(const p of ['index.html','reader/index.html','showcase/index.html','conversation/index.html','conversation/protocol.mjs'])assert.ok(existsSync(path(l+p)));
});

test('full chat comparison and field test registry are linked without claiming verification',()=>{const l='website/public/lab/';const page=read(l+'conversation/compare.html');assert.match(page,/import \{segments,reconstruct,basicText,negotiate\}/);assert.match(page,/Audio is unavailable/);const status=JSON.parse(read(l+'conversation/field-tests.json'));assert.equal(status.documentedSurfaces,13);assert.equal(status.entries.length,10);assert.ok(status.entries.every(x=>x.observedTier==='Basic'));assert.ok(status.entries.every(x=>x.verifiedTier===null));for(const p of ['README.md','README.zh-CN.md','website/src/pages/index.astro']){const s=read(p);for(const n of ['chat-basic.svg','chat-enhanced.svg','chat-native.svg','compare.html'])assert.ok(s.includes(n),p+' '+n)}});
