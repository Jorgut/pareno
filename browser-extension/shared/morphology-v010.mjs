// D04.2 research-only resolver. No corpus bundled, no network, no inferred suffixes.
const WORD=/^[a-z][a-z'-]{0,39}$/;
const norm=x=>typeof x==='string'?x.normalize('NFC').trim().toLowerCase():'';
export function createMorphologyResolver(payload){
 if(payload?.schema!==1||payload.source!=='kaikki-zhwiktionary'||payload.distributionApproved!==false||!Array.isArray(payload.entries)||payload.entries.length>100000)throw Error('Invalid research morphology payload');
 const index=new Map();
 for(const entry of payload.entries){
  const surface=norm(entry.surface);
  if(!WORD.test(surface)||index.has(surface)||!Array.isArray(entry.relations)||!entry.relations.length||entry.relations.length>256)throw Error('Invalid morphology entry');
  const candidates=entry.relations.map(r=>{
   const lemma=norm(r.lemma);
   if(!WORD.test(lemma)||lemma===surface||r.method!=='explicit-form-of'||typeof r.pos!=='string'||!Array.isArray(r.tags)||!r.tags.every(t=>typeof t==='string'))throw Error('Invalid explicit relation');
   return Object.freeze({lemma,pos:r.pos,tags:Object.freeze([...r.tags]),method:r.method});
  });
  index.set(surface,Object.freeze(candidates));
 }
 return function resolve(term,{exactHeadword=false,pos=null}={}){
  const surface=norm(term);
  if(!WORD.test(surface))return {status:'invalid',lemma:null,candidates:[]};
  const candidates=index.get(surface)||[];
  // A direct entry may represent a different sense; never silently override it.
  if(exactHeadword)return {status:'exact-headword',lemma:null,candidates};
  if(!candidates.length)return {status:'unknown',lemma:null,candidates};
  // POS must originate in a separately validated caller; no context claim here.
  const eligible=pos===null?candidates:candidates.filter(r=>r.pos===pos);
  const lemmas=[...new Set(eligible.map(r=>r.lemma))];
  if(lemmas.length!==1)return {status:lemmas.length?'ambiguous':'pos-mismatch',lemma:null,candidates};
  return {status:'candidate',lemma:lemmas[0],candidates:eligible};
 };
}
