// Reference interface for all three products; callers must supply trusted source metadata.
import {locale,compatible,direction,detectText,LEVELS} from './language.mjs';
import {activeEntry,lookupState} from './profile.mjs';
import {segments,reconstruct} from '../conversation/protocol.mjs';
export function dictionaryEntry(pack,target,senseId){
 if(!pack||typeof pack.id!=='string'||typeof pack.version!=='string'||!Array.isArray(pack.entries))throw Error('Invalid dictionary pack');
 const matches=pack.entries.filter(e=>compatible(e.lang,target)&&e.senseId===senseId);
 return matches.length===1?matches[0]:null;
}
export function glossFor(entry,support){if(!entry||compatible(entry.lang,support))return null;const matches=Object.entries(entry.glosses).filter(([tag])=>compatible(tag,support));return matches.length===1?matches[0][1]:null}
export const feedbackRow=(pack,entry,state,at)=>({term:entry.term,sourceId:pack.id,sourceVersion:pack.version,senseId:entry.lang+':'+entry.senseId,state,at});
export function makePlan({product,text,sourceLanguage=null,profile,pack,candidates=[],protectedRanges=null,channel='final',clean=false,enabled=false}){
 if(!['Reader','Writer','Conversation'].includes(product)||typeof text!=='string')throw Error('Invalid product or text');
 const entry=activeEntry(profile);
 const resolved=sourceLanguage?locale(sourceLanguage):(text.length<=20000?detectText(text).language:null);
 const plain=()=>({product,sourceLanguage:resolved,direction:resolved?direction(resolved):'auto',parts:[{kind:'text',text}],source:text,reason:'plain fallback'});
 if(!enabled||clean||channel!=='final'||!entry||!resolved||!compatible(resolved,entry.target)||!Array.isArray(protectedRanges)||!Array.isArray(candidates))return plain();
 const accepted=[];
 const boundaries=new Set([0,text.length]);for(const x of new Intl.Segmenter(resolved,{granularity:'grapheme'}).segment(text))boundaries.add(x.index);
 for(const c of candidates){
  if(!c||!boundaries.has(c.start)||!boundaries.has(c.end))continue;
  const e=dictionaryEntry(pack,entry.target,c.senseId);if(!e||e.term!==text.slice(c.start,c.end))continue;
  const gloss=glossFor(e,entry.support),state=lookupState(entry,feedbackRow(pack,e,'known',''));if(!gloss||state==='known'||(state!=='unfamiliar'&&(!LEVELS.includes(e.illustrativeLevel)||LEVELS.indexOf(e.illustrativeLevel)<=LEVELS.indexOf(entry.envelope.settings.manualReading??'B1'))))continue;
  accepted.push({start:c.start,end:c.end,exact:e.term,lemma:e.term,senseId:e.lang+':'+e.senseId,gloss});
 }
 const parts=segments({text,enabled:true,protectedRanges,candidates:accepted});
 return {product,sourceLanguage:resolved,direction:direction(resolved),supportLanguage:entry.support,parts,source:reconstruct(parts),reason:'explicit sense candidates only'};
}
// Require a local voice with same language/script. If a region is explicitly requested, require it too.
export function voicesFor(voices,target){
 const requested=new Intl.Locale(locale(target));
 return voices.filter(v=>{try{const l=new Intl.Locale(locale(v.lang));return v.localService===true&&compatible(l.toString(),target)&&(!requested.region||l.region===requested.region)}catch{return false}});
}
export function speak(engine,Utterance,text,target,voice,onStatus=()=>{}){
 if(typeof Utterance!=='function'||!voicesFor(engine?.getVoices?.()??[],target).includes(voice)||typeof text!=='string'||!text.trim()||text.length>1000)throw Error('No matching local voice');
 engine.cancel();const u=new Utterance(text);u.voice=voice;u.lang=voice.lang;u.onstart=()=>onStatus('Playback started');u.onend=()=>onStatus('Playback ended');u.onerror=()=>onStatus('Playback failed or cancelled');engine.speak(u);return u;
}
export function renderPlan(document,container,plan,tier,onInspect){
 if(!['Basic','Enhanced','Native'].includes(tier))throw Error('Invalid tier');
 let fallbacks=0;
 container.replaceChildren();container.dir=plan.direction;if(plan.sourceLanguage)container.lang=plan.sourceLanguage;else container.removeAttribute('lang');
 for(const p of plan.parts){
  if(p.kind!=='hint'){container.append(document.createTextNode(p.text));continue}
  const gloss=document.createElement('bdi');gloss.dir='auto';gloss.lang=plan.supportLanguage;gloss.textContent=p.gloss;
  if(tier==='Basic'){container.append(document.createTextNode(p.text+' ('),gloss,document.createTextNode(')'));continue}
  const button=document.createElement('button');button.type='button';button.className='word';button.setAttribute('aria-label','Inspect '+p.text);button.onclick=()=>onInspect(p,button);
  const inline=()=>{button.textContent=p.text;return [button,document.createTextNode(' ('),gloss,document.createTextNode(')')]};
  if(tier==='Native'){const ruby=document.createElement('ruby'),rt=document.createElement('rt');button.append(gloss);rt.append(button);ruby.append(document.createTextNode(p.text),rt);container.append(ruby);
   if(container.clientWidth>0&&ruby.getBoundingClientRect().width>container.clientWidth){ruby.replaceWith(...inline());fallbacks++;}
  }else container.append(...inline());
 }
 return {fallbacks};
}
