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
 const digest=data.source?.sourceDigest;
 const shards=data.source?.shards, shardIndex=data.source?.shardIndex;
 if(digest!==undefined||shards!==undefined||shardIndex!==undefined){
  if(typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest)||
     !Number.isSafeInteger(shards)||shards<1||shards>80||
     !Number.isSafeInteger(shardIndex)||shardIndex<1||shardIndex>shards)
     throw Error('Invalid source digest / shard identity');
  source.sourceDigest=digest;source.shards=shards;source.shardIndex=shardIndex;
 }
 for(const optional of ['sourceUrl','licenseUrl','conversion']){
  const val=data.source?.[optional];
  if(val!==undefined)source[optional]=text(val,600,optional);
 }
 const index=new Map(), ids=new Set();
 for(const [i,item] of data.entries.entries()){
  if(!item||typeof item!=='object')throw Error('Invalid entry '+i);
  const form=text(item.form,100,'entry form').normalize('NFC');
  const senseId=text(item.senseId,100,'sense ID');
  const definition=text(item.definition,800,'definition');
  const pos=item.pos==null?'':text(item.pos,36,'part of speech');
  const reading=item.reading==null?'':text(item.reading,120,'reading');
  // These are source-asserted written forms, not inferred inflections or script conversion.
  if(item.forms!==undefined && (!Array.isArray(item.forms)||item.forms.length>16))throw Error('Invalid explicit written forms');
  const forms=[...new Set([form,...(item.forms||[]).map(v=>text(v,100,'written form').normalize('NFC'))])];
  if(item.contextCues!==undefined && (!Array.isArray(item.contextCues)||item.contextCues.length>12))
   throw Error('Invalid source-provided context cues');
  const contextCues=[...new Set((item.contextCues||[]).map(v=>text(v,64,'context cue').normalize('NFC')))];
  const hit={form,senseId,definition,pos,reading,forms,contextCues};
  for(const written of forms){
   const key=JSON.stringify([written,senseId]);
   if(ids.has(key))throw Error('Repeated form and sense ID');
   ids.add(key);
   const list=index.get(written)||[];
   list.push(hit);
   index.set(written,list);
  }
 }
 return {source,entries:data.entries.length,index};
}
export function lookupReaderLexicon(pack,term){
 if(!pack)return [];
 if(typeof term!=='string'||!term.trim()||term.length>100)return [];
 const form=term.trim().normalize('NFC');
 // Exact-form match only: no morphological claims, script conversion, spelling correction or WSD.
 return (pack.index.get(form)||[]).slice(0,30).map(hit=>({...hit,matchedForm:form,matchKind:hit.form===form?'exact':'source-asserted-form'}));
}


/** Atomically joins all bounded shards from one source; mixed licenses/digests are prohibited. */
export function mergeReaderLexiconPacks(packs){
 if(!Array.isArray(packs)||!packs.length||packs.length>80)throw Error('Invalid lexicon pack count');
 if(packs.length===1&&packs[0]?.source?.shards===undefined)return packs[0];
 const first=packs[0];
 if(!first?.source?.sourceDigest||first.source.shards!==packs.length)throw Error('Incomplete or unsigned shard collection');
 const all=new Map(), seen=new Set(), shardIndexes=new Set();let entries=0,indexedForms=0;
 const identity=source=>JSON.stringify(['id','version','license','attribution','sourceLanguage','supportLanguage','sourceDigest','shards','sourceUrl','licenseUrl','conversion'].map(k=>source[k]??null));
 const expected=identity(first.source);
 for(const pack of packs){
  if(!pack||identity(pack.source)!==expected||shardIndexes.has(pack.source.shardIndex))
   throw Error('Mixed source, missing or duplicated lexicon shard');
  shardIndexes.add(pack.source.shardIndex);
  if(pack.index.size>10000)throw Error('Oversized pack index');
  for(const [form,list] of pack.index){
   const target=all.get(form)||[];
   for(const entry of list){
    const key=JSON.stringify([form,entry.senseId]);
    if(seen.has(key))throw Error('Duplicate form and sense ID across shards');
    seen.add(key);target.push(entry);indexedForms++;
   }
   all.set(form,target);
  }
  entries+=pack.entries;
  if(entries>600000||indexedForms>2_000_000)throw Error('Combined lexicon exceeds resource limits');
 }
 for(let i=1;i<=packs.length;i++)if(!shardIndexes.has(i))throw Error('Missing lexicon shard '+i);
 const source={...first.source};delete source.shardIndex;
 return {source,entries,index:all};
}


/** Check every source pack's bytes against the local converter manifest. Manifest is unsigned. */
export async function verifyReaderLexiconManifest(raw, files, combined){
 if(typeof raw!=='string'||raw.length>50_000)throw Error('Invalid or oversized lexicon manifest');
 let m;
 try{m=JSON.parse(raw)}catch{throw Error('Invalid lexicon manifest JSON')}
 if(!m||m.format!=='PARENO-Reader-v0.14-CC-CEDICT-v1-shards'||
    !Array.isArray(m.shards)||m.shards.length<1||m.shards.length>80||
    m.shards.length!==files.length||m.shards.length!==combined.source.shards||
    m.entries!==combined.entries || m.source?.sourceDigest!==combined.source.sourceDigest)
    throw Error('Manifest source, shard count or entry count mismatch');
 for(const key of ['id','version','license','attribution','sourceLanguage','supportLanguage']){
  if(m.source?.[key]!==combined.source[key])throw Error('Manifest source attribution mismatch');
 }
 const descriptors=new Map();
 for(const row of m.shards){
  if(!row||typeof row.name!=='string'||!/^cc-cedict-\d{3}\.json$/.test(row.name)||
     !Number.isSafeInteger(row.bytes)||row.bytes<1||row.bytes>2_000_000||
     !Number.isSafeInteger(row.entries)||row.entries<1||row.entries>10000||
     typeof row.sha256!=='string'||!/^[a-f0-9]{64}$/.test(row.sha256)||descriptors.has(row.name))
   throw Error('Invalid manifest shard descriptor');
  descriptors.set(row.name,row);
 }
 for(const file of files){
  const entry=descriptors.get(file.name);
  if(!entry||file.size!==entry.bytes)throw Error('Missing shard or mismatched shard byte size');
  const bytes=await file.arrayBuffer();
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
    .map(x=>x.toString(16).padStart(2,'0')).join('');
  if(digest!==entry.sha256)throw Error('Shard SHA-256 mismatch');
  descriptors.delete(file.name);
 }
 if(descriptors.size)throw Error('Incomplete lexicon shard collection');
 if(m.shards.reduce((sum,row)=>sum+row.entries,0)!==m.entries)throw Error('Manifest record count mismatch');
 return true;
}
