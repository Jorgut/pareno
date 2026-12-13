import {learningWrite} from './learning-client.mjs';
import {fromBrowser,exportProfile,parseProfile,previewProfile,applyProfile} from './learning-profile-v053.mjs';
export function bindLearningProfile(root,{storage,serial,onChanged}){
 const el=id=>root.querySelector('#'+id),status=el('learning-profile-status');let pending=null,generation=0;
 const scopes=()=>({daily:el('profile-daily').checked,senses:el('profile-senses').checked});
 const reset=()=>{generation++;pending=null;el('profile-merge').disabled=true};
 const run=fn=>serial(async()=>{try{await fn()}catch(e){reset();status.textContent=e.message}});
 el('profile-download').onclick=()=>run(async()=>{const raw=exportProfile(fromBrowser(await storage.get(null),scopes(),true),true),url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=root.createElement('a');a.href=url;a.download='pareno-learning-profile-v1.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Selected learning data export requested.'});
 for(const id of ['profile-file','profile-daily','profile-senses'])el(id).onchange=reset;
 el('profile-preview').onclick=()=>run(async()=>{reset();const gen=generation,f=el('profile-file').files?.[0],s=scopes();if(!s.daily&&!s.senses)throw Error('Choose a scope.');if(!f||f.size>16_000_000)throw Error('Select a learning profile under 16 MB.');const incoming=parseProfile(await f.text()),p=previewProfile(await storage.get(null),incoming,s);if(gen!==generation)throw Error('File, scope or feedback changed. Preview again.');pending={incoming,scopes:s,base:p.base};status.textContent=Object.entries(p.counts).map(([k,v])=>k+': '+v).join(' · ');el('profile-merge').disabled=false});
 el('profile-merge').onclick=()=>run(async()=>{if(!pending)throw Error('Preview first.');const chosen=pending,gen=generation,data=await storage.get(null);if(gen!==generation)throw Error('Feedback or scope changed. Preview again.');await learningWrite('profile-merge',{raw:exportProfile(chosen.incoming,true),scopes:chosen.scopes,base:chosen.base});reset();el('profile-file').value='';status.textContent='Reviewed learning profile merged locally. Existing records kept.'});
 onChanged?.addListener((changes,area)=>{if(area==='local'&&Object.keys(changes).some(k=>k==='parenoLearningV1'||k.startsWith('parenoDailyFeedbackV1:')||k.startsWith('parenoDailyReviewV1:')))reset()});
}
