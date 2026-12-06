import {LOCALES} from './language.mjs';
const digestRE=/^[a-f0-9]{64}$/;
const channels=['reader','writer','conversation'];
const text=x=>typeof x==='string'&&x.trim().length>0;
const key=x=>x.normalize('NFC');
export const PACK_LOCALES=Object.freeze([...LOCALES]);
export function validateManifest(m,registry){
 const r=registry.find(x=>x.id===m?.source&&x.version===m?.version&&x.sha256===m?.sha256);
 if(!r||r.status!=='approved-local'||!digestRE.test(m.sha256)||!PACK_LOCALES.includes(m.locale)||!r.locales.includes(m.locale)||m.license!==r.license||!text(r.attribution)||!text(r.licenseUrl))throw Error('Unapproved resource or version');
 return {...m,attribution:r.attribution,licenseUrl:r.licenseUrl};
}
export class LexicalLibrary{
 #packs=new Map(); #feedback=new Map(); #registry;
 constructor(registry=[]){this.#registry=structuredClone(registry)}
 async install(bytes,manifest,parse){
  const m=validateManifest(manifest,this.#registry);
  if(!(bytes instanceof Uint8Array)||bytes.length>150_000_000)throw Error('Invalid pack bytes');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==m.sha256)throw Error('Resource digest mismatch');
  const rows=await parse(bytes,m);if(!Array.isArray(rows)||!rows.length||rows.length>2_000_000)throw Error('Invalid pack rows');
  const idx=new Map(),ids=new Set();
  for(const r of rows){
   if(!text(r.id)||ids.has(r.id)||!Array.isArray(r.forms)||!r.forms.length||!r.forms.every(text)||!Array.isArray(r.definitions)||!r.definitions.length||!r.definitions.every(text))throw Error('Invalid or duplicate sense');
   ids.add(r.id);
   const row={id:r.id,forms:[...new Set(r.forms)],definitions:[...r.definitions],reading:text(r.reading)?r.reading:null,locale:m.locale,source:m.source,version:m.version,digest:m.sha256,license:m.license,attribution:m.attribution,licenseUrl:m.licenseUrl};
   for(const form of new Set(row.forms.map(key))){const a=idx.get(form)||[];a.push(row);idx.set(form,a)}
  }
  const id=JSON.stringify([m.locale,m.source]);this.#packs.set(id,{manifest:m,index:idx,senses:ids.size});return {id,senses:ids.size,forms:idx.size};
 }
 list(){return [...this.#packs].map(([id,p])=>({id,manifest:structuredClone(p.manifest),senses:p.senses,forms:p.index.size}))}
 remove(id){return this.#packs.delete(id)}
 query({term,locale,channel}){if(!channels.includes(channel)||!PACK_LOCALES.includes(locale)||!text(term)||term.length>256)throw Error('Invalid query');return structuredClone([...this.#packs.values()].filter(p=>p.manifest.locale===locale).flatMap(p=>p.index.get(key(term))||[]))}
 feedback({locale,source,version,digest,id,decision,channel,consent}){if(consent!==true||!channels.includes(channel)||!['known','unfamiliar','correct','incorrect','unsure'].includes(decision))throw Error('Explicit feedback required');
 const pack=this.#packs.get(JSON.stringify([locale,source]));if(!pack||pack.manifest.version!==version||pack.manifest.sha256!==digest)throw Error('Unknown resource version');
 if(![...pack.index.values()].some(a=>a.some(r=>r.id===id)))throw Error('Unknown sense');
 const row={locale,source,version,digest,id,decision,channel};this.#feedback.set(JSON.stringify([locale,source,version,digest,id,decision==='known'||decision==='unfamiliar'?'learning':'accuracy']),row);return structuredClone(row)}
 exportFeedback(consent){if(consent!==true)throw Error('Consent required');return structuredClone([...this.#feedback.values()])}
}
export function validateGrade(g){if(!PACK_LOCALES.includes(g?.locale)||![g.scheme,g.level,g.source,g.version].every(text))throw Error('Invalid grade');return {...g};}
