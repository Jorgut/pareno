import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STUDY_KEY,STUDY_PACKS,parseStudyPack,installStudyPack,removeStudyPack} from '../browser-extension/daily-study-pack-v07.mjs';
import {dailyStatusText} from '../browser-extension/daily-site.mjs';
test('P07.3 only pinned direct and historical study-list editions are accepted',async()=>{
 assert.deepEqual(STUDY_PACKS.map(x=>[x.count,x.graded]),[[5000,3575],[20000,6078],[50000,6336],[6864,6864]]);
 for(const edition of STUDY_PACKS)await assert.rejects(()=>parseStudyPack(new Uint8Array(edition.bytes)),/checksum mismatch/);
 await assert.rejects(()=>parseStudyPack(new Uint8Array(10)),/checksum mismatch/);
});
test('P07.3 no storage change without explicit consent and checksum verification',async()=>{
 const calls=[];const storage={set:async v=>calls.push(v),remove:async k=>calls.push(k)};
 await assert.rejects(()=>installStudyPack(storage,new Uint8Array(10),false),/Explicit/);
 await assert.rejects(()=>installStudyPack(storage,new Uint8Array(10),true),/checksum mismatch/);
 await assert.rejects(()=>removeStudyPack(storage,false),/Explicit/);
 assert.deepEqual(calls,[]);
 await removeStudyPack(storage,true);assert.deepEqual(calls,[STUDY_KEY]);
});
test('P07.3 reader edition pins and diagnostics preserve source evidence boundaries',()=>{
 const source=readFileSync(new URL('../browser-extension/daily-reader.js',import.meta.url),'utf8');
 const match=source.match(/const studyEditions=(\{[^;]+\});/);
 assert.ok(match);assert.deepEqual(JSON.parse(match[1]),Object.fromEntries(STUDY_PACKS.map(x=>[x.digest,[x.count,x.graded]])));
 assert.match(dailyStatusText({state:'annotated',annotations:3,studyGradeEntries:3575}),/headword\/POS evidence installed: 3,575 forms; contextual sense grades unverified/);
});
