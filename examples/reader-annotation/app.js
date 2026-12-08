import {parseReaderLexicon,lookupReaderLexicon} from '../reader-import/reader-lexicon.js';
import {parseAnnotationTasks} from './annotation-core.js';
const $=id=>document.getElementById(id);
const state={pack:null,parsed:null,digest:null,answers:new Map(),cursor:0};
const announce=message=>{$('message').textContent=message;};
const create=(tag,value,className)=>{
 const e=document.createElement(tag);if(value!==undefined)e.textContent=value;
 if(className)e.className=className;
 return e;
};
async function readText(file,maxBytes){
 if(file.size===0||file.size>maxBytes)throw Error('File must be nonempty and <= '+(maxBytes/1e6)+' MB');
 return {text:new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()),bytes:await file.arrayBuffer()};
}
async function digestBytes(bytes){
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function clearTasks(){state.parsed=null;state.digest=null;state.answers.clear();state.cursor=0;updateUI();}
function updateUI(){
 const ready=Boolean(state.pack&&state.parsed);
 $('review').classList.toggle('hidden',!ready);
 $('empty').classList.toggle('hidden',ready);
 const total=state.parsed?.tasks.length||0,done=state.answers.size;
 $('summary').textContent=ready
  ?state.parsed.datasetId+' · '+done+' / '+total+' decisions · '+state.parsed.origin+' (release unverified)'
  :state.pack?'Inventory loaded · assign a task file':'No tasks loaded';
 $('export').disabled=!ready||done!==total;
 if(ready)renderTask();
}
function commitAnswer(){
 const task=state.parsed?.tasks[state.cursor];if(!task)return false;
 const chosen=document.querySelector('input[name="sense"]:checked');
 if(!chosen){announce('Choose a sense or select the explicit abstention option.');return false;}
 const senseId=chosen.value==='__ABSTAIN__'?null:chosen.value;
 const choices=lookupReaderLexicon(state.pack,task.term);
 if(senseId!==null&&!choices.some(x=>x.senseId===senseId))throw Error('Selected sense is not in the loaded inventory');
 state.answers.set(task.id,{id:task.id,senseId,note:$('note').value.slice(0,500)});
 announce('Decision recorded for '+task.id);
 updateUI();
 return true;
}
function renderTask(){
 const t=state.parsed.tasks[state.cursor];
 $('progress').textContent='02 · Task '+(state.cursor+1)+' of '+state.parsed.tasks.length+' · '+t.split.toUpperCase();
 $('term').textContent=t.term+' · '+t.language;
 $('source').textContent=t.sourceDocumentId+' · '+t.provenance.license+' · '+t.provenance.sourceUrl;
 $('context').textContent=t.context;
 const list=$('choices');list.replaceChildren();
 const answer=state.answers.get(t.id);
 const senses=lookupReaderLexicon(state.pack,t.term);
 for(const [i,hit] of senses.entries()){
  const label=create('label',undefined,'option');
  const radio=create('input');radio.type='radio';radio.name='sense';radio.value=hit.senseId;
  radio.id='sense-'+i;radio.checked=answer?.senseId===hit.senseId;
  const body=create('span');body.append(
   create('strong',hit.senseId+(hit.pos?' · '+hit.pos:'')),
   create('span',hit.definition),
   create('small',hit.matchKind==='source-asserted-form'?'Source-declared form of '+hit.form:'Exact written form'));
  label.append(radio,body);list.append(label);
 }
 const abstain=create('label',undefined,'option'),choice=create('input');
 choice.type='radio';choice.name='sense';choice.id='sense-abstain';choice.value='__ABSTAIN__';
 choice.checked=answer!==undefined&&answer.senseId===null;
 abstain.append(choice,create('span','Abstain · no reliable matching sense / insufficient context'));
 list.append(abstain);
 $('note').value=answer?.note||'';
 $('previous').disabled=state.cursor===0;
 $('next').textContent=state.cursor===state.parsed.tasks.length-1?'Save final decision':'Save decision and continue';
}
$('lexicon').addEventListener('change',async()=>{
 const file=$('lexicon').files[0];if(!file)return;
 try{
  const {text}=await readText(file,2_000_000);
  const pack=parseReaderLexicon(text);
  state.pack=pack;clearTasks();
  $('tasks').value='';
  announce('Sense inventory loaded: '+pack.source.id+' · '+pack.entries+' sense records. Load tasks.');
 }catch(err){state.pack=null;clearTasks();announce('Inventory rejected: '+err.message)}
});
$('tasks').addEventListener('change',async()=>{
 const file=$('tasks').files[0];if(!file)return;
 try{
  if(!state.pack)throw Error('Load a compatible sense inventory first');
  const {text,bytes}=await readText(file,8_000_000);
  const parsed=parseAnnotationTasks(text,state.pack);
  state.parsed=parsed;state.digest=await digestBytes(bytes);state.answers.clear();state.cursor=0;
  updateUI();announce('Tasks loaded without labels. Start your independent review.');
 }catch(err){clearTasks();announce('Tasks rejected: '+err.message)}
});
$('next').addEventListener('click',()=>{
 try{if(!commitAnswer())return;
  if(state.cursor<state.parsed.tasks.length-1){state.cursor++;updateUI()}
  else announce('All tasks reviewed. Export your own private review file.');
 }catch(err){announce('Decision rejected: '+err.message)}
});
$('previous').addEventListener('click',()=>{
 if(state.cursor>0){state.cursor--;updateUI()}
});
$('export').addEventListener('click',()=>{
 try{
  const reviewerId=$('reviewer').value.trim();
  if(!/^[\p{L}\p{N}][\p{L}\p{N}._-]{1,79}$/u.test(reviewerId))throw Error('Use a reviewer ID of 2–80 letters, digits, dots, dashes or underscores');
  if(!state.parsed||state.answers.size!==state.parsed.tasks.length)throw Error('Complete all decisions');
  const payload={schemaVersion:1,datasetId:state.parsed.datasetId,
   taskSha256:state.digest,reviewerId,
   decisions:state.parsed.tasks.map(t=>state.answers.get(t.id))};
  const data=JSON.stringify(payload,null,2)+'\n';
  const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='pareno-review-'+reviewerId+'.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  announce('Private review exported. Do not share it with the other first-pass reviewer.');
 }catch(err){announce('Cannot export: '+err.message)}
});
updateUI();
