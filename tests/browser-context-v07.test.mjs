import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {editorialContextSenses,contextualEvidence} from '../browser-extension/daily-context-v07.mjs';
const read=n=>readFileSync(new URL('../browser-extension/'+n,import.meta.url),'utf8');
const glossary=new Map(JSON.parse(read('daily-glossary.json')).entries.map(x=>[x.term,{...x,source:'editorial'}]));
function evaluate(term,sentence){const at=sentence.toLowerCase().indexOf(term);return contextualEvidence(glossary.get(term),sentence,at,at+term.length)}
test('P07.4 original sense candidates preserve all existing glosses',()=>{
 assert.equal(Object.keys(editorialContextSenses).length,7);
 for(const [term,senses] of Object.entries(editorialContextSenses))assert.equal(senses.map(x=>x.gloss).join('；'),glossary.get(term).gloss);
});
test('P07.4 controlled contrast cases rank with explicit evidence',()=>{
 for(const [term,text,expected] of [
 ['architecture','Software system architecture with database modules.','架构'],
 ['architecture','Building design architecture with facade materials.','建筑学'],
 ['deduction','Tax deduction reduces taxable income.','扣除'],
 ['deduction','Logical deduction from premises and reasoning.','演绎推理'],
 ['regression','Linear regression model prediction.','回归'],
 ['regression','Development regression and loss of skills.','退化'],
 ['acquisition','Company acquisition and corporate merger.','收购'],
 ['acquisition','Customer acquisition through marketing and signups.','获取'],
 ['friction','Surface friction and resistance during motion.','摩擦'],
 ['friction','Checkout friction creates workflow obstacles.','阻碍']]){
  const r=evaluate(term,text);assert.equal(r?.kind,'tentative',text);assert.equal(r.gloss,expected,text);assert.ok(r.evidence.length>=2);
  assert.deepEqual(Object.keys(r).sort(),['evidence','gloss','kind']);
 }
});
test('P07.4 missing, tied, unrelated sentence and noneditorial evidence abstains',()=>{
 for(const text of ['Equity matters.','Equity shares ownership fairness equality.','Shares ownership. Equity matters.','Equity shares.'])assert.deepEqual(evaluate('equity',text),{kind:'abstain'},text);
 assert.equal(contextualEvidence({...glossary.get('equity'),source:'ECDICT'},'equity',0,6),null);
 assert.equal(contextualEvidence(glossary.get('equity'),'equity',0,99),null);
});
test('P07.4 embedded runtime synchronizes existing shared ranker and editorial module',()=>{
 const source=read('daily-reader.js');
 const embedded=source.split('/* context-runtime:start */\n')[1]?.split('\n/* context-runtime:end */')[0];
 const expected=read('shared/contextual-v04d.mjs').replace('export function rankContext','function rankContext').trim()+'\n'+read('daily-context-v07.mjs').replace(/^\/\/ Original[^\n]*\nimport[^\n]*\n/,'').replace('export const editorialContextSenses','const editorialContextSenses').replace('export function contextualEvidence','function contextualEvidence').trim();
 assert.equal(embedded,expected);
 assert.ok(read('daily-reader-bundle.js').endsWith(source));
});
