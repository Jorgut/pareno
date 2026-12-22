import test from 'node:test';
import assert from 'node:assert/strict';
import {conflicts,diagnose,inspectReplies,localParity} from '../examples/conversation-adapters/diagnose.mjs';
const replies=["I’d like to test it out. Try a route（路线）.",'动线是人行走的路线。','Circulation means movement. 动线指移动路径。','Circulation describes movement.'];
test('standing rules and exceptions',()=>{
  assert.deepEqual(conflicts(['Answer the question in both languages','请使用双语回答问题','Reply bilingually only when requested','不要双语回答']),[1,2]);
});
test('detect mirrored paragraphs, missing correction and extras',()=>{
  assert.deepEqual(inspectReplies(replies),[]);
  assert.deepEqual(inspectReplies(['Try now. [现在试试]\n- word /w/ 词',...replies.slice(1)]),
    ['check-correction','check-language-1','check-extras-1']);
  assert.deepEqual(inspectReplies([...replies.slice(0,3),'Try again. 再试一次。']),['check-language-4']);
});
test('no raw replies or false certification',()=>{
  const current={session:'a',replies};
  const report=diagnose({current,fresh:{session:'b',withoutSetup:true,replies}});
  assert.equal(report.separateSession,true);
  assert.equal(report.globalVerified,false);
  assert.equal(JSON.stringify(report).includes('路线'),false);
  assert.equal(diagnose({current,fresh:{...current,withoutSetup:true}}).separateSession,false);
  assert.deepEqual(inspectReplies([]),['incomplete']);
});
test('verify local files independently of host',()=>{
  assert.equal(localParity('skills/pareno-conversation'),'matched');
  assert.equal(localParity('missing'),'unreadable');
});

test('partial sessions still expose visible defects',()=>{
  assert.deepEqual(inspectReplies(["I'd like to test it out. [我想试一下。]"]),['incomplete','check-language-1']);
});
