// Shared local Markdown destination. Preserve existing writing entries byte-for-byte.
import type { WordState } from './language-profile';
export const LOG_FOLDER='PARENO';
export const LOG_PATH=LOG_FOLDER+'/Learning Log.md';
export interface LearningLogStore {
  kind(path:string):'file'|'folder'|'missing';
  createFolder(path:string):Promise<unknown>;
  create(path:string,content:string):Promise<unknown>;
  append(path:string,content:string):Promise<unknown>;
}
export async function appendLearningEntry(store:LearningLogStore,entry:string):Promise<void>{
  if(!entry.trim()) throw new Error('Empty learning entry.');
  const folder=store.kind(LOG_FOLDER);
  if(folder==='file') throw new Error('The learning folder path is occupied by a file.');
  if(folder==='missing') await store.createFolder(LOG_FOLDER);
  const existing=store.kind(LOG_PATH);
  if(existing==='file') await store.append(LOG_PATH,'\n'+entry);
  else if(existing==='missing') await store.create(LOG_PATH,'# PARENO · Learning Log\n\n'+entry);
  else throw new Error('The learning log path is occupied by a folder.');
}
export function normalizeVocabularySelection(value:string):string{
  const term=value.trim().normalize('NFKC');
  if(term.length>100 || !/^[A-Za-z]+(?:['’-][A-Za-z]+)*(?: [A-Za-z]+(?:['’-][A-Za-z]+)*){0,4}$/u.test(term)) throw new Error('Select one English word or a phrase of up to five words.');
  return term;
}
export function makeVocabularyLearningMarkdown(term:string,state:WordState,timestamp=new Date()):string{
  const value=normalizeVocabularySelection(term);
  if(state!=='known' && state!=='unfamiliar') throw new Error('Invalid vocabulary feedback.');
  // Sense is unspecified until explicitly clarified; never equate this with mastery of all senses.
  return ['## '+timestamp.toISOString().slice(0,10)+' · Vocabulary feedback','**Action:** vocabulary-feedback','**Term:** '+value,'**Sense:** unspecified','**Self-reported:** '+state,'','---',''].join('\n');
}

export function makeDictionaryLearningMarkdown(term:string,senseId:string,state:WordState,timestamp=new Date()):string{
  const value=normalizeVocabularySelection(term);
  if(!/^[A-Za-z0-9_.:%!~*'()-]{1,320}$/.test(senseId)||!['known','unfamiliar'].includes(state))throw Error('Invalid dictionary feedback.');
  return ['## '+timestamp.toISOString().slice(0,10)+' · Dictionary feedback','**Action:** vocabulary-feedback','**Term:** '+value,'**Sense:** '+senseId,'**Self-reported:** '+state,'','---',''].join('\n');
}
