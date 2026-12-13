// Research-only local resource. Exact upstream bytes; no automatic download.
import {PACK_KEY,PACK_DIGEST} from './daily-bilingual-pack.mjs';
export const MORPH_KEY='parenoDailyMorphologyV1',MORPH_BYTES=18022905,MORPH_DIGEST='20a191cefdc7cad6fa74b00f49d6f658684f17b14541aae372e5a3d5a8c15c67';
const word=/^[a-z][a-z'-]{1,39}$/;
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
// Includes identity analyses in ambiguity checks. The source's unique mapping is not a semantic guarantee.
export function candidateAliases(text,lexical,progress=()=>{}){
 const seen=new Map();let sourceRows=0,acceptedRows=0,identities=0;
 for(const line of text.split(/\r?\n/u)){
  if(!line.trim())continue;sourceRows++;
  const cols=line.split('\t');if(cols.length!==3||!cols.every(c=>c.trim()))continue;
  const [lemma,form,features]=cols;if(!word.test(lemma)||!word.test(form)||!['N','V','ADJ','ADV'].includes(features.trim().split(';')[0]))continue;
  if(lemma===form)identities++;else acceptedRows++;
  const old=seen.get(form);if(old===undefined)seen.set(form,lemma);else if(old!==lemma)seen.set(form,null);
  if(sourceRows%100000===0)progress('Examined '+sourceRows.toLocaleString('en-US')+' records…');
 }
 const entries=[];let ambiguousForms=0;
 for(const [form,lemma] of seen){if(lemma===null){ambiguousForms++;continue}if(form!==lemma&&lexical.has(lemma)&&!lexical.has(form))entries.push([form,lemma])}
 entries.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
 return {entries,stats:{sourceRows,acceptedRows,identities,ambiguousForms,additionalForms:entries.length}};
}
export async function convertMorphology(bytes,lexical,progress=()=>{}){
 if(!(bytes instanceof Uint8Array)||bytes.length!==MORPH_BYTES||await hash(bytes)!==MORPH_DIGEST)throw Error('Select the exact pinned UniMorph English source file.');
 const result=candidateAliases(new TextDecoder('utf-8',{fatal:true}).decode(bytes),lexical,progress);
 if(result.stats.sourceRows!==652477||result.stats.acceptedRows!==223107||result.stats.identities!==396244||result.entries.length>11702)throw Error('Morphology source coverage mismatch');
 return {schema:1,sourceSHA256:MORPH_DIGEST,...result};
}
export function lexicalTerms(glossary,pack){
 const rows=[...(glossary?.entries||[]),...(pack?.schema===1&&pack.digest===PACK_DIGEST&&pack.entries?.length===10000?pack.entries:[])];
 return new Set(rows.map(r=>r.term).filter(t=>typeof t==='string'&&word.test(t)));
}
export async function installMorphology(storage,bytes,glossary,consent,progress){
 if(consent!==true)throw Error('Explicit installation required.');
 const p=(await storage.get(PACK_KEY))[PACK_KEY],pack=await convertMorphology(bytes,lexicalTerms(glossary,p),progress);
 await storage.set({[MORPH_KEY]:pack});return pack.stats;
}
export function bindMorphology(root,storage,serial,loadGlossary){
 const el=id=>root.querySelector('#'+id),status=el('morph-status'),refresh=async()=>{const p=(await storage.get(MORPH_KEY))[MORPH_KEY];status.textContent=p?.schema===1&&p.sourceSHA256===MORPH_DIGEST&&Array.isArray(p.entries)?p.entries.length.toLocaleString('en-US')+' local candidate inflection aliases. Reimport after changing bilingual resources.':'No optional morphology resource installed.'};
 const run=fn=>serial(async()=>{el('morph-file').disabled=el('morph-install').disabled=el('morph-remove').disabled=true;try{await fn();await refresh()}catch(e){status.textContent=e.message}finally{el('morph-file').disabled=el('morph-install').disabled=el('morph-remove').disabled=false}});
 el('morph-install').onclick=()=>run(async()=>{const f=el('morph-file').files?.[0];if(!f||f.size!==MORPH_BYTES)throw Error('Select the pinned 18,022,905-byte eng file.');status.textContent='Verifying local resource…';await installMorphology(storage,new Uint8Array(await f.arrayBuffer()),await loadGlossary(),true,m=>{status.textContent=m});el('morph-file').value=''});
 el('morph-remove').onclick=()=>run(()=>storage.remove(MORPH_KEY));refresh().catch(e=>{status.textContent=e.message});
}
