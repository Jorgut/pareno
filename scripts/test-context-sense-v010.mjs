import assert from 'node:assert/strict';
import {rankContextualSenses as rank} from '../browser-extension/shared/context-sense-v010.mjs';
const row=(id,gloss)=>({id,term:'bank',source:'kaikki-zhwiktionary',kind:'extracted-sense',version:'fixture',digest:'fixture',pos:'noun',definitions:[gloss]});
const rows=[row('finance','银行'),row('river','河岸')];
const evidence=rows.map((r,i)=>({...r,reviewed:true,cues:i?['river','water']:['loan','credit']}));
function run(text,extra={}){const start=text.indexOf('bank');return rank({text,start,end:start+4,rows,evidence,...extra})}
assert.equal(run('The bank approved the credit loan').selected.id,'finance');
assert.equal(run('The bank beside the river water').selected.id,'river');
assert.equal(run('The bank is nearby').status,'abstain');
assert.equal(run('The bank approved a loan').status,'abstain');
assert.equal(run('The bank loan credit river water').status,'abstain');
assert.equal(run('The bank. Credit loan').status,'abstain');
assert.equal(run('The bank credit loan',{pos:'verb'}).status,'abstain');
assert.equal(run('The bank credit loan',{evidence:evidence.map(e=>({...e,digest:'other'}))}).status,'abstain');
assert.equal(run('The bank credit loan',{evidence:evidence.map(e=>({...e,reviewed:false}))}).status,'abstain');
assert.equal(run('The banker approved credit loan').status,'invalid-span');
assert.throws(()=>run('The bank credit loan',{rows:[...rows,rows[0]]}));
assert.equal(run('The bank credit credit loan').score,2);
console.log('D04.3: 12 synthetic assertions passed; no independent accuracy claim.');
