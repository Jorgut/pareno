import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reservePhraseRanges} from '../browser-extension/phrase-occupancy-v08.mjs';
test('R05 bounded phrase occupancy equals the previous longest-first algorithm',()=>{
 let state=13;const random=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%n};
 for(let i=0;i<250;i++){
  const length=1+random(400),ranges=Array.from({length:random(200)},(_,id)=>{const at=random(length);return {at,end:at+1+random(length-at),id}});
  ranges.sort((a,b)=>(b.end-b.at)-(a.end-a.at)||a.at-b.at||a.id-b.id);
  const reference=[];for(const p of ranges)if(!reference.some(x=>p.at<x.end&&p.end>x.at))reference.push(p);
  const {full,occupied}=reservePhraseRanges(ranges,length);
  assert.deepEqual(full,reference);
  for(let j=0;j<40;j++){const at=random(length),end=at+1+random(length-at);assert.equal(Boolean(occupied?.subarray(at,end).includes(1)),reference.some(x=>at<x.end&&end>x.at))}
 }
});
test('R05 embedded helper and bundle stay synchronized',()=>{
 const read=n=>readFileSync(new URL('../browser-extension/'+n,import.meta.url),'utf8'),source=read('daily-reader.js');
 const helper=source.split('/* phrase-occupancy:start */\n')[1].split('\n/* phrase-occupancy:end */')[0];
 assert.equal(helper,read('phrase-occupancy-v08.mjs').replace('export function','function').trim());
 assert.ok(read('daily-reader-bundle.js').endsWith(source));
});
