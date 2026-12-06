// Owned browser renderer and portable v1 envelope. No external host certification.
import {validateTransfer,buildTransfer} from './protocol.mjs';
import {configure} from './v03.mjs';
export const SOURCE='pareno-curated-sense-fixtures',VERSION='1';
export function senseId(f){return f.id}
export function fixtureKey(f){return JSON.stringify([f.term.normalize('NFKC').trim().toLowerCase(),SOURCE,VERSION,f.id])}
export const validFixture=f=>!!(f&&f.gloss&&f.definition&&f.id&&f.term&&typeof f.text==='string'&&f.text.includes(f.term));
export function profileFrom({fixtures,states,level,correction='all',density='adaptive',consent,at}){
 return buildTransfer({consent,settings:{manualReading:configure({level}).level,correction,density},words:fixtures.filter(f=>validFixture(f)&&states.has(fixtureKey(f))).map(f=>({term:f.term,sourceId:SOURCE,sourceVersion:VERSION,senseId:f.id,state:states.get(fixtureKey(f)),at}))});
}
export function reviewProfile(raw,fixtures,states=new Map(),currentLevel='B1'){
 if(typeof raw!=='string'||raw.length>1000000)throw Error('Profile exceeds limit');
 const data=validateTransfer(JSON.parse(raw));const next=new Map(),unmapped=[],conflicts=[];
 const lookup=new Map(fixtures.filter(validFixture).map(f=>[fixtureKey(f),f]));
 for(const w of data.words){const key=JSON.stringify([w.term.normalize('NFKC').trim().toLowerCase(),w.sourceId,w.sourceVersion,w.senseId]);if(!lookup.has(key)){unmapped.push(w.senseId);continue}next.set(key,w.state);if(states.has(key)&&states.get(key)!==w.state)conflicts.push(w.senseId)}
 return {data,next,unmapped,conflicts,levelConflict:data.settings.manualReading!==null&&data.settings.manualReading!==currentLevel};
}
export function applyReviewed(review,states,{consent,policy}){
 if(consent!==true||!['keep','incoming'].includes(policy))throw Error('Explicit apply consent and conflict policy required');
 const merged=new Map(states);for(const [key,state] of review.next)if(policy==='incoming'||!merged.has(key))merged.set(key,state);
 return merged;
}
export function annotatedFixture(f,states,level){
 return validFixture(f)&&(states.get(fixtureKey(f))==='unfamiliar'||(states.get(fixtureKey(f))!=='known'&&['A1','A2','B1','B2','C1','C2'].indexOf(f.level)>['A1','A2','B1','B2','C1','C2'].indexOf(level)));
}
export function localEnglishVoices(engine){
 return (engine?.getVoices?.()??[]).filter(v=>v.localService===true&&/^en(?:-|_|$)/i.test(v.lang));
}
export function speakLocal(engine,Utterance,text,voice,onStatus=()=>{}){
 if(typeof Utterance!=='function'||!localEnglishVoices(engine).includes(voice)||typeof text!=='string'||!text.trim()||text.length>1000)throw Error('Verified local English voice unavailable');
 engine.cancel();const utterance=new Utterance(text);utterance.voice=voice;utterance.lang=voice.lang;utterance.onstart=()=>onStatus('Playback started');utterance.onend=()=>onStatus('Playback ended');utterance.onerror=()=>onStatus('Playback failed or cancelled');engine.speak(utterance);return utterance;
}
