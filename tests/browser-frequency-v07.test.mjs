import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyStatusText} from '../browser-extension/daily-site.mjs';
test('P07.2 frequency diagnostics do not imply CEFR levels',()=>{
 const state={state:'annotated',annotations:2,packInstalled:true,dictionaryEntries:10200,frequencyEntries:10000};
 assert.match(dailyStatusText(state),/source frequency ranks \(not CEFR grades\)/);
 assert.doesNotMatch(dailyStatusText({...state,frequencyEntries:0}),/source frequency ranks/);
});
