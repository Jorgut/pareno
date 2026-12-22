import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = name => readFileSync(new URL('../browser-extension/'+name,import.meta.url),'utf8');
const html=read('sidepanel.html'),css=read('sidepanel.css'),js=read('sidepanel.js');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const required=["target","support","term","lookup","voice","speak","stop-speech","speech-status","pack","install","remove","pack-status","full-pack","full-install","full-remove","full-progress","full-status","chinese-pack","chinese-install","chinese-remove","chinese-progress","chinese-status","japanese-pack","japanese-install","japanese-remove","japanese-progress","japanese-status","daily-dictionary","daily-pack-file","daily-pack-install","daily-pack-remove","daily-pack-status","shard-locale","shard-files","shard-install","shard-remove","shard-progress","shard-status","context","results","parallel","parallel-source","parallel-target","parallel-original","parallel-translation","parallel-confirm","parallel-preview","parallel-mode","parallel-clear","parallel-status","parallel-output","core-export","core-file","core-preview","core-summary","core-apply","core-status","export","backup","preview","merge","backup-status","items"];
test('V0.7 panel preserves existing control and resource IDs',()=>{
 assert.equal(ids.length,new Set(ids).size);
 for(const id of required) assert.ok(ids.includes(id),id);
 for(const m of js.matchAll(/\bel\('([^']+)'\)/g)) assert.ok(ids.includes(m[1]),m[1]);
});
test('V0.7 panel provides four navigable sections and keeps daily dictionary deep link',()=>{
 for(const id of ['panel-lookup','panel-learning','panel-resources','panel-settings']){
 assert.ok(ids.includes(id));assert.ok(html.includes('href="#'+id+'"'));
 }
 assert.match(html,/<details id="daily-dictionary">/);
 assert.match(html,/<section id="results" aria-live="polite">/);
 assert.match(html,/<script type="module" src="sidepanel\.js"><\/script>/);
 assert.doesNotMatch(html,/\son(?:click|change|load)\s*=/i);
});
test('V0.7 panel keeps resource controls, local-only forms and accessible theme styles',()=>{
 const fileInputs=[...html.matchAll(/<input\b[^>]*\btype="file"[^>]*>/g)].map(m=>m[0].match(/\bid="([^"]+)"/)?.[1]);
 assert.deepEqual(fileInputs,['daily-feedback-file','backup','multi-zh-file','krdict-band-file','study-file','advanced-grade-file','bilingual-files','freedict-file','daily-pack-file','pack','full-pack','chinese-pack','japanese-pack','shard-files','core-file']);
 for(const id of ["freedict-dictionary","freedict-file","freedict-install","freedict-remove","freedict-status","bilingual-dictionary","bilingual-files","bilingual-install","bilingual-remove","bilingual-status"])assert.ok(ids.includes(id),id);
 assert.match(html,/<input\b(?=[^>]*\bid="parallel-confirm")(?=[^>]*\btype="checkbox")[^>]*>/);
 assert.match(read('design-tokens-v07.css'), /@media\(prefers-color-scheme:dark\)\{\:is\(\.browser-popup,\.browser-panel\)/);
 assert.match(css,/\.browser-panel :is\(button,select,input,textarea,a,summary\):focus-visible/);
});
