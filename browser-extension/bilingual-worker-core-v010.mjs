// Local-only MV3 background bridge. No externally connectable channel, no network.
import {bilingualStatus,createBilingualReader} from './bilingual-store-v010.mjs';
import {createLanguageEngine} from './shared/language-engine-v010.mjs';
const reader=createBilingualReader(),engine=createLanguageEngine({reader}),TYPE='pareno-bilingual-v010',TERM=/^[a-z][a-z'-]{0,39}(?: [a-z][a-z'-]{0,39}){0,3}$/;
// Serialize batch access to avoid concurrent shard-cache churn. Bound queue.
let queue=Promise.resolve(),pending=0;
function project(term,rows){
 // Prefer FreeDict translation equivalents for words not already in the
 // page's local editorial/ECDICT/FreeDict dictionaries. Otherwise retain
 // candidate glosses, not an invented context-selected sense.
 const candidates=rows.filter(r=>r.source==='freedict-eng-zho'||r.source==='kaikki-zhwiktionary');
 const first=candidates.find(r=>r.source==='freedict-eng-zho')||candidates[0];if(!first)return null;
 const values=[...new Set(candidates.filter(r=>r.source===first.source).flatMap(r=>r.definitions))];
 let gloss='';for(const v of values){const next=gloss?gloss+'；'+v:v;if(next.length>160)break;gloss=next}if(!gloss)return null;
 return {term,gloss,source:first.source==='freedict-eng-zho'?'FreeDict':'Kaikki',definitionLocale:'zh'};
}
export function bindBilingualWorker(){
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
 if(msg?.type!==TYPE||sender.id!==chrome.runtime.id||!Number.isInteger(sender.tab?.id)||sender.frameId!==0)return;
 if(msg.action==='status'){bilingualStatus().then(s=>respond({ok:true,installed:!!s})).catch(()=>respond({ok:false}));return true}
 // Research inspection only from extension-owned pages, never content scripts.
 if(msg.action==='inspect'){
  const origin=chrome.runtime.getURL('');
  if(typeof sender.url!=='string'||!sender.url.startsWith(origin)||typeof msg.term!=='string'||msg.term.length<2||msg.term.length>80||!TERM.test(msg.term)||pending>=4){respond({ok:false});return}
  pending++;const task=queue.then(async()=>{
   const before=await bilingualStatus();if(!before)return {ok:true,installed:false,result:null};
   const result=await engine.inspect({term:msg.term});
   const after=await bilingualStatus();if(!after||after.generation!==before.generation)return {ok:false};
   return {ok:true,installed:true,result:{term:result.term,lookupTerm:result.lookupTerm,rows:result.rows.map(r=>({id:r.id,source:r.source,definitions:r.definitions,definitionLocale:r.definitionLocale})),morphology:result.morphology.status,context:result.context.status,support:result.support,annotationApproved:false}};
  });queue=task.catch(()=>{});task.then(respond,()=>respond({ok:false})).finally(()=>pending--);return true;
 }
 if(msg.action!=='lookup'||!Array.isArray(msg.terms)||msg.terms.length>256||msg.terms.some(t=>typeof t!=='string'||t.length<2||t.length>80||!TERM.test(t))||new Set(msg.terms).size!==msg.terms.length||pending>=4){respond({ok:false});return}
 pending++;const task=queue.then(async()=>{
 const status=await bilingualStatus();if(!status)return {ok:true,installed:false,rows:[]};
 const found=await reader.lookupMany(msg.terms);return {ok:true,installed:true,rows:found.map((rows,i)=>project(msg.terms[i],rows)).filter(Boolean)};
 });queue=task.catch(()=>{});task.then(respond,()=>respond({ok:false})).finally(()=>pending--);return true;
});
}
