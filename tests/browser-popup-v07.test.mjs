import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL('../browser-extension/'+name, import.meta.url), 'utf8');
const html = read('popup.html'), css = read('popup.css'), js = read('popup.js');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
const required = ['daily-site','daily-on','daily-off','daily-check','daily-dictionary','daily-status','target','support','read','float','side','level','unknown-grades','density','annotate','restore','status','selection','results','save','items','clear'];
test('V0.7 popup preserves all runtime controls and unique IDs', () => {
 assert.equal(new Set(ids).size, ids.length);
 for (const id of required) assert.equal(ids.filter(x => x === id).length, 1, id);
 for (const match of js.matchAll(/\bel\('([^']+)'\)/g)) assert.ok(ids.includes(match[1]), match[1]);
});
test('V0.7 popup exposes live feedback and retains external script CSP pattern', () => {
 for (const id of ['status','daily-status']) assert.match(html, new RegExp('id="'+id+'"[^>]*role="status"[^>]*aria-live="polite"'));
 assert.match(html, /<script type="module" src="popup\.js"><\/script>/);
 assert.doesNotMatch(html, /\son(?:click|change|load)\s*=/i);
});
test('V0.7 popup styles are scoped, support dark mode and keyboard focus', () => {
 assert.match(html, /<body class="browser-popup">/);
 assert.match(read('design-tokens-v07.css'), /@media\(prefers-color-scheme:dark\)\{\:is\(\.browser-popup,\.browser-panel\)/);
 assert.match(css, /\.browser-popup :is\(button,select,input\):focus-visible/);
 assert.doesNotMatch(css, /\.browser-popup[^{}]*(?:reading-status|#status):empty[^{}]*\{[^{}]*display\s*:\s*none/);
});
