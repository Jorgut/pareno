import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {lookup} from '../browser-extension/lookup.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const d=read('../browser-extension/dictionary.json'),m=read('../browser-extension/manifest.json');
test('minimal permissions and no persistent host access',()=>{assert.deepEqual(m.permissions,['activeTab','scripting','storage','sidePanel']);assert.equal(m.host_permissions,undefined);assert.equal(m.content_scripts,undefined)});
test('bundled demo matches original shared dictionary',()=>assert.deepEqual(d,read('../website/public/lab/multilingual/dictionary.json')));
test('exact language isolation and no fabricated result',()=>{assert.equal(lookup(d,'spatial perception','en','zh-Hans')[0].gloss,'空间感知');assert.equal(lookup(d,'spatial perception','de','en').length,0);assert.equal(lookup(d,'not a dictionary entry','en','zh-Hans').length,0)});
