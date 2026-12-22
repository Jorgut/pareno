import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewNative} from '../examples/conversation-adapters/native-review.mjs';
const client={host:'chatgpt-chat',device:'iOS',build:'test'};
const a={...client,session:'a',evidence:'1',reviewed:true,flow:true,conceptPanel:true,wordAudio:true};
const b={...a,session:'b',evidence:'2',fresh:true};
test('host highlights never imply authored targets or audio',()=>{
  const r=reviewNative(client,[a,b]);
  assert.equal(r.conceptPanel,'verified');
  for(const k of ['targetControl','wordAudio','glossDetails']) assert.equal(r[k],'unverified');
});
test('independent fresh evidence on the same client only',()=>{
  for(const patch of [{build:'other'},{device:'Web'},{fresh:false},{session:' a '},{evidence:'1'},{reviewed:false}])
    assert.equal(reviewNative(client,[a,{...b,...patch}]).flow,'unverified');
  assert.equal(reviewNative(client,[a,{...b,flow:false}]).flow,'failed');
});
test('audio requires audible confirmation per action',()=>{
  const r=reviewNative(client,[a,b].map(t=>({...t,heard:{wordAudio:true},exampleAudio:true})));
  assert.equal(r.wordAudio,'verified');
  assert.equal(r.exampleAudio,'unverified');
});
