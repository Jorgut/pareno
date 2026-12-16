import assert from 'node:assert/strict';
import {readingSupport as support} from '../browser-extension/shared/reading-support-v010.mjs';
const grade=level=>[{level}];
const cases=[
 [{preferredLevel:'A1',grades:grade('B2')},true,2,'B2'],
 [{preferredLevel:'A1',grades:grade('A1')},false,0,'A1'],
 [{preferredLevel:'C2',grades:grade('C2'),feedback:'unfamiliar'},true,3,'C2'],
 [{preferredLevel:'A1',grades:grade('C1'),feedback:'known'},false,0,'C1'],
 [{grades:[]},true,1,null],
 [{grades:[],includeUngraded:false},false,0,null],
 [{grades:[],includeUngraded:false,feedback:'unfamiliar'},true,3,null],
 [{grades:[{level:'A1'},{level:'B2'}]},true,1,null],
 [{grades:grade('B2'),exact:false},true,1,null],
 [{grades:grade('B2')},true,1,'B2'],
 [{grades:[{level:'B2'},{level:'bogus'}]},true,1,null],
 [{grades:[{level:'B2'},{level:'B2'}]},true,1,'B2']
];
for(const [input,eligible,priority,g] of cases){const r=support(input);assert.deepEqual([r.eligible,r.priority,r.grade,r.proficiency],[eligible,priority,g,null])}
assert.throws(()=>support({preferredLevel:'native'}));
assert.throws(()=>support({feedback:'guess'}));
console.log('D04.4: 14 synthetic policy cases passed.');
