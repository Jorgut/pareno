import {newLanguageProfile, setManualReading, recordWordFeedback, type Level} from '../../src/language-profile.ts';
import {buildLexicalIndex,selectAnnotations,lookupLexicalLevel,type LexicalIndex,type LexicalSource,type AnnotationCandidate} from '../../src/lexical-levels.ts';
import {placementItems,scorePlacement} from '../../src/language-placement.ts';
let index:LexicalIndex|null=null;
let profile={...newLanguageProfile(),enabled:true};
export const runtime={
  load(csv:string,source:LexicalSource){index=buildLexicalIndex(csv,source);return {keys:index.entries.size,source:index.source}},
  clear(){index=null},
  lookup(lemma:string,pos?:string){return index?lookupLexicalLevel(index,lemma,pos):null},
  choose(text:string,candidates:AnnotationCandidate[],level:Level){profile=setManualReading(profile,level);return selectAnnotations(text,candidates,profile,index)},
  feedback(lemma:string,sense:string,state:'known'|'unfamiliar'){profile=recordWordFeedback(profile,{term:lemma,sense,state,at:new Date().toISOString()})},
  questions:placementItems.map(({answer,...item})=>item),
  score:scorePlacement
};
Object.assign(globalThis,{parenoReadingRuntime:runtime});
