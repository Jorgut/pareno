import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('standalone skill policies match and names are valid',()=>{for(const name of ['pareno-reading','pareno-conversation']){const s=read('skills/'+name+'/SKILL.md');assert.ok(s.startsWith('---\nname: '+name+'\n'));for(const f of ['profile','rendering'])assert.ok(s.includes('references/'+f+'.md'))}for(const f of ['profile','rendering'])assert.equal(read('skills/pareno-reading/references/'+f+'.md'),read('skills/pareno-conversation/references/'+f+'.md'))});
test('existing manual fixtures have unique IDs',()=>{const {cases}=JSON.parse(read('docs/research/language-layer/acceptance-cases.json'));assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);assert.ok(cases.every(c=>c.input&&c.expect))});
