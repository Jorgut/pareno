// Experimental, user-supplied local dictionary pack. No network, training, guessing or auto sense ranking.
// Distinct from PR #22 statistical language detection and OEWN worker.
const MAX_JSON_LENGTH=2_000_000, MAX_ENTRIES=10_000;
const text=(value,max,label)=>{
 if(typeof value!=='string'||!value.trim()||value.length>max)throw Error('Invalid '+label);
 return value.trim();
};
function locale(value){
 const input=text(value,40,'language tag');
 const result=Intl.getCanonicalLocales(input);
 if(result.length!==1||result[0]==='und')throw Error('Invalid language tag');
 return result[0];
}
export function parseReaderLexicon(raw){
 if(typeof raw!=='string'||raw.length>MAX_JSON_LENGTH)throw Error('Lexicon exceeds 2 MB text limit');
 let data;
 try{data=JSON.parse(raw)}catch{throw Error('Invalid lexicon JSON')}
 if(!data||data.schemaVersion!==1||!Array.isArray(data.entries)||!data.entries.length||data.entries.length>MAX_ENTRIES)throw Error('Invalid lexicon schema or entry count');
 const source={
  id:text(data.source?.id,100,'source ID'),
  version:text(data.source?.version,100,'source version'),
  license:text(data.source?.license,100,'license'),
  attribution:text(data.source?.attribution,300,'attribution'),
  sourceLanguage:locale(data.source?.sourceLanguage),
  supportLanguage:locale(data.source?.supportLanguage)
 };
 const index=new Map(), ids=new Set();
 for(const [i,item] of data.entries.entries()){
  if(!item||typeof item!=='object')throw Error('Invalid entry '+i);
  const form=text(item.form,100,'entry form').normalize('NFC');
  const senseId=text(item.senseId,100,'sense ID');
  const definition=text(item.definition,800,'definition');
  const pos=item.pos==null?'':text(item.pos,36,'part of speech');
  const reading=item.reading==null?'':text(item.reading,120,'reading');
  const key=JSON.stringify([form,senseId]);
  if(ids.has(key))throw Error('Repeated form and sense ID');
  ids.add(key);
  const hit={form,senseId,definition,pos,reading};
  const list=index.get(form)||[];
  list.push(hit);
  index.set(form,list);
 }
 return {source,entries:data.entries.length,index};
}
export function lookupReaderLexicon(pack,term){
 if(!pack)return [];
 if(typeof term!=='string'||!term.trim()||term.length>100)return [];
 const form=term.trim().normalize('NFC');
 // Exact-form match only: no morphological claims, script conversion, spelling correction or WSD.
 return (pack.index.get(form)||[]).slice(0,30);
}
