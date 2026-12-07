import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLearning,recordLearning,exportLearning,parseLearningBackup,previewLearningMerge,mergeLearning} from '../website/public/lab/multilingual/learning-v04d.mjs';
const ref={locale:'en',source:'fixture',version:'1',digest:'a'.repeat(64),id:'a'};
const state=(r,decision)=>recordLearning(emptyLearning(),r,decision,true);
test('backup round trip includes only the exact sense reference and state',()=>{
 const value=state({...ref,document:'private',definition:'private'},'known');
 const raw=exportLearning(value,true);assert.ok(!raw.includes('private'));
 assert.deepEqual(parseLearningBackup(raw),value);
 assert.throws(()=>exportLearning(value,false));assert.throws(()=>parseLearningBackup(JSON.stringify({...value,document:'private'})));
 assert.throws(()=>parseLearningBackup(JSON.stringify({...value,items:[{...value.items[0],context:'private'}]})));
});
test('preview counts conflicts and versions separately, local state wins',()=>{
 const local=state(ref,'known');
 const incoming=recordLearning(state(ref,'unfamiliar'),{...ref,version:'2',digest:'b'.repeat(64)},'unsure',true);
 const r=previewLearningMerge(local,incoming);
 assert.deepEqual([r.added,r.unchanged,r.conflicts],[1,0,1]);
 assert.equal(r.merged.items[0].state,'known');assert.equal(r.merged.items[1].version,'2');
 assert.equal(local.items.length,1);assert.throws(()=>mergeLearning(local,incoming,false));
 assert.deepEqual(mergeLearning(local,incoming,true),r);
 assert.equal(previewLearningMerge(r.merged,r.merged).unchanged,2);
});
test('duplicate and invalid keys rejected',()=>{
 const s=state(ref,'known');assert.throws(()=>parseLearningBackup(JSON.stringify({...s,items:[s.items[0],s.items[0]]})));
 assert.throws(()=>parseLearningBackup(JSON.stringify({...s,items:[{...s.items[0],digest:'wrong'}]})));
});
