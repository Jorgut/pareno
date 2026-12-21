import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../browser-extension/'+n,import.meta.url),'utf8');
test('P07.1 inflection inventory is deterministic and source synchronized',()=>{
 const {aliases}=JSON.parse(read('daily-inflections-v07.json'));
 const source=read('daily-reader.js');
 const embedded=source.match(/\/\* morphology:start \*\/([\s\S]+?)\/\* morphology:end \*\//);
 assert.ok(embedded);assert.deepEqual(JSON.parse(embedded[1]),aliases);
 const terms=new Set(JSON.parse(read('daily-glossary.json')).entries.map(e=>e.term));
 assert.equal(Object.keys(aliases).length,56);
 for(const [surface,lemma] of Object.entries(aliases)){assert.ok(terms.has(lemma));assert.ok(!terms.has(surface));assert.match(surface,/^[a-z]+$/)}
 assert.ok(read('daily-reader-bundle.js').endsWith(source));
});
test('P07.1 canonical learning keys and exact-form precedence are retained',()=>{
 const s=read('daily-reader.js');
 assert.match(s,/const exact=single.get\(surface\);if\(exact\)return exact/);
 assert.match(s,/row\?\.source==='editorial'/);
 assert.match(s,/feedbackState\(row\)/);
 assert.match(s,/function feedbackState\(r\)\{const current=feedback\.get\(feedbackKey\(r\)\)/);
 assert.match(s,/data-pareno-surface/);
});
