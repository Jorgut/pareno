import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReadingReport} from '../browser-extension/reading-diagnostic-v08.mjs';
test('V0.8 diagnostics retain only explicit aggregate fields',()=>{
 const r=buildReadingReport({state:'no-matches',readerBuild:'v08-diagnostics-1',rootKind:'x-article',annotations:0,scannedChars:1500,dictionaryEntries:256,knownTermsSkipped:3,scanMs:12.345,url:'https://private.example/article',text:'private passage',title:'private title',error:'private error',packInstalled:false},'0.7.0');
 assert.equal(r.state,'no-matches');assert.equal(r.rootKind,'x-article');assert.equal(r.knownTermsSkipped,3);
 assert.equal(r.scanMs,12.3);assert.equal(r.scannedNodes,null);assert.equal(r.packInstalled,false);assert.equal(r.contextualSenseGradesVerified,false);
 assert.doesNotMatch(JSON.stringify(r),/private|https:|passage/);
});
test('V0.8 rejects arbitrary strings, malformed counters and legacy markers',()=>{
 const r=buildReadingReport({state:'private text',readerBuild:'old',pageMode:'private',rootKind:'private',annotations:-1,scanMs:Infinity,scannedChars:Infinity,dictionaryEntries:1000001,knownTermsSkipped:0.1,packInstalled:'true'},'private');
 assert.equal(r.state,'check-failed');assert.equal(r.readerBuild,'unknown-or-legacy');assert.equal(r.extensionVersion,'unknown');
 for(const k of ['pageMode','rootKind','annotations','scannedChars','dictionaryEntries','knownTermsSkipped','packInstalled','scanMs'])assert.equal(r[k],null,k);
});
test('V0.8 no supported article and unavailable permission remain distinct',()=>{
 for(const state of ['unsupported-page','permission-missing','registration-missing','no-readable-root','no-matches','ungraded-disabled','page-language-unsupported','page-language-mixed','page-language-unknown','same-language'])assert.equal(buildReadingReport({state}).state,state);
});
