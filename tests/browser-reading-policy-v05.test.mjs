import test from 'node:test';import assert from 'node:assert/strict';import {readingPreference,prioritizeReading} from '../browser-extension/shared/reading-policy-v05.mjs';import {readingSupport} from '../browser-extension/shared/reading-support-v010.mjs';
const ref=id=>({locale:'en',source:'fixture',version:'1',digest:'a'.repeat(64),id});
const e=(term,state)=>({term,state,ref:ref(term)});
const p={schema:1,level:'B1',density:10,unknownGrades:false};
const g=(term,level,reviewStatus='verified')=>({ref:ref(term),level,reviewStatus,source:'fixture-only',version:'1',digest:'b'.repeat(64)});
test('feedback overrides grade, unknown grades stay unknown',()=>{const rows=[e('known','known'),e('basic'),e('advanced'),e('ungraded'),e('unsure','unsure'),e('unfamiliar','unfamiliar')];assert.deepEqual(prioritizeReading(rows,p,[g('basic','A1'),g('advanced','B2'),g('ungraded','C2','unreviewed')]).map(x=>x.term),['unfamiliar','unsure','advanced']);assert.equal(prioritizeReading([e('ungraded')],{...p,unknownGrades:true})[0].grade,null);assert.throws(()=>readingPreference({...p,level:'expert'}))});
test('conflicting evidence stays unknown',()=>{assert.equal(prioritizeReading([e('x')],{...p,unknownGrades:true},[g('x','A1'),g('x','C1')])[0].grade,null)});
test('four-level reading feedback keeps familiar distinct without promoting it like unfamiliar',()=>{
 const input={preferredLevel:'B1',grades:[{level:'B1'}],includeUngraded:true};
 assert.deepEqual(readingSupport({...input,feedback:'familiar'}),readingSupport({...input,feedback:'unsure'}));
 assert.notDeepEqual(readingSupport({...input,feedback:'familiar'}),readingSupport({...input,feedback:'unfamiliar'}));
 assert.equal(readingSupport({...input,feedback:'known'}).eligible,false);
 assert.throws(()=>readingSupport({...input,feedback:'guess'}));
});
