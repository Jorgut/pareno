import {newLanguageProfile, setManualReading, recordWordFeedback, wordKey, type Level} from '../../src/language-profile.ts';
import {buildLexicalIndex,selectAnnotations,lookupLexicalLevel,type LexicalIndex,type LexicalSource,type AnnotationCandidate} from '../../src/lexical-levels.ts';
import {placementItems,scorePlacement} from '../../src/language-placement.ts';
import { OfflineDictionary, parseWNDB, parseDictionaryCSV, parseDictionaryJSON, resolveSense, suggestLocalSense, dictionarySenseId, type DictionarySource } from '../../src/dictionary.ts';
import { parseCMUdict, analyzeReadability, pronunciation, type PronunciationIndex } from '../../src/readability.ts';
import { makeDictionaryLearningMarkdown } from '../../src/learning-log.ts';
let dictionary=new OfflineDictionary(), cmu:PronunciationIndex|null=null;
let index:LexicalIndex|null=null;
let profile={...newLanguageProfile(),enabled:true};
export const runtime={
  load(csv:string,source:LexicalSource){index=buildLexicalIndex(csv,source);return {keys:index.entries.size,source:index.source}},
  clear(){index=null},
  lookup(lemma:string,pos?:string){return index?lookupLexicalLevel(index,lemma,pos):null},
  choose(text:string,candidates:AnnotationCandidate[],level:Level){profile=setManualReading(profile,level);return selectAnnotations(text,candidates.map(c=>{const local=suggestLocalSense(dictionary,c.lemma,text,c.pos);return local.selected?{...c,sense:dictionarySenseId(local.selected)}:c}),profile,index)},
  feedback(lemma:string,sense:string,state:'known'|'unfamiliar'){profile=recordWordFeedback(profile,{term:lemma,sense,state,at:new Date().toISOString()})},
  importDictionary(text:string,format:'wndb'|'csv'|'json',source:DictionarySource){const rows=format==='wndb'?parseWNDB(text,source.id):format==='csv'?parseDictionaryCSV(text,source.id):parseDictionaryJSON(text,source.id);dictionary.add(source,rows);return dictionary.size},
  importPronunciation(text:string){cmu=parseCMUdict(text);return cmu.size},
  clearDictionary(){dictionary=new OfflineDictionary();cmu=null},
  readMetrics(text:string){return analyzeReadability(text,cmu)},
  lookupDictionary(lemma:string){return dictionary.lookup(lemma)},
  suggest(lemma:string,context:string){return resolveSense(dictionary,lemma,context)},
  pronounce(lemma:string){return pronunciation(cmu,lemma)},
  senseId:dictionarySenseId,
  knownInContext(lemma:string,context:string,pos?:string){const r=suggestLocalSense(dictionary,lemma,context,pos);return r.selected?profile.words[wordKey(lemma,dictionarySenseId(r.selected))]?.state:undefined},
  dictionaryFeedback(lemma:string,sense:string,state:'known'|'unfamiliar'){const entry=makeDictionaryLearningMarkdown(lemma,sense,state);profile=recordWordFeedback(profile,{term:lemma,sense,state,at:new Date().toISOString()});return entry},
  questions:placementItems.map(({answer,...item})=>item),
  score:scorePlacement
};
Object.assign(globalThis,{parenoReadingRuntime:runtime});
