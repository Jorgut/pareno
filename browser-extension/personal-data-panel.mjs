import {deletionSnapshot} from './personal-data-v067.mjs';
import {learningWrite} from './learning-client.mjs';
export function bindPersonalData(root,{storage,serial,onChanged,onDeleted}){
 const el=id=>root.getElementById(id),status=el('personal-delete-status');let pending=null,revision=0;
 const scopes=()=>['daily','senses','selections'].filter(s=>el('personal-delete-'+s).checked);
 const reset=()=>{revision++;pending=null;el('personal-delete-confirm').checked=false;el('personal-delete-execute').disabled=true};
 const run=fn=>serial(async()=>{try{await fn()}catch(e){reset();status.textContent=e.message||'Local data operation failed.'}});
 for(const s of ['daily','senses','selections'])el('personal-delete-'+s).onchange=()=>{reset();status.textContent='Selection changed. Preview deletion.'};
 el('personal-delete-confirm').onchange=()=>{el('personal-delete-execute').disabled=!pending||!el('personal-delete-confirm').checked};
 el('personal-delete-preview').onclick=()=>run(async()=>{reset();const gen=revision,selected=scopes(),p=await deletionSnapshot(await storage.get(null),selected);if(gen!==revision)throw Error('Data changed. Preview again.');pending={scopes:selected,token:p.token};status.textContent=p.counts.dailyKeys+' daily feedback/review storage keys · '+p.counts.senseStore+' sense-feedback store · '+p.counts.selectionStore+' saved-selection store. Only selected categories will be removed.';if(!p.keys.length){pending=null;status.textContent='No stored data in selected categories.'}});
 el('personal-delete-execute').onclick=()=>{if(!pending||!el('personal-delete-confirm').checked)return;const chosen=pending;reset();return run(async()=>{await learningWrite('personal-delete',{...chosen,consent:true});await onDeleted?.();status.textContent='Selected local data deleted. Exported files, other devices, dictionaries, preferences and site permissions are unchanged.'})};
 onChanged?.addListener((changes,area)=>{if(area==='local'&&Object.keys(changes).some(k=>k==='parenoLearningV1'||k==='selections'||k.startsWith('parenoDailyFeedbackV1:')||k.startsWith('parenoDailyReviewV1:'))&&pending){reset();status.textContent='Local data changed. Preview deletion again.'}});
}
