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

// D05.6: exercise the policy against the pinned CEFR-J source and actual dictionary inventory.
// This is coverage and policy consistency, not independently rated learner proficiency.
if(process.argv[2]&&process.argv[3]){
 const {readFile,mkdir,writeFile}=await import('node:fs/promises');
 const {join}=await import('node:path');
 const {createHash}=await import('node:crypto');
 const raw=await readFile(process.argv[2]);const source=JSON.parse(raw);
 assert.equal(source.scheme,'CEFR-J 1.6');
 assert.equal(source.sourceSHA256,'c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a');
 assert.equal(source.entries.length,7801);
 const levels=['A1','A2','B1','B2','C1','C2'],grades=new Map();
 for(const row of source.entries){assert.ok(levels.slice(0,4).includes(row.level));const term=row.term.normalize('NFC').toLowerCase();const a=grades.get(term)||[];a.push({level:row.level,pos:row.pos});grades.set(term,a)}
 const manifest=JSON.parse(await readFile(join(process.argv[3],'manifest.json'),'utf8'));
 const forms=new Set();
 for(const sh of manifest.shards){const bytes=await readFile(join(process.argv[3],sh.file));assert.equal(createHash('sha256').update(bytes).digest('hex'),sh.sha256);for(const term of Object.keys(JSON.parse(bytes)))forms.add(term)}
 assert.equal(forms.size,80969);
 const counts={ungraded:0,conflict:0,A1:0,A2:0,B1:0,B2:0,C1:0,C2:0},preference=Object.fromEntries(levels.map(l=>[l,{above:0,within:0,unknown:0}]));
 let checks=0;
 for(const term of forms){
  const records=grades.get(term)||[],unique=[...new Set(records.map(r=>r.level))],expected=unique.length===1?unique[0]:null;
  counts[expected??(unique.length?'conflict':'ungraded')]++;
  for(const l of levels){
   const result=support({preferredLevel:l,grades:records});
   assert.equal(result.grade,expected);assert.equal(result.proficiency,null);
   const above=expected!==null&&levels.indexOf(expected)>levels.indexOf(l);
   assert.equal(result.eligible,expected===null||above);
   preference[l][expected===null?'unknown':above?'above':'within']++;
   checks++;
  }
  assert.equal(support({grades:records,feedback:'known'}).eligible,false);
  assert.equal(support({grades:records,feedback:'unfamiliar',includeUngraded:false}).eligible,true);
  assert.equal(support({grades:records,exact:false}).grade,null);
  assert.equal(support({grades:records,includeUngraded:false}).eligible,expected!==null);
  checks+=4;
 }
 const report={scope:'pinned source coverage and research policy consistency; not independent CEFR accuracy or live HUD ranking',sourceRows:source.entries.length,sourceDistinctTerms:grades.size,dictionaryForms:forms.size,counts,preference,checks,independentAccuracyVerified:false,distributionApproved:false};
 console.log('Real CEFR-J coverage',JSON.stringify(report));
 await mkdir('artifacts/dictionary-v010/d05',{recursive:true});
 await writeFile('artifacts/dictionary-v010/d05/cefr-coverage.json',JSON.stringify(report,null,2));
}
