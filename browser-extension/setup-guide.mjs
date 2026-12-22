// Local guide progress only. Never requests permissions or alters reader preferences.
export const SETUP_KEY='parenoBrowserSetupV1';
export const setupSteps=Object.freeze([
 Object.freeze({title:'Choose your languages',description:'Choose a target and support language in Reading preferences. Automatic page hints currently support English with Simplified Chinese; other pairs use the local sample.',action:'Open language preferences',target:'target'}),
 Object.freeze({title:'Set reading preferences',description:'Choose your preferred level and annotation limit. A level is a reading preference, not a proficiency assessment. Keep ungraded vocabulary enabled for the current English–Chinese pilot.',action:'Open reading preferences',target:'level'}),
 Object.freeze({title:'Try reading on a website',description:'Open a standard HTTPS article. Select Enable automatic reading only if you want to grant access to this site, or use Annotate this page for a one-time attempt. Check reading status to see the actual result. You can finish this guide without granting permission.',action:'Open site controls',target:'daily-on'})
]);
export function normalizeSetup(value){
 if(!value||value.schema!==1)return {schema:1,step:0,dismissed:false};
 return {schema:1,step:Number.isInteger(value.step)?Math.max(0,Math.min(setupSteps.length-1,value.step)):0,dismissed:value.dismissed===true};
}
export function transitionSetup(value,action){
 const state=normalizeSetup(value);
 switch(action){
 case 'next':return state.step===setupSteps.length-1?{...state,dismissed:true}:{...state,step:state.step+1};
 case 'back':return {...state,step:Math.max(0,state.step-1)};
 case 'skip':return {...state,dismissed:true};
 case 'reopen':return {schema:1,step:0,dismissed:false};
 default:return state;
 }
}
export async function bindSetupGuide(doc,storage){
 const el=id=>doc.getElementById(id);
 let state=normalizeSetup(),busy=false;
 const guide=el('setup-guide'),reopen=el('setup-reopen'),status=el('setup-status');
 function render(focus=false){
  guide.hidden=state.dismissed;reopen.hidden=!state.dismissed;
  if(state.dismissed){if(focus)reopen.focus();return}
  const step=setupSteps[state.step];el('setup-progress').textContent='Step '+(state.step+1)+' of '+setupSteps.length;
  el('setup-heading').textContent=step.title;el('setup-description').textContent=step.description;
  el('setup-jump').textContent=step.action;el('setup-back').disabled=state.step===0;
  el('setup-next').textContent=state.step===setupSteps.length-1?'Finish guide':'Next';
  if(focus)el('setup-heading').focus();
 }
 try{const saved=await storage.get(SETUP_KEY);state=normalizeSetup(saved[SETUP_KEY])}catch{status.textContent='Guide progress could not be loaded.'}
 async function change(action){
  if(busy)return;busy=true;
  try{const next=transitionSetup(state,action);await storage.set({[SETUP_KEY]:next});state=next;status.textContent='';render(true)}
  catch{status.textContent='Guide progress could not be saved.'}
  finally{busy=false}
 }
 el('setup-next').addEventListener('click',()=>change('next'));el('setup-back').addEventListener('click',()=>change('back'));el('setup-skip').addEventListener('click',()=>change('skip'));reopen.addEventListener('click',()=>change('reopen'));
 el('setup-jump').addEventListener('click',()=>{const step=setupSteps[state.step];let target=el(step.target);if(target?.disabled)target=el('site-heading');if(!target)return;if(target.tagName==='H1')target.tabIndex=-1;target.scrollIntoView({block:'center'});target.focus({preventScroll:true})});
 render();
}
