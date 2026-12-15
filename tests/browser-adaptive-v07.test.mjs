import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyStatusText} from '../browser-extension/daily-site.mjs';
import {prioritizeReading} from '../browser-extension/shared/reading-policy-v05.mjs';
test('P07 known-only diagnostic differs from unmatched text',()=>{
 const base={state:'no-matches',scannedChars:100,dictionaryEntries:256};
 assert.match(dailyStatusText({...base,knownTermsSkipped:2}),/2 known terms skipped/);
 assert.match(dailyStatusText(base),/no eligible unlearned matches/);
});
test('P07 unverified grades are not promoted to CEFR claims',()=>{
 const ref={locale:'en',source:'fixture',version:'1',digest:'a'.repeat(64),id:'test'};
 const row={term:'empirical',ref};
 const grade={ref,level:'A1',reviewStatus:'draft',source:'fixture',version:'1',digest:'b'.repeat(64)};
 assert.equal(prioritizeReading([row],{schema:1,level:'A1',density:10,unknownGrades:true},[grade])[0].grade,null);
 assert.equal(prioritizeReading([row],{schema:1,level:'A1',density:10,unknownGrades:false},[grade]).length,0);
});
