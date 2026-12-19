// D04.5 shared research orchestration. No automatic annotation or distribution.
import {createMorphologyResolver} from './morphology-v010.mjs';
import {rankContextualSenses} from './context-sense-v010.mjs';
import {readingSupport} from './reading-support-v010.mjs';
const TERM=/^[a-z][a-z'-]{0,39}(?: [a-z][a-z'-]{0,39}){0,3}$/;
export function createLanguageEngine({reader,morphologyPayload=null,gradeRegistry=null}){
 if(typeof reader?.lookup!=='function')throw Error('Reader required');
 if(gradeRegistry!==null&&typeof gradeRegistry.lookup!=='function')throw Error('Invalid grade registry');
 const resolve=morphologyPayload===null?null:createMorphologyResolver(morphologyPayload);
 return {async inspect({term,text=null,start=null,end=null,pos=null,evidence=[],grades=[],preferredLevel='unset',feedback='unsure',includeUngraded=true}){
  if(typeof term!=='string')throw Error('Invalid term');
  const key=term.normalize('NFC').trim().toLowerCase();
  if(key.length>80||!TERM.test(key))throw Error('Invalid term');
  const exact=await reader.lookup(key);
  if(!Array.isArray(exact))throw Error('Invalid lookup result');
  const morphology=resolve?resolve(key,{exactHeadword:exact.length>0,pos}):{status:'unavailable',lemma:null,candidates:[]};
  let rows=exact,lookupTerm=key;
  if(!exact.length&&morphology.status==='candidate'){lookupTerm=morphology.lemma;rows=await reader.lookup(lookupTerm);if(!Array.isArray(rows))throw Error('Invalid lemma lookup')}
  const context=typeof text==='string'&&Number.isInteger(start)&&Number.isInteger(end)&&text.slice(start,end).toLowerCase()===key&&lookupTerm===key?rankContextualSenses({text,start,end,rows,evidence,pos}):{status:'abstain',selected:null};
  // Registry evidence must not be overridden by caller-supplied grades or inherited from a lemma.
  if(gradeRegistry!==null&&grades.length)throw Error('Conflicting grade inputs');
  const gradeEvidence=gradeRegistry===null?null:gradeRegistry.lookup(key);
  const support=readingSupport({preferredLevel,grades:gradeEvidence===null?grades:gradeEvidence.evidence,feedback,includeUngraded,exact:lookupTerm===key&&exact.length>0});
  return {term:key,lookupTerm,rows,morphology,context,support,...(gradeEvidence===null?{}:{gradeEvidence}),annotationApproved:false,scope:'local-research'};
 }};
}
