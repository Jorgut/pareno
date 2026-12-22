import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dailySnapshot,DAILY_PREFIX} from '../browser-extension/daily-feedback-backup-v07.mjs';
const read=p=>readFileSync(new URL('../browser-extension/'+p,import.meta.url),'utf8');
test('general editorial expansion retains prior source identity and unique entries',()=>{
 const g=JSON.parse(read('daily-glossary.json'));
 const newRows=g.entries.filter(e=>e.sourceVersion==='0.9.0-general-draft-1');
 assert.equal(newRows.length,194);assert.equal(g.entries.length,450);
 assert.equal(new Set(g.entries.map(e=>e.term)).size,g.entries.length);
 for(const e of newRows){assert.match(e.term,/^[a-z][a-z' -]*$/);assert.match(e.gloss,/[\u3400-\u9fff]/);assert.equal(e.grade,undefined);assert.ok(e.gloss.length<=320)}
 assert.equal(read('daily-reader-bundle.js'),'globalThis.__parenoDailyGlossary='+JSON.stringify(g)+';\n'+read('daily-reader.js'));
 const snapshot=dailySnapshot({[DAILY_PREFIX+'editorial-0.9.0-general-draft-1:focus']:'known',[DAILY_PREFIX+'editorial-0.5.1-editorial-1:empirical']:'unsure'});
 assert.equal(snapshot.items.length,2);
});
