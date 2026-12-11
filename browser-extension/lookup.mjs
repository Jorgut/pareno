export function lookup(dictionary,term,target,support){
 const key=term.normalize('NFC').trim();
 return dictionary.entries.filter(r=>r.lang===target&&r.term.normalize('NFC')===key).map(r=>({term:r.term,definition:r.definition,gloss:r.glosses?.[support]??null,senseId:r.senseId,source:dictionary.id,version:dictionary.version}));
}
export const localeOptions=['en','zh-Hans','zh-Hant','es','fr','de','ru','ja','ko','ar','he'];
