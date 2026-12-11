// English prose metrics, not learner proficiency.
export type PronunciationIndex=Map<string,string[][]>;
const key=(s:string)=>s.toLowerCase().replace(/’/g,"'");
export function parseCMUdict(text:string):PronunciationIndex{
  if(text.length>25_000_000)throw Error('Pronunciation file too large.');
  const out:PronunciationIndex=new Map();
  for(const line of text.split(/\r?\n/)){
    const clean=line.trim();if(!clean||clean.startsWith(';;;')||clean.startsWith('#'))continue;
    const [word,...phones]=clean.replace(/\s+#.*$/,'').split(/\s+/);
    if(!word||!phones.length||!phones.every(p=>/^[A-Z]+[012]?$/.test(p))||!phones.some(p=>/[012]$/.test(p)))continue;
    const k=key(word.replace(/\(\d+\)$/,''));const found=out.get(k)??[];
    if(!found.some(p=>p.join(' ')===phones.join(' ')))found.push(phones);out.set(k,found);
  }
  if(!out.size)throw Error('No valid CMUdict pronunciations.');
  return out;
}
export function pronunciation(index:PronunciationIndex|null,word:string){return index?.get(key(word))??[]}
function estimateSyllables(word:string):number{
  const w=word.toLowerCase().replace(/[^a-z]/g,'');if(w.length<=3)return 1;
  const stem=w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/,'').replace(/^y/,'');
  return Math.max(1,(stem.match(/[aeiouy]+/g)??[]).length);
}
export function readabilityFromCounts(words:number,sentences:number,syllables:number){
  if(![words,sentences,syllables].every(Number.isSafeInteger)||words<=0||sentences<=0||sentences>words||syllables<words)throw Error('Invalid readability counts.');
  return {fkGrade:0.39*words/sentences+11.8*syllables/words-15.59,readingEase:206.835-1.015*words/sentences-84.6*syllables/words};
}
export function analyzeReadability(text:string,index:PronunciationIndex|null=null){
  if(text.length>1_000_000)throw Error('Text too large.');
  const tokens=text.match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g)??[];
  if(!tokens.length)return null;
  const sentenceParts=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('en',{granularity:'sentence'}).segment(text)].map(s=>s.segment):text.split(/[.!?]+/);
  const sentences=Math.max(1,sentenceParts.filter(s=>/[A-Za-z]/.test(s)).length);
  let syllables=0,covered=0,variantAmbiguity=0;
  for(const word of tokens){const variants=pronunciation(index,word);if(variants.length){const counts=variants.map(v=>v.filter(p=>/[012]$/.test(p)).length);syllables+=counts[0];covered++;if(new Set(counts).size>1)variantAmbiguity++}else syllables+=estimateSyllables(word)}
  const warnings:string[]=[];
  if(tokens.length<100)warnings.push('short-sample');
  if(covered!==tokens.length)warnings.push('estimated-syllables');
  if(variantAmbiguity)warnings.push('pronunciation-variants');
  if(/[^\x00-\x7F]/.test(text.replace(/[’‘“”–…]/g,''))||/\d|https?:\/\//.test(text)||text.includes(String.fromCharCode(96)))warnings.push('mixed-or-non-prose');
  return {...readabilityFromCounts(tokens.length,sentences,syllables),words:tokens.length,sentences,syllables,pronunciationCoverage:covered/tokens.length,variantAmbiguity,warnings,method:'flesch-english-prose-v1',approximate:true};
}
export type CommercialScale='Lexile'|'ATOS';
export interface AuthorizedRatingProvider{scale:CommercialScale;providerName:string;licenseReference:string;rate:(text:string)=>Promise<{value:string;sourceId:string}>}
export async function requestLicensedRating(scale:CommercialScale,text:string,provider?:AuthorizedRatingProvider,consent=false){
  if(!provider||provider.scale!==scale||!provider.licenseReference.trim()||!provider.providerName.trim())return {status:'unavailable' as const,scale};
  if(!consent)return {status:'consent-required' as const,scale};
  const r=await provider.rate(text);if(!r.value.trim()||!r.sourceId.trim())throw Error('Invalid provider response.');
  return {status:'provider-reported' as const,scale,value:r.value,sourceId:r.sourceId,provider:provider.providerName,licenseReference:provider.licenseReference};
}
