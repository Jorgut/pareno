import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createImmersion} from '../examples/conversation-adapters/immersion.mjs';
import {conflicts,inspectReplies} from '../examples/conversation-adapters/diagnose.mjs';

const input = (overrides={}) => ({text:'Wayfinding, then seating.',enabled:true,protectedRanges:[],
  candidates:[{start:0,end:10,lemma:'wayfinding',exact:'Wayfinding',gloss:'寻路',
    level:'B2',senseId:'navigation',...overrides}]});
const plain = input().text;
const assisted = 'Wayfinding（寻路）, then seating.';
test('persistent templates agree and avoid mandatory bilingual output',()=>{
  const read = name => readFileSync('skills/pareno-conversation/references/'+name+'.md','utf8');
  const rule = read('AGENTS.snippet').split('\n').find(x=>x.startsWith('I opt in'));
  assert.match(rule,/by default in every new chat/);
  for (const name of ['chatgpt-chat','chatgpt-work']) assert.ok(read('adapters/'+name).includes(rule));
  assert.deepEqual(conflicts([rule,'请使用双语回答问题','Answer in both languages']),[2,3]);
});
test('sense history survives 100 simulated turns, resets between sessions',()=>{
  const render=createImmersion();
  assert.equal(render(input()),assisted);
  for(let i=0;i<100;i++) assert.equal(render(input()),plain);
  assert.equal(render(input({senseId:'other'})),assisted);
  assert.equal(render(input(),{repeat:true}),assisted);
  assert.equal(createImmersion()(input()),assisted);
});
test('explicit vocabulary feedback overrides reading threshold',()=>{
  const render=createImmersion();
  assert.equal(render(input({state:'known'}),{reading:'A1'}),plain);
  assert.equal(render(input(),{reading:'C1'}),plain);
  assert.equal(render(input({state:'unfamiliar'}),{reading:'C1'}),assisted);
});
test('headings, tables and protected content preserve source',()=>{
  const render=createImmersion();
  assert.equal(render(input(),{heading:true}),plain);
  assert.equal(render(input({gloss:'在空间中寻找路径'}),{table:true}),plain);
  assert.equal(render({...input(),protectedRanges:[[0,10]]}),plain);
  assert.equal(render({...input(),clean:true}),plain);
  assert.equal(render(input(),{table:true}),assisted);
});
test('distinguish translation, mixed heading, spacing and continuity',()=>{
  const inspect = reply => inspectReplies(["I'd like to test it out.",'动线设计','Circulation 动线',reply]);
  assert.deepEqual(inspect('Read on. [继续阅读。]'),['check-language-4']);
  assert.ok(inspect('Cognitive load | 认知负荷').includes('check-heading-4'));
  assert.deepEqual(inspect('Autonomy （自主性） .'),['check-spacing-4']);
  assert.deepEqual(inspect('We support autonomy（自主性）.'),[]);
});
