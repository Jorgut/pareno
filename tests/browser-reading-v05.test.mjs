import test from 'node:test';import assert from 'node:assert/strict';import {readingEntries} from '../browser-extension/reading.mjs';
const d={id:'x',version:'1',entries:[{lang:'en',term:'space',senseId:'1',glosses:{'zh-Hans':'空间'}},{lang:'en',term:'bank',senseId:'2',glosses:{'zh-Hans':'银行'}},{lang:'en',term:'bank',senseId:'3',glosses:{'zh-Hans':'河岸'}}]};
test('ambiguous terms excluded and exact known sense skipped',()=>{assert.deepEqual(readingEntries(d,'en','zh-Hans',[],'h').map(x=>x.term),['space']);assert.equal(readingEntries(d,'en','zh-Hans',[{locale:'en',source:'x',version:'1',digest:'h',id:'1',state:'known'}],'h').length,0);assert.equal(readingEntries(d,'en','en',[],'h').length,0)});

test('missing translation does not make ambiguous source unambiguous',()=>{const x={...d,entries:[...d.entries.slice(0,2),{...d.entries[2],glosses:{}}]};assert.deepEqual(readingEntries(x,'en','zh-Hans',[],'h').map(x=>x.term),['space'])});
