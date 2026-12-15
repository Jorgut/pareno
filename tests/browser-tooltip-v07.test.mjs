import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../browser-extension/'+n,import.meta.url),'utf8');
test('P03 generated reader bundle matches source and parses',()=>{
 const source=read('daily-reader.js'),bundle=read('daily-reader-bundle.js');
 assert.ok(bundle.endsWith(source));assert.doesNotThrow(()=>new vm.Script(bundle));
});
test('P03 preserves original extension feedback actions and diagnostic revision',()=>{
 const source=read('daily-reader.js');
 assert.match(source,/const revision='v052-phrase-1'/);
 for(const action of ['Speak','Reset','Close'])assert.ok(source.includes("button('"+action+"'"));
 assert.ok(source.includes("['known','unfamiliar','unsure']"));
 assert.ok(source.includes('v.localService===true'));
});
