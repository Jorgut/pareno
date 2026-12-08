import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {parseReaderLexicon,lookupReaderLexicon} from '../examples/reader-import/reader-lexicon.js';
import {assessSenseEvidence,hasExplicitCue} from '../examples/reader-import/reader-sense-evidence.js';

const root=new URL('../',import.meta.url);
const packData=JSON.parse(await readFile(new URL('./tests/fixtures/reader-sense-synthetic-pack.json',root),'utf8'));
const heldout=JSON.parse(await readFile(new URL('./tests/fixtures/reader-sense-heldout-v0.15.json',root),'utf8'));
const pack=parseReaderLexicon(JSON.stringify(packData));
assert.equal(pack.entries,8);
assert.deepEqual(lookupReaderLexicon(pack,'banks').map(e=>e.senseId),['finance','riverside']);
assert.ok(lookupReaderLexicon(pack,'banks').every(e=>e.matchKind==='source-asserted-form'));
assert.ok(lookupReaderLexicon(pack,'bank').every(e=>e.matchKind==='exact'));
assert.deepEqual(lookupReaderLexicon(pack,'banking'),[],'unapproved morphology must abstain');
assert.equal(hasExplicitCue('Bank approved a LOAN.','loan'),true);
assert.equal(hasExplicitCue('The banking industry','bank'),false);
assert.equal(hasExplicitCue('The riverbank','bank'),false);
assert.equal(hasExplicitCue('河岸上的水位上涨','河岸'),true);
assert.equal(hasExplicitCue('The account is open.','bank'),false);
assert.equal(assessSenseEvidence(lookupReaderLexicon(pack,'bank'),null,'bank').status,'abstained');
assert.equal(assessSenseEvidence(lookupReaderLexicon(pack,'bank'),'bank '+'x'.repeat(4001),'bank').status,'abstained');
assert.equal(assessSenseEvidence(lookupReaderLexicon(pack,'bank'),'loan deposit but no target term','bank').status,'abstained');
const invalidBase={...packData,entries:[{form:'design',senseId:'noun',definition:'Design',forms:['designs','designs']}]};
assert.equal(parseReaderLexicon(JSON.stringify(invalidBase)).index.get('designs').length,1);
assert.throws(()=>parseReaderLexicon(JSON.stringify({...invalidBase,entries:[{...invalidBase.entries[0],forms:Array(17).fill('x') }]})),/written forms/);
assert.throws(()=>parseReaderLexicon(JSON.stringify({...invalidBase,entries:[{...invalidBase.entries[0],contextCues:Array(13).fill('x') }]})),/context cues/);
assert.throws(()=>parseReaderLexicon(JSON.stringify({...invalidBase,entries:[{...invalidBase.entries[0],forms:['design','designs']}, {...invalidBase.entries[0],form:'designs'}]})),/Repeated form and sense ID/);
let answered=0,correct=0,abstained=0,missedSupportedCases=0,wrongAnswer=0;
const details=[];
for(const [index,row] of heldout.examples.entries()){
 const hits=lookupReaderLexicon(pack,row.term);
 const out=assessSenseEvidence(hits,row.context,row.term);
 const prediction=out.status==='evidence-present'?out.suggestedSenseId:null;
 const ok=prediction===row.expect;
 if(prediction!==null){answered++;if(ok)correct++;else wrongAnswer++;}
 else{abstained++;if(row.expect!==null)missedSupportedCases++;}
 details.push({index:index+1,term:row.term,gold:row.expect,prediction,status:out.status,reason:out.reason,correct:ok,
   matched:out.candidates.map(c=>({senseId:c.senseId,sourceCues:c.matchedCues}))});
 assert.equal(prediction,row.expect,'Synthetic held-out case '+(index+1)+': '+row.context);
}
assert.ok(heldout.examples.length>=20);
const report={scope:'original synthetic held-out only, not real text benchmark',policy:'at least two distinct source cues and zero opposing cues; no automated selection',total:details.length,answered,abstained,correct,wrongAnswer,
 precisionOnAnswered:answered?Number((correct/answered).toFixed(4)):null,coverage:Number((answered/details.length).toFixed(4)),missedSupportedCases,
 details};
await mkdir(new URL('./reader-captures/',root),{recursive:true});
await writeFile(new URL('./reader-captures/context-evidence-v015.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({heldout:report.scope,total:report.total,answered,abstained,correct,precision:report.precisionOnAnswered,coverage:report.coverage}));
