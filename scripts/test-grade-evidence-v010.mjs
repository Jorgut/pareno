import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createLanguageEngine} from '../browser-extension/shared/language-engine-v010.mjs';
import {readingSupport} from '../browser-extension/shared/reading-support-v010.mjs';
import {createGradeEvidenceRegistry} from '../browser-extension/shared/grade-evidence-v010.mjs';
const base={source:'cefr-j',version:'1.6',digest:'c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a'};
const advanced={source:'octanove',version:'1.0',digest:'3a0505e98c9a6ef92be32466e43de4b7f14683d0'};
const a={...base,term:'sample',pos:'noun',level:'A2'},b={...advanced,term:'sample',pos:'verb',level:'C1'},c={...advanced,term:'advanced',pos:'adjective',level:'C2'};
const registry=createGradeEvidenceRegistry([a,a,b,c]);
assert.equal(registry.lookup('SAMPLE').status,'conflict');
assert.equal(registry.lookup('sample').grade,null);
assert.equal(registry.lookup('sample').evidence.length,2);
assert.deepEqual(registry.lookup('sample').levels,['A2','C1']);
assert.equal(registry.lookup('advanced').grade,'C2');
assert.equal(registry.lookup('absent').status,'unknown');
assert.equal(registry.lookup('samples').grade,null);
assert.equal(registry.lookup('advanced').proficiency,null);
assert.equal(registry.lookup('advanced').annotationApproved,false);
assert.equal(registry.lookup('advanced').distributionApproved,false);
assert.throws(()=>createGradeEvidenceRegistry([{...a,digest:'wrong'}]));
assert.throws(()=>createGradeEvidenceRegistry([{...b,level:'B2'}]));
assert.throws(()=>createGradeEvidenceRegistry([{...c,pos:''}]));
assert.throws(()=>createGradeEvidenceRegistry([{...c,source:'unknown'}]));
const engine=createLanguageEngine({reader:{lookup:async term=>term==='absent'?[]:[{term}]},gradeRegistry:registry});
for(const [term,preferredLevel,grade,eligible] of [['sample','A1',null,true],['advanced','B2','C2',true],['advanced','C2','C2',false],['absent','A1',null,true]]){
 const r=await engine.inspect({term,preferredLevel});
 assert.equal(r.support.grade,grade);assert.equal(r.support.eligible,eligible);assert.equal(r.annotationApproved,false);
}
assert.equal((await engine.inspect({term:'advanced',preferredLevel:'A1',feedback:'known'})).support.eligible,false);
assert.equal((await engine.inspect({term:'advanced',preferredLevel:'C2',feedback:'unfamiliar'})).support.eligible,true);
await assert.rejects(()=>engine.inspect({term:'advanced',grades:[{level:'A1'}]}),/Conflicting grade inputs/);
console.log('Grade registry synthetic contracts passed');
if(process.argv[2]){
 const records=JSON.parse(await readFile(process.argv[2],'utf8'));
 const report=JSON.parse(await readFile(process.argv[3],'utf8'));
 const root=process.argv[4];
 const full=createGradeEvidenceRegistry(records);
 const manifest=JSON.parse(await readFile(join(root,'manifest.json'),'utf8'));
 const forms=new Set();
 for(const shard of manifest.shards)for(const term of Object.keys(JSON.parse(await readFile(join(root,shard.file),'utf8'))))forms.add(term);
 const levels=['A1','A2','B1','B2','C1','C2'];
 const preferences=Object.fromEntries(levels.map(l=>[l,{above:0,within:0,unknown:0}]));
 const counts={A1:0,A2:0,B1:0,B2:0,C1:0,C2:0,conflict:0,ungraded:0};
 for(const term of forms){
  const result=full.lookup(term);
  counts[result.grade??(result.status==='conflict'?'conflict':'ungraded')]++;
  assert.equal(result.annotationApproved,false);
  assert.equal(result.proficiency,null);
  for(const level of levels){const p=readingSupport({preferredLevel:level,grades:result.evidence});assert.equal(p.grade,result.grade);assert.equal(p.eligible,result.grade===null||levels.indexOf(result.grade)>levels.indexOf(level));preferences[level][result.grade===null?'unknown':p.eligible?'above':'within']++}
 }
 assert.equal(forms.size,80969);
 assert.deepEqual(counts,report.after);
 console.log('D06 multi-source real registry parity',JSON.stringify({forms:forms.size,records:records.length,counts,preferences,preferenceChecks:forms.size*6,independentAccuracyVerified:false,distributionApproved:false}));
}
