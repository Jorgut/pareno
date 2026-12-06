// Experimental statistical adapter. Model scores are not calibrated probabilities.
import {detectText,locale,compatible} from './language.mjs';
const map={eng:'en',spa:'es',fra:'fr',deu:'de',rus:'ru',jpn:'ja',kor:'ko',arb:'ar',heb:'he',cmn:'zh',zho:'zh',ukr:'uk',pes:'fa',fas:'fa',por:'pt',ita:'it',nld:'nl'};
const supported=new Set(['en','es','fr','de','ru','ja','ko','ar','he','zh']);
export function statistical(text,francAll){
 if(typeof text!=='string'||text.length>20000)throw Error('Text limit');
 if(typeof francAll!=='function')return {language:detectText(text).language,engine:'heuristic',reason:'statistical bundle unavailable'};
 const clean=text.replace(/\x60{3}[\s\S]*?\x60{3}/g,' ').replace(/\x60[^\x60]*\x60/g,' ').replace(/https?:\/\/\S+/g,' ');
 const letters=[...clean].filter(c=>/\p{L}/u.test(c)).length;
 if(letters<12)return {language:null,engine:'franc',reason:'short text'};
 const scores=francAll(clean,{minLength:12});const first=scores[0],second=scores[1];
 const raw=first?.[0],tag=map[raw]??null,margin=first&&second?first[1]-second[1]:null;
 // Compare against all model languages, not just a closed list. Never force unsupported languages.
 if(!tag||!supported.has(tag)||raw==='und')return {language:null,engine:'franc',raw,margin,reason:'unsupported or undetermined'};
 if(margin!==null&&margin<0.08)return {language:null,engine:'franc',raw,margin,reason:'small relative score margin'};
 // Chinese model does not distinguish writing variants. Require explicit script evidence.
 const h=detectText(clean);
 if(tag==='zh')return {language:h.language?.startsWith('zh-')?h.language:null,engine:'franc',raw,margin,reason:'Chinese script variant requires evidence'};
 return {language:tag,engine:'franc',raw,margin,reason:'experimental relative ranking'};
}
const group=c=>/\p{Script=Latin}/u.test(c)?'latin':/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(c)?'east':/\p{Script=Hangul}/u.test(c)?'hangul':/\p{Script=Cyrillic}/u.test(c)?'cyrillic':/\p{Script=Arabic}/u.test(c)?'arabic':/\p{Script=Hebrew}/u.test(c)?'hebrew':/\p{L}/u.test(c)?'other':null;
// Segment explicit protected ranges, sentence boundaries and script transitions. Same-script intra-sentence switches unresolved.
export function splitLanguages(text,{francAll,protectedRanges=[]}={}){
 if(typeof text!=='string'||text.length>20000||!Array.isArray(protectedRanges))throw Error('Invalid segmentation input');
 const graphemes=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)];
 const bounds=new Set([0,text.length,...graphemes.map(x=>x.index)]);
 const ranges=[...protectedRanges,...[...text.matchAll(/\x60{3}[\s\S]*?\x60{3}|\x60[^\x60]*\x60|https?:\/\/\S+/g)].map(m=>[m.index,m.index+m[0].length])];
 if(ranges.some(r=>!Array.isArray(r)||r.length!==2||!bounds.has(r[0])||!bounds.has(r[1])||r[0]>=r[1]))throw Error('Invalid protected range');
 const sentences=new Set([...new Intl.Segmenter(undefined,{granularity:'sentence'}).segment(text)].map(x=>x.index));
 let start=0,kind=null,protectedState=false;const out=[];
 const flush=end=>{if(end<=start)return;const value=text.slice(start,end);const d=protectedState?{language:null,engine:'protected',reason:'protected source'}:statistical(value,francAll);out.push({start,end,text:value,protected:protectedState,...d});start=end;};
 for(const g of graphemes){const i=g.index,k=group(g.segment),p=ranges.some(([a,b])=>a<=i&&i<b);
  if(i>start&&(p!==protectedState||(!p&&(sentences.has(i)||(k&&kind&&k!==kind))))){flush(i);kind=null}
  protectedState=p;if(k)kind=k;
 }flush(text.length);return out;
}
export function tokenize(text,tag){return [...new Intl.Segmenter(locale(tag),{granularity:'word'}).segment(text)].map(x=>({start:x.index,end:x.index+x.segment.length,text:x.segment,word:x.isWordLike===true}))}
export function explicitSense(candidates,senseId){if(!Array.isArray(candidates)||typeof senseId!=='string')return null;const matched=candidates.filter(x=>x.id===senseId);return matched.length===1?matched[0]:null}
