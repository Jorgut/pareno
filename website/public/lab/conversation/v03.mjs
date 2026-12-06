// V0.3 local reference adapter; no live AI, no storage, no implicit level assessment.
import {segments,reconstruct} from './protocol.mjs';
export const STYLES=['Compact','Expanded','Research','Developer'];
export const PLACEMENTS=['Inline','Glossary','Hybrid'];
export const VISUALS=['Off','Adaptive','On demand'];
export const LEVELS=['A1','A2','B1','B2','C1','C2'];
const checked=(v,a)=>{if(!a.includes(v))throw Error('Invalid setting');return v};
export function configure(o={}){return {style:checked(o.style??'Compact',STYLES),placement:checked(o.placement??'Inline',PLACEMENTS),visuals:checked(o.visuals??'Off',VISUALS),level:checked(o.level??'B1',LEVELS)}}
export const senseKey=c=>JSON.stringify([c.sourceId??'pareno-local-fixture',c.sourceVersion??'1',c.lemma,c.senseId]);
export function feedback(state,c,value){if(!c?.lemma||!c?.senseId||!['known','unfamiliar','reset'].includes(value))throw Error('Invalid feedback');const next=new Map(state);if(value==='reset')next.delete(senseKey(c));else next.set(senseKey(c),value);return next}
export function renderPlan({text,settings={},candidates=[],known=new Map(),protectedRanges=null,clean=false,channel='final',visualRelevant=false,visualRequested=false}){
 const config=configure(settings);const protectedOutput=clean||channel!=='final'||!Array.isArray(protectedRanges);
 const eligible=candidates.filter(c=>c&&c.gloss&&known.get(senseKey(c))!=='known'&&(known.get(senseKey(c))==='unfamiliar'||LEVELS.indexOf(c.level)>LEVELS.indexOf(config.level)));
 const seen=new Set();const selected=eligible.filter(c=>{const k=senseKey(c);if(seen.has(k))return false;seen.add(k);return true});
 const parts=segments({text,enabled:!protectedOutput,clean:protectedOutput,protectedRanges,candidates:selected});
 const glossary=[];let n=0;const output=parts.map(p=>{
 if(p.kind!=='hint')return p.text;
 const c=selected.find(x=>x.senseId===p.senseId&&x.lemma===p.lemma);
 const note=p.gloss+(config.style==='Expanded'&&c?.definition?' ; '+c.definition:'');
 const inline=config.placement==='Inline'||(config.placement==='Hybrid'&&n++===0);
 if(!inline){glossary.push({term:p.text,gloss:note,senseId:p.senseId});return p.text}
 return p.text+' ('+note+')';
 }).join('');
 return {source:reconstruct(parts),output,glossary,parts,visual:!protectedOutput&&((config.visuals==='Adaptive'&&visualRelevant)||((config.visuals==='On demand'||config.visuals==='Adaptive')&&visualRequested)),tier:'Basic'};
}
