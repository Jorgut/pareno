import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../browser-extension/'+n,import.meta.url),'utf8');
test('P06 theme generated artifacts remain synchronized',()=>{
 execFileSync(process.execPath,['scripts/sync-browser-design-v07.mjs','--check'],{cwd:new URL('..',import.meta.url)});
});
test('P06 extension pages share tokens and reusable controls',()=>{
 const popup=read('popup.css'),side=read('sidepanel.css'),shared=read('components-v07.css');
 assert.match(popup,/@import "\.\/design-tokens-v07\.css"/);
 assert.match(popup,/@import "\.\/components-v07\.css"/);
 assert.ok(read('sidepanel.html').includes('href="popup.css"'));
 assert.doesNotMatch(popup+side,/--paper\s*:/);
 assert.match(shared,/\.primary-action\{/);
 assert.match(shared,/\[hidden\]\{display:none!important\}/);
});

test('P06 shared SVG icons resolve locally without external web access',()=>{
 const sprite=read('icons-v07.svg');
 const names=[...sprite.matchAll(/<symbol id="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(names.length,15);assert.equal(new Set(names).size,15);
 for(const page of ['popup.html','sidepanel.html']){
  const html=read(page),refs=[...html.matchAll(/href="icons-v07\.svg#([^"]+)"/g)].map(m=>m[1]);
  assert.ok(refs.length>=4);for(const ref of refs)assert.ok(names.includes(ref),ref);
 }
 assert.doesNotMatch(sprite,/<script\b|<foreignObject\b/i);
});
