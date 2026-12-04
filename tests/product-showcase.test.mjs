import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url),path=p=>new URL(p,root),read=p=>readFileSync(path(p),'utf8');
test('showcase SVG and GIF sources exist; official icon unchanged',()=>{
const l='website/public/lab/';assert.equal(read(l+'pareno-app-icon.svg'),read('brand/pareno-app-icon.svg'));
for(const n of ['hero','universal-ai','interaction-tiers','browser-extension','portable-profile','reader-devices']){const s=read(l+'assets/'+n+'.svg');assert.match(s,/<svg /);assert.match(s,/© 2026 ArchIntera/);}
for(const n of ['adaptive-vocabulary','assistance-density','cefr-reading','intelligent-correction','language-profile','word-wise-dictionary','conversation-tiers','profile-consent-export','reader-annotation-modes','reader-device-layouts','reader-txt-import','reader-epub-import'])assert.match(readFileSync(path(l+'assets/'+n+'.gif')).subarray(0,6).toString(),/^GIF8[79]a$/);
for(const p of ['README.md','README.zh-CN.md']){const text=read(p);for(const m of text.matchAll(/\]\((website\/public\/lab\/[^)]+)\)/g))assert.ok(existsSync(path(m[1])),m[1]);assert.match(text,/brand\/pareno-app-icon.svg/);}
for(const p of ['index.html','reader/index.html','showcase/index.html','conversation/index.html','conversation/protocol.mjs'])assert.ok(existsSync(path(l+p)));
});
