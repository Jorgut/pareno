// Local research import, exact D01 payload only. No automatic download or redistribution.
export const FREE_KEY='parenoFreeDictV010',FREE_DIGEST='b5d9c8a042d766e02c027c3db2c5bfc29498b792f5c50ace27b2decab7a12771',FREE_BYTES=942101,FREE_COUNT=17938;
const sourceSHA512='ae8b9f9448822bf37f3160e31745400b2b885d38f2af1ea78a54a54761dc9f640523a493f15cd0ad76742b1eca2e429c63687c88af0024eaf6fffafb9541c225';
export async function parseFreeDict(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length!==FREE_BYTES)throw Error('Select exact D01 candidate.json (942101 bytes).');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==FREE_DIGEST)throw Error('FreeDict checksum mismatch.');
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(p.schema!==1||p.source!=='freedict-eng-zho'||p.version!=='2026.12.07'||p.sourceSHA512!==sourceSHA512||p.definitionLocale!=='zh'||p.distributionApproved!==false||p.entries?.length!==FREE_COUNT)throw Error('Unexpected FreeDict edition.');
 const seen=new Set(),entries=p.entries.map(e=>{
  if(!/^[a-z][a-z' -]{0,79}$/.test(e.term)||seen.has(e.term)||!Array.isArray(e.translations)||!e.translations.length||!e.translations.every(t=>typeof t==='string'&&t.length<=320&&/[\u3400-\u9fff\u{20000}-\u{323af}]/u.test(t)))throw Error('Invalid translation row.');
  seen.add(e.term);
  // Bound inline display. Keep only whole translations, never split Unicode.
  let gloss='';for(const t of e.translations){const next=gloss?gloss+'；'+t:t;if(next.length>320)break;gloss=next}
  if(!gloss)throw Error('No displayable translation.');
  return {term:e.term,gloss};
 });
 return {schema:1,digest:hash,entries};
}
export const NORMALIZED_DIGEST='1f11153515d8263bf470f45cef88a94f6c7fbf8d76248b528fe947cbad719d7a',NORMALIZED_BYTES=2286011;
function boundedGloss(values){let result='';for(const v of [...new Set(values)]){const next=result?result+'；'+v:v;if(next.length>320)break;result=next}if(!result)throw Error('No displayable translation.');return result}
export async function parseNormalizedFreeDict(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length!==NORMALIZED_BYTES)throw Error('Select exact normalized-candidate.json.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==NORMALIZED_DIGEST)throw Error('Normalized FreeDict checksum mismatch.');
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(p.schema!==1||p.source!=='freedict-eng-zho'||p.version!=='2026.12.07'||p.originalSHA256!==FREE_DIGEST||p.converter!=='OpenCC 1.1.9'||p.license!=='CC-BY-SA-4.0'||p.conversionIsNotHumanVerified!==true||p.distributionApproved!==false||p.entries?.length!==FREE_COUNT)throw Error('Unexpected normalized FreeDict edition.');
 const seen=new Set(),valid=v=>typeof v==='string'&&v.length<=320&&/[\u3400-\u9fff\u{20000}-\u{323af}]/u.test(v);
 let links=0;const entries=p.entries.map(e=>{
 if(!/^[a-z][a-z' -]{0,79}$/.test(e.term)||seen.has(e.term)||!Array.isArray(e.translations)||!e.translations.length||!e.translations.every(v=>['original','zh-Hans','zh-Hant'].every(k=>valid(v[k]))))throw Error('Invalid normalized row.');
 seen.add(e.term);links+=e.translations.length;
 return {term:e.term,gloss:boundedGloss(e.translations.map(v=>v.original)),hans:boundedGloss(e.translations.map(v=>v['zh-Hans'])),hant:boundedGloss(e.translations.map(v=>v['zh-Hant']))}
 });
 if(links!==24504)throw Error('Unexpected translation count.');
 return {schema:1,digest:FREE_DIGEST,normalizedDigest:hash,entries};
}
export async function installNormalizedFreeDict(storage,bytes,consent){if(consent!==true)throw Error('Explicit local installation required.');const p=await parseNormalizedFreeDict(bytes);await storage.set({[FREE_KEY]:p});return p.entries.length}
export async function installFreeDict(storage,bytes,consent){if(consent!==true)throw Error('Explicit local installation required.');const p=await parseFreeDict(bytes);await storage.set({[FREE_KEY]:p});return p.entries.length}
export async function removeFreeDict(storage,consent){if(consent!==true)throw Error('Explicit removal required.');await storage.remove(FREE_KEY)}
export async function freeDictStatus(storage){const p=(await storage.get(FREE_KEY))[FREE_KEY];return p?.schema===1&&p.digest===FREE_DIGEST&&p.entries?.length===FREE_COUNT?FREE_COUNT:0}
export function bindFreeDict(doc,storage,serial,registry){
 const el=id=>doc.getElementById(id),status=el('freedict-status'),file=el('freedict-file'),install=el('freedict-install'),remove=el('freedict-remove');
 const refresh=async()=>{const n=registry?(await registry.status(FREE_ID))?.count||0:await freeDictStatus(storage);const p=(await storage.get(FREE_KEY))[FREE_KEY];status.textContent=n?(p?.normalizedDigest===NORMALIZED_DIGEST?'17,938 FreeDict headwords · OpenCC converted Simplified/Traditional · human review pending.':'17,938 FreeDict candidate headwords installed locally. Chinese script unverified.'):'FreeDict candidate not installed.'};
 const run=fn=>serial(async()=>{install.disabled=remove.disabled=file.disabled=true;try{await fn();await refresh()}catch(e){status.textContent=e.message}finally{install.disabled=remove.disabled=file.disabled=false}});
 install.onclick=()=>run(async()=>{const f=file.files?.[0];if(!f||![FREE_BYTES,NORMALIZED_BYTES].includes(f.size))throw Error('Select exact original or normalized candidate JSON.');const bytes=new Uint8Array(await f.arrayBuffer());if(f.size===NORMALIZED_BYTES)await installNormalizedFreeDict(storage,bytes,true);else if(registry)await registry.install(FREE_ID,bytes,true);else await installFreeDict(storage,bytes,true);file.value=''});
 remove.onclick=()=>run(()=>registry?registry.remove(FREE_ID,true):removeFreeDict(storage,true));refresh().catch(()=>{status.textContent='FreeDict status unavailable.'});
}

 // Reuse the shared resource registry for lookup rather than invent another
 // resource identity. A translation bundle is a headword record, not a sense.
 export const FREE_ID='freedict-eng-zho-v010';
 export function registerFreeDict(registry,storage){
 const manifest={id:FREE_ID,locales:['en'],version:'2026.12.07',digest:FREE_DIGEST,count:FREE_COUNT,bytes:FREE_BYTES,license:'CC-BY-SA-4.0',attribution:'Wiktionary contributors; Karl Bartel / WikDict via DBnary and FreeDict',definitionLocale:'zh',scope:'FreeDict / WikDict · CC BY-SA 4.0 · Chinese script unverified · translation equivalents, not contextual senses'};
 let cached=null,index=null;
 const read=async()=>{const p=(await storage.get(FREE_KEY))[FREE_KEY];return p?.schema===1&&p.digest===FREE_DIGEST&&p.entries?.length===FREE_COUNT?p:null};
 registry.register(manifest,{
 status:async()=>await read()?{digest:FREE_DIGEST,count:FREE_COUNT}:null,
 install:async(bytes,digest,consent)=>{if(digest!==FREE_DIGEST)throw Error('Wrong FreeDict edition');const n=await installFreeDict(storage,bytes,consent);cached=index=null;return n},
 remove:async consent=>{await removeFreeDict(storage,consent);cached=index=null},
 query:async(locale,term)=>{if(locale!=='en')return [];const p=await read();if(!p){cached=index=null;return []}
 // A single immutable approved digest identifies the edition. Storage reads
 // still occur, but the lookup map is reused for the same installed edition.
 const identity=p.digest+':'+(p.normalizedDigest||'original');if(cached!==identity||!index){index=new Map(p.entries.map(e=>[e.term,e]));cached=identity}
 const hit=index.get(term.trim().toLowerCase());return hit?[{id:'headword:'+hit.term,definitions:[hit.gloss],...(p.normalizedDigest===NORMALIZED_DIGEST?{scriptVariants:{'zh-Hans':hit.hans,'zh-Hant':hit.hant}}:{})}]:[]}
 });return registry;
 }
