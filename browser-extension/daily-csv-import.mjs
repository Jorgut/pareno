// Local conversion of the exact upstream snapshot, never redistribution.
import {parseDailyPack} from './daily-bilingual-pack.mjs';
export const CSV_BYTES=66009548;
export const CSV_COMMIT='39cfb9672c0906b63569e0453c2e6abfb9ab182a';
export const CSV_DIGEST='d1ecbdf9ee2b920afb6f430ca6b6bb9f559588cf0dff86e04bd255f9390843cc';
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
const strip=s=>s.replace(/^[\p{White_Space}\u001c-\u001f]+|[\p{White_Space}\u001c-\u001f]+$/gu,'');
const compare=(a,b)=>{const x=Array.from(a,c=>c.codePointAt(0)),y=Array.from(b,c=>c.codePointAt(0));for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]-y[i];return x.length-y.length};
// RFC-style CSV, including escaped quotes, empty cells, CRLF and embedded line breaks.
export function* csvRows(text){
 let i=0,row=[];const n=text.length;
 while(i<n){
  let value='';
  if(text[i]==='"'){
   i++;let start=i,closed=false;
   while(i<n){if(text[i]!=='"'){i++;continue}value+=text.slice(start,i);i++;if(text[i]==='"'){value+='"';i++;start=i;continue}closed=true;break}
   if(!closed)throw Error('Unterminated CSV quote.');
   if(i<n&&text[i]!==','&&text[i]!=='\r'&&text[i]!=='\n')throw Error('Unexpected quoted field suffix.');
  }else{const start=i;while(i<n&&text[i]!==','&&text[i]!=='\r'&&text[i]!=='\n')i++;value=text.slice(start,i)}
  row.push(value);
  if(i===n){yield row;return}
  if(text[i]===','){i++;if(i===n){row.push('');yield row;return}continue}
  const end=text[i++];if(end==='\r'&&text[i]==='\n')i++;
  if(row.length>1||row[0]!=='')yield row;row=[];
 }
}
export async function convertDailyCSV(bytes,onProgress=()=>{}){
 if(!(bytes instanceof Uint8Array)||bytes.length!==CSV_BYTES)throw Error('Select the exact pinned ECDICT CSV (66,009,548 bytes).');
 onProgress('Verifying original dictionary…');
 if(await digest(bytes)!==CSV_DIGEST)throw Error('Original CSV digest mismatch. Download the pinned source again.');
 const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes),it=csvRows(text),header=it.next().value||[];
 const wi=header.indexOf('word'),ti=header.indexOf('translation'),fi=header.indexOf('frq');if(Math.min(wi,ti,fi)<0)throw Error('Unexpected CSV schema.');
 const ranked=new Map();let count=0;
 for(const row of it){
  count++;
  if(count%25000===0){onProgress('Processing '+count.toLocaleString()+' / 770,611 source rows…');await new Promise(r=>setTimeout(r,0))}
  const word=strip(row[wi]||'').toLowerCase(),gloss=strip((row[ti]||'').replaceAll('\\n','; ').replaceAll('\n','; ')),rawRank=strip(row[fi]||'');
  const rank=/^[+-]?\d+$/.test(rawRank)?Number(rawRank):0;
  if(!/^[a-z][a-z'-]{1,39}$/.test(word)||!/[\u3400-\u9fff]/u.test(gloss)||Array.from(gloss).length>160||!Number.isInteger(rank)||rank<1500||rank>30000)continue;
  const old=ranked.get(word);if(!old||rank<old.rank||(rank===old.rank&&compare(gloss,old.gloss)<0))ranked.set(word,{rank,gloss});
 }
 if(count!==770611||ranked.size!==25611)throw Error('Converted dictionary differs from audited source counts.');
 const entries=[...ranked].sort((a,b)=>a[1].rank-b[1].rank||(a[0]<b[0]?-1:a[0]>b[0]?1:0)).slice(0,10000).map(([term,v])=>({frequencyRank:v.rank,gloss:v.gloss,term}));
 const out={commit:CSV_COMMIT,entries,license:'MIT declared upstream; redistribution review pending',schema:1,scope:'local research; possible meanings, no contextual sense or CEFR claim',source:'ECDICT',sourceSHA256:CSV_DIGEST};
 const candidate=new TextEncoder().encode(JSON.stringify(out));
 onProgress('Verifying converted candidate against independently audited digest…');
 await parseDailyPack(candidate);
 return candidate;
}
