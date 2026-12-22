import test from 'node:test';
import assert from 'node:assert/strict';
import {activationStatus, reviewOutput} from '../examples/conversation-adapters/activation.mjs';

const current = {host:'chatgpt-chat', revision:'r1', session:'one',
  languageMatches:true, correctionOK:true, requestedFormatOK:true,
  unsolicitedTranslation:false, duplicateGloss:false, unsolicitedList:false, unsolicitedQuiz:false};
const fresh = {...current, session:'two', withoutSetup:true, preferencesReadBack:true};
const pass = {host:current.host, revision:'r1', scope:'account', installed:true,
  enabled:true, preferencesReadBack:true, conflict:false, current, fresh};

test('all five checks must be independently verified', () => {
  assert.equal(activationStatus(pass).globalVerified,true);
  for (const key of Object.keys(pass)) {
    assert.equal(activationStatus({...pass,[key]:undefined}).globalVerified,false,key);
  }
  for (const patch of [{scope:'local'}, {conflict:true}, {installed:'true'}, {enabled:false},
    {current:{...current,correctionOK:false}}, {preferencesReadBack:false}]) {
    assert.equal(activationStatus({...pass,...patch}).globalVerified,false);
  }
  assert.equal(activationStatus({memorySaved:true}).globalVerified,false);
});

test('fresh session must independently pass under the same configuration', () => {
  for (const patch of [{session:'one'}, {host:'codex'}, {revision:'old'}, {withoutSetup:false},
    {preferencesReadBack:false}, {unsolicitedTranslation:true}, {languageMatches:false}]) {
    assert.equal(activationStatus({...pass,fresh:{...fresh,...patch}}).globalVerified,false);
  }
});

test('immersion regression and explicit bilingual override', () => {
  for (const key of ['unsolicitedTranslation','duplicateGloss','unsolicitedList','unsolicitedQuiz']) {
    assert.equal(reviewOutput({...current,[key]:true}),false);
  }
  assert.equal(reviewOutput({...current,requestedFormatOK:false}),false);
  assert.equal(reviewOutput({...current,requestedFormatOK:true,unsolicitedTranslation:false}),true);
  assert.equal(reviewOutput({}),undefined);
});
