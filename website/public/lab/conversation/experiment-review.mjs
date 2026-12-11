// Local validation of self-rated records, not evidence authentication or a live experiment.
const STATES=['missing','pass','partial','fail'];
const ARMS=['Prompt','Skill','Global instructions','Baseline'];
const HOSTS=['ChatGPT Chat','Claude','WorkBuddy','Antigravity','Gemini','Grok','Muse','Perplexity','DeepSeek','OpenCode CLI','Doubao'];
const ID=/^[A-Za-z0-9_-]{1,64}$/;
const allowed=['schemaVersion','scope','date','host','arm','client','model','device','repeat','activation','experimentId','sessionId','settingsId','profileId','activationEvidenceId','results'];
function exactKeys(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))}
const label=v=>typeof v==='string'&&v.length>0&&v.length<=80&&!/[\r\n<>@/\\]/.test(v);
export function validateRun(run,caseIds){
 if(!exactKeys(run,allowed)||run.schemaVersion!==2||run.scope!=='manual self-rated run, not certified')throw Error('Unsupported or incomplete record schema; use runner V2.');
 if(!HOSTS.includes(run.host)||!ARMS.includes(run.arm)||![1,2,3].includes(run.repeat)||!STATES.includes(run.activation)||run.activation==='partial')throw Error('Invalid host, arm, repeat or activation state.');
 if(!['client','model','device'].every(k=>label(run[k]))||!['experimentId','sessionId','settingsId','profileId'].every(k=>typeof run[k]==='string'&&ID.test(run[k])))throw Error('Invalid metadata.');
 if(typeof run.date!=='string'||!Number.isFinite(Date.parse(run.date))||new Date(run.date).toISOString()!==run.date)throw Error('Invalid timestamp.');
 if(run.activationEvidenceId!==null&&(typeof run.activationEvidenceId!=='string'||!ID.test(run.activationEvidenceId)))throw Error('Invalid activation evidence ID.');
 if(!Array.isArray(run.results)||run.results.length!==caseIds.length)throw Error('Case count mismatch.');
 const seen=new Set();
 for(const row of run.results){
  if(!exactKeys(row,['caseId','result','evidenceId'])||!caseIds.includes(row.caseId)||seen.has(row.caseId)||!STATES.includes(row.result))throw Error('Invalid or duplicate case.');
  if(row.evidenceId!==null&&(typeof row.evidenceId!=='string'||!ID.test(row.evidenceId)))throw Error('Invalid case evidence ID.');
  if(row.result!=='missing'&&!row.evidenceId)throw Error('Evidence ID required: '+row.caseId);
  seen.add(row.caseId);
 }
 return run;
}
export function reviewRuns(raw,caseIds){
 if(typeof raw!=='string'||raw.length>1_000_000)throw Error('Input exceeds limit.');
 const records=JSON.parse(raw);if(!Array.isArray(records)||records.length>200)throw Error('Expected an array of at most 200 records.');
 const groups=new Map(),sessions=new Set();
 for(const record of records){
  const r=validateRun(record,caseIds);
  if(sessions.has(r.sessionId))throw Error('Duplicate session ID: '+r.sessionId);sessions.add(r.sessionId);
  const key=JSON.stringify([r.experimentId,r.host,r.client,r.model,r.device,r.settingsId,r.profileId]);
  const group=groups.get(key)??{experimentId:r.experimentId,host:r.host,client:r.client,model:r.model,device:r.device,settingsId:r.settingsId,profileId:r.profileId,runs:new Map()};
  const slot=r.arm+':'+r.repeat;if(group.runs.has(slot))throw Error('Duplicate arm/repeat: '+slot);group.runs.set(slot,r);groups.set(key,group);
 }
 const output=[];
 for(const g of groups.values()){
  const eligible=r=>r&&[r.client,r.model,r.device].every(x=>x.trim().toLowerCase()!=='unknown')&&r.activation==='pass'&&!!r.activationEvidenceId;
  const pairs=[];
  for(const repeat of [1,2,3]){
   const a=g.runs.get('Prompt:'+repeat),b=g.runs.get('Skill:'+repeat);
   if(!eligible(a)||!eligible(b)||a.activationEvidenceId===b.activationEvidenceId)continue;
   const cases=caseIds.map(id=>{const x=a.results.find(r=>r.caseId===id),y=b.results.find(r=>r.caseId===id);return {caseId:id,prompt:x.result,skill:y.result,comparable:x.result!=='missing'&&y.result!=='missing'&&x.evidenceId!==y.evidenceId}});
   pairs.push({repeat,cases});
  }
  const completePairs=pairs.filter(p=>p.cases.every(c=>c.comparable)).length;
  const {runs,...meta}=g;output.push({...meta,recordCount:runs.size,matchedPairs:pairs.length,completePairs,readyForManualReview:completePairs===3,pairs});
 }
 return {recordCount:records.length,groups:output,scope:'Structural matching only; self-reported evidence IDs are not authenticated. No causal conclusion or aggregate ranking.'};
}
