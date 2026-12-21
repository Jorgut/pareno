// Actual source candidate sets, deterministic editorial cue fixtures. No
// dictionary gloss contents are printed or saved as artifacts.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {contextGlossCandidates} from '../browser-extension/multilingual-zh-v011.mjs';
const raw=await readFile('browser-extension/daily-reader.js','utf8');
const start=raw.indexOf('const multilingualContextInventory='),end=raw.indexOf('// Annotation insertion splits',start);
assert.ok(start>=0&&end>start);
const {multilingualContextInventory,multilingualContextEvidence}=new Function(raw.slice(start,end)+';return {multilingualContextInventory,multilingualContextEvidence}')();
let input='';for await(const chunk of process.stdin)input+=chunk;const actual=JSON.parse(input);
const fixtures={
 ja:{'重い':['荷物 重量 運ぶ','病気 症状 問題'],'高い':['山 建物 高さ','価格 値段 費用']},
 ko:{'사과':['과일 주스 농장','잘못 실수 용서'],'시장':['상품 상점 가격','시청 선거 행정'],'연기':['불 화재 담배','배우 영화 무대','일정 회의 날짜']},
 ru:{'лук':['овощ салат нарезать','стрела стрельба мишень'],'замок':['дверь ключ открыть','крепость башня дворец'],'клетка':['биология организм ядро','птица животное зоопарк','тетрадь бумага квадрат']}
};
const report={};let positives=0,abstentions=0;
for(const [locale,terms] of Object.entries(fixtures)){
 report[locale]={};
 for(const [term,cues] of Object.entries(terms)){
  const senses=actual[locale]?.[term],candidate=contextGlossCandidates(senses);assert.ok(candidate,'Missing bounded source candidates '+locale+':'+term);
  const inventory=multilingualContextInventory[locale][term];assert.equal(cues.length,inventory.length);
  let selected=0,withheld=0;
  for(const [i,cue] of cues.entries()){
   const text=term+' '+cue+'.',expected=candidate.filter(g=>inventory[i].aliases.includes(g));
   const result=multilingualContextEvidence(locale,term,candidate,text,0,term.length);
   if(expected.length===1){assert.equal(result?.kind,'tentative',locale+':'+term);assert.equal(result.gloss,expected[0]);selected++;positives++}
   else{assert.equal(result?.kind,'abstain',locale+':'+term);withheld++;abstentions++}
  }
  const conflict=term+' '+cues[0]+' '+cues[1]+'.';assert.equal(multilingualContextEvidence(locale,term,candidate,conflict,0,term.length)?.kind,'abstain',locale+':'+term);abstentions++;
  assert.ok(selected>=2,'Fewer than two source-aligned sense groups '+locale+':'+term);
  report[locale][term]={candidateCount:candidate.length,selectedGroups:selected,withheldGroups:withheld,conflictAbstained:true}
 }
}
console.log(JSON.stringify({scope:'actual candidate gloss arrays; deterministic cues, not independent linguistic accuracy; no installed-worker validation',positives,abstentions,terms:report}));
