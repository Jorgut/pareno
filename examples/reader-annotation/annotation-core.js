// PARENO Reader V0.17. Pure validation shared by the offline browser reviewer and compiler.
// Reviewers annotate against a fixed Reader lexicon sense inventory. They never see other labels.
import {lookupReaderLexicon} from '../reader-import/reader-lexicon.js';

const isRecord=v=>v!==null && typeof v==='object' && !Array.isArray(v);
const bounded=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const allowedLicense=new Set(['CC0-1.0','CC-BY-4.0','PDM-1.0','CC-BY-NC-4.0','CC-BY-NC-SA-4.0']);
export function parseAnnotationTasks(source,lexicon){
 if(typeof source!=='string'||!source.trim()||source.length>8_000_000)throw Error('Task file must contain <=8 MB of nonempty JSONL');
 if(!lexicon?.source||!(lexicon.index instanceof Map))throw Error('Load the compatible sense inventory first');
 const lines=source.trim().split(/\r?\n/);
 if(lines.length>10000)throw Error('Too many annotation tasks');
 const ids=new Set(),docs=new Map(),contexts=new Map(),result=[];
 let datasetId=null,origin=null;
 for(const [index,line] of lines.entries()){
  let row;try{row=JSON.parse(line)}catch{throw Error('Invalid JSONL at line '+(index+1))}
  if(!isRecord(row)||!bounded(row.id,120)||!bounded(row.datasetId,120)||
     !bounded(row.sourceDocumentId,120)||!bounded(row.language,30)||!bounded(row.term,100)||
     !bounded(row.context,4000)||!['development','validation'].includes(row.split)||
     !['synthetic','natural'].includes(row.origin)||!isRecord(row.provenance)||
     !bounded(row.provenance.sourceUrl,600)||!bounded(row.provenance.license,80)||
     !allowedLicense.has(row.provenance.license))
    throw Error('Invalid task or provenance at line '+(index+1));
  if(ids.has(row.id))throw Error('Duplicate task ID: '+row.id);
  ids.add(row.id);
  if(datasetId!==null&&row.datasetId!==datasetId)throw Error('Dataset IDs differ');
  if(origin!==null&&row.origin!==origin)throw Error('Synthetic and natural tasks cannot be mixed');
  datasetId=row.datasetId;origin=row.origin;
  const old=docs.get(row.sourceDocumentId);
  if(old&&old!==row.split)throw Error('Source document assigned across development and validation');
  docs.set(row.sourceDocumentId,row.split);
  const ctx=row.context.normalize('NFC').trim().toLowerCase();
  const other=contexts.get(ctx);
  if(other&&other!==row.split)throw Error('Duplicate passage across development and validation');
  contexts.set(ctx,row.split);
  if(!lookupReaderLexicon(lexicon,row.term).length)
   throw Error('Term '+row.term+' lacks compatible Reader sense candidates');
  // Reject embedded gold labels. Reviewers must remain blind to ground truth and others' work.
  if('goldSenseId' in row||'labels' in row||'answer' in row||'modelSuggestion' in row)
   throw Error('Annotation task contains answer leakage');
  result.push({id:row.id,datasetId:row.datasetId,sourceDocumentId:row.sourceDocumentId,
   language:row.language,term:row.term,context:row.context,split:row.split,origin:row.origin,
   provenance:row.provenance});
 }
 return {datasetId,origin,tasks:result};
}
export function parseAnnotationReview(text,{tasks,datasetId,taskSha256,lexicon}){
 if(typeof text!=='string'||text.length>8_000_000)throw Error('Review file too large');
 let data;try{data=JSON.parse(text)}catch{throw Error('Malformed reviewer JSON')}
 if(!isRecord(data)||data.schemaVersion!==1||data.datasetId!==datasetId||
    data.taskSha256!==taskSha256||!bounded(data.reviewerId,80)||
    !Array.isArray(data.decisions)||data.decisions.length!==tasks.length)
  throw Error('Review count, version, dataset or task digest mismatch');
 const byId=new Map(tasks.map(t=>[t.id,t])),decisions=new Map();
 for(const item of data.decisions){
  if(!isRecord(item)||!bounded(item.id,120)||!byId.has(item.id)||decisions.has(item.id)||
     !('senseId' in item)||!(item.senseId===null||bounded(item.senseId,100))||
     (item.note!==undefined&&typeof item.note!=='string')||
     (typeof item.note==='string'&&item.note.length>500))
   throw Error('Invalid, missing or duplicated reviewer decision');
  const source=byId.get(item.id),candidates=lookupReaderLexicon(lexicon,source.term);
  if(item.senseId!==null&&!candidates.some(x=>x.senseId===item.senseId))
   throw Error('Reviewer picked an unknown sense ID for '+item.id);
  decisions.set(item.id,{id:item.id,senseId:item.senseId,note:item.note??''});
 }
 return {reviewerId:data.reviewerId,decisions};
}
export function summarizeAnnotationAgreement(tasks,first,second){
 if(first.reviewerId===second.reviewerId)throw Error('Independent reviewers must have distinct declared IDs');
 const agreed=[],disagreed=[];
 for(const task of tasks){
  const a=first.decisions.get(task.id),b=second.decisions.get(task.id);
  if(!a||!b)throw Error('Both reviewers must finish every assigned task');
  if(a.senseId===b.senseId)agreed.push({task,a:a.senseId,b:b.senseId});
  else disagreed.push({taskId:task.id,sourceDocumentId:task.sourceDocumentId,
   language:task.language,term:task.term,first:{reviewer:first.reviewerId,...a},second:{reviewer:second.reviewerId,...b}});
 }
 return {agreed,disagreed,total:tasks.length,agreementRate:Number((agreed.length/tasks.length).toFixed(4))};
}
