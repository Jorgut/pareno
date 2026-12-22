import {lookupKrdictBands,formatKrdictBand} from './krdict-band-v011.mjs';
// V0.18 local research pins from the verified 2026-12-18 extraction; no remote acquisition.
export const MULTILINGUAL_PINS=Object.freeze({
  "ja": {
    "headwords": 102999,
    "senseLinks": 133284,
    "formSurfaces": 2295,
    "formLinks": 2499,
    "bytes": 27549266,
    "digest": "2f63ba3f84164207a2558a0d09bc8082f1200ae4b5c231fe2415bce4b0c20108"
  },
  "ko": {
    "headwords": 226068,
    "senseLinks": 235426,
    "formSurfaces": 207,
    "formLinks": 228,
    "bytes": 53398152,
    "digest": "1890f39a11acf3ea951818e1af508f7fc34a628e234d4552613831dded67a25a"
  },
  "ru": {
    "headwords": 97422,
    "senseLinks": 122070,
    "formSurfaces": 64233,
    "formLinks": 66050,
    "bytes": 32108282,
    "digest": "3140d8bed39b3d66dd4889a76d32b87aace904619d58f6b0229b6b68d686873c"
  },
  "es": {
    "headwords": 28744,
    "senseLinks": 34716,
    "formSurfaces": 240734,
    "formLinks": 242384,
    "bytes": 18306729,
    "digest": "b7e33303ba5ed7668d8608492d605c3f5c2948502335ef374a8951f6c23415d2"
  }
});
export const SOURCE='kaikki-zhwiktionary',ARCHIVE='037edd53828056d99459b1a0c627acf7136607ca04bf48e1655fa2477e777b93';
export const supported=locale=>Object.hasOwn(MULTILINGUAL_PINS,locale);
export const normalizeTerm=value=>typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/gu,' '):'';
const validTerm=t=>typeof t==='string'&&t.length>0&&t.length<=256&&/[\p{L}]/u.test(t)&&!/[\p{C}]/u.test(t);
export function selectionTerms(locale,text){
 if(!supported(locale)||typeof text!=='string'||text.length>256)throw Error('Invalid selection');
 const term=normalizeTerm(text);if(!validTerm(term))return [];
 const list=[term];
 if(typeof Intl.Segmenter==='function')for(const s of new Intl.Segmenter(locale,{granularity:'word'}).segment(term)){
  if(s.isWordLike&&validTerm(s.segment)&&!list.includes(s.segment))list.push(s.segment);
  if(list.length>=12)break;
 }
 return list;
}
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
const bucket=key=>{let n=2166136261;for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619);return n&1023};
async function open(locale){
 if(!supported(locale))throw Error('Unsupported source language');
 return new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-multilingual-zh-v011-'+locale,1);r.onupgradeneeded=()=>r.result.createObjectStore('buckets');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
}
async function transaction(locale,mode,fn){
 const db=await open(locale);try{return await new Promise((resolve,reject)=>{const tx=db.transaction('buckets',mode),s=tx.objectStore('buckets');let value,err;tx.oncomplete=()=>resolve(value);tx.onabort=tx.onerror=()=>reject(err||tx.error||Error('Local dictionary transaction failed'));try{fn(s,v=>{value=v})}catch(e){err=e;tx.abort()}})}finally{db.close()}
}
function snapshot(locale,keys){return transaction(locale,'readonly',(s,done)=>{const result=new Map(),requests=['meta',...new Set(keys)];let pending=requests.length;for(const k of requests){const q=s.get(k);q.onsuccess=()=>{result.set(k,q.result);if(!--pending)done(result)}}})}
export async function multilingualStatus(locale){const meta=(await snapshot(locale,[])).get('meta'),pin=MULTILINGUAL_PINS[locale];return meta?.digest===pin.digest&&meta?.headwords===pin.headwords?meta:null}
let bundledManifestPromise=null;
async function bundledManifest(){
 if(!bundledManifestPromise)bundledManifestPromise=(async()=>{try{
  const response=await fetch(chrome.runtime.getURL('bundled-multilingual/manifest.json'));
  if(!response.ok)return null;const manifest=await response.json();
  if(manifest?.schema!==1||!manifest.locales||typeof manifest.locales!=='object')return null;return manifest;
 }catch{return null}})();
 return bundledManifestPromise;
}
const bundledWork=new Map();
export async function ensureBundledMultilingual(locale){
 if(!supported(locale))return {ok:false,bundled:false,installed:false};
 const manifest=await bundledManifest();
 if(!manifest?.locales||!Object.hasOwn(manifest.locales,locale))return {ok:true,bundled:false,installed:false};
 const pin=MULTILINGUAL_PINS[locale],record=manifest.locales[locale];
 if(record?.bytes!==pin.bytes||record?.digest!==pin.digest||record?.headwords!==pin.headwords)return {ok:false,bundled:false,installed:false};
 if(await multilingualStatus(locale))return {ok:true,bundled:true,installed:true};
 if(bundledWork.has(locale))return bundledWork.get(locale);
 const work=(async()=>{
  let response;try{response=await fetch(chrome.runtime.getURL('bundled-multilingual/'+locale+'.json'))}catch{return {ok:true,bundled:false,installed:false}}
  if(!response.ok)return {ok:true,bundled:false,installed:false};
  await installMultilingual(locale,await response.blob(),true);
  return {ok:true,bundled:true,installed:true};
 })();
 bundledWork.set(locale,work);
 try{return await work}finally{bundledWork.delete(locale)}
}
export async function installMultilingual(locale,file,consent){
 if(!supported(locale)||consent!==true||!(file instanceof Blob))throw Error('Explicit local import required');
 const pin=MULTILINGUAL_PINS[locale];
 if(file.size!==pin.bytes)throw Error('Resource size mismatch');
 const raw=new Uint8Array(await file.arrayBuffer());if(await hash(raw)!==pin.digest)throw Error('Resource checksum mismatch');
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 if(p.schema!==1||p.source!==SOURCE||p.archiveSHA256!==ARCHIVE||p.sourceLocale!==locale||p.definitionLocale!=='zh'||p.distributionApproved!==false||p.gradeEvidence!=='none'||p.entries?.length!==pin.headwords||p.forms?.length!==pin.formSurfaces)throw Error('Resource identity mismatch');
 const buckets=new Map();const slot=key=>{const b=bucket(key);if(!buckets.has(b))buckets.set(b,new Map());const map=buckets.get(b);if(!map.has(key))map.set(key,{});return map.get(key)};
 let senses=0,links=0;
 for(const e of p.entries){if(!validTerm(e.term)||!Array.isArray(e.senses)||!e.senses.length)throw Error('Invalid headword');const a=slot(e.term);if(a.senses)throw Error('Duplicate headword');a.senses=e.senses;senses+=e.senses.length}
 for(const f of p.forms){if(!validTerm(f.surface)||!Array.isArray(f.lemmas)||!f.lemmas.length||f.lemmas.some(x=>!validTerm(x)))throw Error('Invalid form');const a=slot(f.surface);if(a.lemmas)throw Error('Duplicate form');a.lemmas=f.lemmas;links+=f.lemmas.length}
 if(senses!==pin.senseLinks||links!==pin.formLinks)throw Error('Resource count mismatch');
 await transaction(locale,'readwrite',s=>{s.clear();for(const [k,v] of buckets)s.put(v,k);s.put({digest:pin.digest,headwords:pin.headwords,generation:crypto.randomUUID()},'meta')});
 return pin.headwords;
}
export async function removeMultilingual(locale,consent){if(consent!==true)throw Error('Explicit removal required');await transaction(locale,'readwrite',s=>s.clear())}
function project(senses){return (senses||[]).slice(0,6).flatMap(s=>s.glosses.slice(0,3)).filter(x=>typeof x==='string'&&x.length<=320).filter((x,i,a)=>a.indexOf(x)===i).slice(0,6)}
export async function lookupMultilingual(locale,text){
 const terms=selectionTerms(locale,text);
 const first=await snapshot(locale,terms.map(bucket)),meta=first.get('meta'),pin=MULTILINGUAL_PINS[locale];
 if(meta?.digest!==pin.digest||meta?.headwords!==pin.headwords)return {installed:false,rows:[]};
 const exact=t=>first.get(bucket(t))?.get(t);
 const lemmas=terms.flatMap(t=>{const r=exact(t);return !r?.senses&&r?.lemmas?.length===1?r.lemmas:[]});
 const follow=await snapshot(locale,lemmas.map(bucket));
 if(follow.get('meta')?.generation!==meta.generation)throw Error('Resource changed during lookup; retry');
 const rows=terms.map(term=>{
  const r=exact(term),direct=project(r?.senses);if(direct.length)return {term,kind:'exact',glosses:direct,grade:null};
  const candidates=r?.lemmas||[];
  if(candidates.length===1){const lemma=candidates[0],glosses=project(follow.get(bucket(lemma))?.get(lemma)?.senses);return {term,kind:'explicit-form',lemma,glosses,grade:null}}
  if(candidates.length>1)return {term,kind:'ambiguous-form',candidates:candidates.slice(0,8),glosses:[],grade:null};
  return {term,kind:'unknown',glosses:[],grade:null};
 });
 // Exact phrase/word hit wins over its component tokens. No sense selection.
 const visible=rows[0]?.kind==='exact'?rows.slice(0,1):rows;
 const native=locale==='ko'?await lookupKrdictBands(visible.filter(r=>r.kind==='exact').map(r=>r.term)):null;
 return {installed:true,source:SOURCE,definitionLocale:'zh',digest:pin.digest,headwords:pin.headwords,gradeEvidence:native?'krdict-native-band':'none',rows:visible.map(r=>({...r,...(native?.has(r.term)?{nativeBandEvidence:native.get(r.term)}:{})}))};
}
// Inline preview is stricter than explicit lookup: only exact lexical forms
// with at most two short distinct candidate glosses. No sense guessing,
// surface-form promotion, frequency-to-grade conversion, or network calls.
export function inlineGloss(senses){
 if(!Array.isArray(senses)||!senses.length)return null;
 const found=new Set();
 for(const sense of senses){if(!Array.isArray(sense?.glosses)||!sense.glosses.length)return null;
  for(const raw of sense.glosses){if(typeof raw!=='string')return null;const g=raw.trim();if(!g||!/[\p{Script=Han}]/u.test(g)||/[\p{C}]/u.test(g)||g.length>48)return null;found.add(g);if(found.size>2)return null}}
 const gloss=[...found].join('；');return gloss.length<=64?gloss:null;
}
// Expanded candidate evidence is opt-in and separate from the default preview.
export function contextGlossCandidates(senses){
 if(!Array.isArray(senses)||!senses.length)return null;
 const found=new Set();
 for(const sense of senses){if(!Array.isArray(sense?.glosses)||!sense.glosses.length)return null;for(const raw of sense.glosses){
  if(typeof raw!=='string')return null;const g=raw.trim();if(!g||!/[\p{Script=Han}]/u.test(g)||/[\p{C}]/u.test(g)||g.length>48)return null;found.add(g);if(found.size>6)return null
 }}return found.size>=2?[...found]:null
}
export async function lookupInlineBatch(locale,terms,contextTerms=[]){
 if(!supported(locale)||!Array.isArray(terms)||terms.length>128||new Set(terms).size!==terms.length||terms.some(t=>!validTerm(t)||normalizeTerm(t)!==t||t.length>80))throw Error('Invalid inline batch');
 if(!Array.isArray(contextTerms)||contextTerms.length>16||new Set(contextTerms).size!==contextTerms.length||contextTerms.some(t=>!terms.includes(t)))throw Error('Invalid contextual term subset');
 const context=new Set(contextTerms);
 const first=await snapshot(locale,terms.map(bucket)),meta=first.get('meta'),pin=MULTILINGUAL_PINS[locale];
 if(meta?.digest!==pin.digest||meta?.headwords!==pin.headwords)return {installed:false,rows:[]};
 const rows=terms.flatMap(term=>{const senses=first.get(bucket(term))?.get(term)?.senses,gloss=inlineGloss(senses),contextCandidates=context.has(term)?contextGlossCandidates(senses):null;return gloss||contextCandidates?[{term,gloss,...(contextCandidates?{contextCandidates}:{})}]:[]});
 const native=locale==='ko'?await lookupKrdictBands(rows.map(r=>r.term)):null;
 if((await multilingualStatus(locale))?.generation!==meta.generation)throw Error('Resource changed during lookup; retry');
 return {installed:true,source:SOURCE,digest:pin.digest,headwords:pin.headwords,definitionLocale:'zh',nativeBandsInstalled:!!native,rows:rows.map(r=>({...r,nativeBandEvidence:native?.get(r.term)??null}))};
}

export function bindMultilingualWorker(){
 let pending=0;
 chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg?.type!=='pareno-multilingual-zh-v011'||sender.id!==chrome.runtime.id||!Number.isInteger(sender.tab?.id)||sender.frameId!==0)return;
  if(!supported(msg.locale)||!['lookup','inline-batch','ensure-bundled'].includes(msg.action)||pending>=4||(msg.action==='lookup'&&(typeof msg.text!=='string'||msg.text.length>256))){respond({ok:false});return}
  pending++;const work=msg.action==='ensure-bundled'?ensureBundledMultilingual(msg.locale):msg.action==='inline-batch'?lookupInlineBatch(msg.locale,msg.terms,msg.contextTerms??[]):lookupMultilingual(msg.locale,msg.text);work.then(result=>respond({ok:true,...result}),()=>respond({ok:false})).finally(()=>pending--);return true;
 });
}
export function formatMultilingual(result){
 if(!result.installed)return 'Install the matching local Chinese-gloss dictionary in Resources.';
 const found=result.rows.filter(r=>r.kind!=='unknown');
 if(!found.length)return 'No exact dictionary entry or explicit word-form relation.';
 return found.map(r=>r.term+(r.kind==='explicit-form'?' → '+r.lemma:r.kind==='ambiguous-form'?' → '+r.candidates.join(' / '):'')+': '+(r.glosses.join('；')||(r.kind==='ambiguous-form'?'Ambiguous form; no meaning selected.':'No direct gloss found.'))+formatKrdictBand(r.nativeBandEvidence)).join('\n')+'\nChinese Wiktionary via Kaikki · candidate meanings · Chinese script unverified · exam grades unavailable.';
}
export function bindMultilingualPanel(doc,serial,onChange){
 const e=id=>doc.getElementById(id),select=e('multi-zh-locale'),file=e('multi-zh-file'),status=e('multi-zh-status'),install=e('multi-zh-install'),remove=e('multi-zh-remove');
 const refresh=async()=>{const locale=select.value,pin=MULTILINGUAL_PINS[locale],s=await multilingualStatus(locale);if(locale===select.value)status.textContent=s?pin.headwords.toLocaleString('en-US')+' headwords installed locally.':pin.headwords.toLocaleString('en-US')+' candidate headwords · '+(pin.bytes/1e6).toFixed(1)+' MB · not installed.'};
 const action=fn=>serial(async()=>{install.disabled=remove.disabled=select.disabled=file.disabled=true;try{status.textContent='Verifying and indexing locally…';await fn(select.value);await refresh();onChange?.()}catch(e){status.textContent=e.message}finally{install.disabled=remove.disabled=select.disabled=file.disabled=false}});
 select.onchange=()=>{file.value='';refresh().catch(e=>{status.textContent=e.message})};
 install.onclick=()=>action(async locale=>{await installMultilingual(locale,file.files?.[0],true);file.value=''});
 remove.onclick=()=>action(locale=>removeMultilingual(locale,true));
 refresh().catch(e=>{status.textContent=e.message});
}
