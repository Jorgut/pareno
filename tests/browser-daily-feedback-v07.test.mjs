import test from 'node:test';
import assert from 'node:assert/strict';
import {dailySnapshot,parseDailyBackup,exportDailyBackup,previewDailyMerge,applyDailyMerge,DAILY_PREFIX,dailyWordGroups} from '../browser-extension/daily-feedback-backup-v07.mjs';
import {emptyLearning,recordLearning,exportLearning,parseLearningBackup,previewLearningMerge} from '../browser-extension/shared/learning-v04d.mjs';
const ed='editorial-0.5.1-editorial-1',domain='editorial-0.5.2-domain-draft-1',ec='ecdict-5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed';
const k=(edition,term)=>DAILY_PREFIX+edition+':'+term;
const current={[k(ed,'equity')]:'known',[k(ed,'cliché')]:'unsure',selections:['private passage'],parenoDailySites:['https://example.com']};
const incoming=dailySnapshot({[k(ed,'equity')]:'unfamiliar',[k(ec,'equity')]:'unsure',[k(domain,'thermal comfort')]:'unfamiliar'});
test('P07.5 only version-scoped web headword decisions are exported',()=>{
 const raw=exportDailyBackup(dailySnapshot(current),true);
 assert.equal(parseDailyBackup(raw).items.length,2);
 assert.ok(raw.includes('cliché'));
 assert.doesNotMatch(raw,/private passage|example\.com|selections/);
 assert.throws(()=>exportDailyBackup(dailySnapshot(current),false),/Explicit/);
});
test('P07.5 exact edition identity separates same-spelling vocabulary',()=>{
 const p=previewDailyMerge(dailySnapshot(current),incoming);
 assert.deepEqual([p.added,p.unchanged,p.conflicts],[2,0,1]);
 assert.equal(p.writes[k(ec,'equity')],'unsure');
 assert.ok(!Object.hasOwn(p.writes,k(ed,'equity')));
});
test('P07.5 rejects extra fields, duplicates and unrecognized editions',()=>{
 const good=JSON.parse(exportDailyBackup(incoming,true));
 for(const bad of [{...good,url:'https://example.com'},{...good,items:[good.items[0],good.items[0]]},{...good,items:[{...good.items[0],edition:'unknown'}]},{...good,items:[{...good.items[0],state:'mastered'}]},{...good,items:[{...good.items[0],text:'private'}]}])assert.throws(()=>parseDailyBackup(JSON.stringify(bad)));
});
test('P07.5 preview and reviewed merge refuse stale state and leave other storage untouched',async()=>{
 let state=structuredClone(current),writes=0;
 const storage={get:async()=>structuredClone(state),set:async patch=>{writes++;Object.assign(state,patch)}};
 const base=exportDailyBackup(dailySnapshot(state),true);
 await assert.rejects(()=>applyDailyMerge(storage,incoming,base,false),/Explicit/);
 state[k(ed,'equity')]='unsure';
 await assert.rejects(()=>applyDailyMerge(storage,incoming,base,true),/Preview again/);
 assert.equal(writes,0);
 const fresh=exportDailyBackup(dailySnapshot(state),true);
 assert.deepEqual(await applyDailyMerge(storage,incoming,fresh,true),{added:2,unchanged:0,conflicts:1});
 assert.equal(state[k(ed,'equity')],'unsure');assert.equal(state[k(ec,'equity')],'unsure');
 assert.deepEqual(state.selections,current.selections);assert.deepEqual(state.parenoDailySites,current.parenoDailySites);
});
test('P07.5 existing exact-sense interchange remains compatible and separate',()=>{
 const ref={locale:'en',source:'fixture-dictionary',version:'1',digest:'a'.repeat(64),id:'equity-sense-1'};
 const a=recordLearning(emptyLearning(),ref,'known',true);
 const b=recordLearning(emptyLearning(),{...ref,id:'equity-sense-2'},'unfamiliar',true);
 const parsed=parseLearningBackup(exportLearning(b,true));
 const result=previewLearningMerge(a,parsed);
 assert.equal(result.added,1);assert.equal(result.merged.items.length,2);
 assert.throws(()=>parseLearningBackup(exportDailyBackup(incoming,true)));
 assert.throws(()=>parseDailyBackup(exportLearning(a,true)));
});
test('V0.18 four-level reading feedback has a stable local word list',()=>{
 const values={[k(ed,'now')]:'known',[k(ed,'hand')]:'unsure',[k(ed,'magnificent')]:'unfamiliar',[k(ed,'cliché')]:'familiar',[k(ed,'equity')]:'unknown',text:'private page'};
 const snapshot=dailySnapshot(values);
 assert.equal(snapshot.items.length,4);
 assert.ok(snapshot.items.some(x=>x.term==='cliché'&&x.state==='familiar'));
 assert.deepEqual(dailyWordGroups(values),[
  {state:'unfamiliar',label:'不认识',words:['magnificent']},
  {state:'unsure',label:'比较模糊',words:['hand']},
  {state:'familiar',label:'感觉熟悉',words:['cliché']},
  {state:'known',label:'认识',words:['now']},
 ]);
 assert.throws(()=>parseDailyBackup(JSON.stringify({schemaVersion:1,kind:'pareno-daily-headword-feedback',items:[{edition:ed,term:'now',state:'unknown'}]})));
});
