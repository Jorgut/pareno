// Explicit English reading aid; no automatic sense selection, proficiency inference or document mutation.
import {difficultyEvidence} from './difficulty-v04e.mjs';
import {validateLearning} from './learning-v04d.mjs';
const LEVELS=['A1','A2','B1','B2','C1','C2'];
const BUDGET={Off:0,Light:2,Adaptive:4,Intensive:12};
const fields=['locale','source','version','digest','id'];
const key=r=>JSON.stringify(fields.map(k=>r[k]));
const ref=s=>({locale:s.locale,source:s.source,version:s.version,digest:s.feedbackDigest||s.packDigest,id:s.id});
export function readingTerms(text){
 if(typeof text!=='string'||text.length>20000)throw Error('Reading input limit');
 const protectedRanges=[...text.matchAll(/https?:\/\/[^\s]+|\x60{3}[\s\S]*?\x60{3}|\x60[^\x60]*\x60/g)].map(m=>[m.index,m.index+m[0].length]);
 const terms=[],seen=new Set();
 for(const m of text.matchAll(/(?<![\p{L}\p{N}_])[A-Za-z]+(?:['’-][A-Za-z]+)*(?![\p{L}\p{N}_])/gu)){
  if(protectedRanges.some(([a,b])=>m.index<b&&m.index+m[0].length>a))continue;
  // Exact casing retained; no guessed lemmatization or normalization of proper names.
  const term=m[0];if(term.length<2||term.length>60||seen.has(term))continue;
  seen.add(term);terms.push({term,start:m.index,end:m.index+term.length});
  if(terms.length===48)break;
 }
 return terms;
}
export function evaluateReadingTerm(term,study,senses,learning,level,ratings=new Map()){
 if(!LEVELS.includes(level)||!Array.isArray(senses)||senses.length>1000)throw Error('Invalid reading evidence');
 const saved=new Map(validateLearning(learning).items.map(r=>[key(r),r.state]));
 const feedback=senses.map(s=>saved.get(key(ref(s)))||'unrecorded');
 const experienced=difficultyEvidence(senses.map(ref),ratings);
 // All exact candidates must be known to suppress the term, never one sense alone.
 if(senses.length&&feedback.every(s=>s==='known')&&!experienced.priority)return null;
 const explicit=feedback.includes('unfamiliar')?'unfamiliar':feedback.includes('unsure')?'unsure':null;
 const grades=Array.isArray(study?.grades)?study.grades:[];
 const valid=grades.length>0&&grades.every(g=>typeof g.pos==='string'&&['A1','A2','B1','B2'].includes(g.level));
 const above=valid&&grades.every(g=>LEVELS.indexOf(g.level)>LEVELS.indexOf(level));
 if(!explicit&&!above&&!experienced.priority)return null;
 if(!senses.length)return null; // Do not recommend unavailable definitions.
 return {term,reason:explicit?'saved '+explicit+' sense':experienced.priority?'self-rated '+experienced.priority+' candidate sense':'all exact headword/POS grades above support preference',priority:explicit==='unfamiliar'?0:explicit==='unsure'?1:experienced.priority==='hard'?1.25:experienced.priority==='effortful'?1.5:2,experienced,grades:valid?grades:[],candidateCount:senses.length,requiresSenseChoice:senses.length!==1,feedbackScope:'candidate senses only; current passage meaning unconfirmed'};
}
export async function planReading({text,level,density,learning,lookupStudy,lookupSenses,ratings=new Map()}){
 if(!LEVELS.includes(level)||!Object.hasOwn(BUDGET,density)||typeof lookupStudy!=='function'||typeof lookupSenses!=='function')throw Error('Invalid reading preferences');
 validateLearning(learning);
 if(density==='Off')return {suggestions:[],scanned:0,scope:'assistance disabled'};
 const terms=readingTerms(text),suggestions=[];
 for(const t of terms){
  const study=await lookupStudy(t.term),senses=await lookupSenses(t.term);
  const result=evaluateReadingTerm(t.term,study,senses,learning,level,ratings);
  if(result)suggestions.push({...result,start:t.start,end:t.end});
 }
 suggestions.sort((a,b)=>a.priority-b.priority||a.start-b.start);
 return {suggestions:suggestions.slice(0,BUDGET[density]),scanned:terms.length,scope:'first 48 distinct exact English forms; manual support preference, no passage sense assignment'};
}
