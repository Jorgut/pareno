// Explicit, local, allowlisted diagnostic. Never serialize a raw tab, URL or page text.
const states=new Set(['annotated','no-matches','no-readable-root','no-readable-text','language-mismatch','page-language-unsupported','page-language-mixed','page-language-unknown','same-language','ungraded-disabled','permission-missing','registration-missing','script-unavailable','page-paused','starting','scan-error','configuration-error','site-off','unsupported-page','check-failed']);
const modes=new Set(['auto','once','paused']);
const rootKinds=new Set(['x-article','medium-story','substack-post','article','primary-column','main','manual-region','none']);
const counts=['annotations','scannedNodes','scannedChars','dictionaryEntries','frequencyEntries','studyGradeEntries','eligibleNewTerms','knownTermsSkipped'];
const builds=new Set(['v08-diagnostics-1','v08-performance-1','v08-accessibility-1','v09-hud-1']);
export function buildReadingReport(status={},version=''){
 const report={schema:1,kind:'pareno-reading-diagnostic',extensionVersion:/^\d+\.\d+\.\d+$/.test(version)?version:'unknown',state:states.has(status.state)?status.state:'check-failed',readerBuild:builds.has(status.readerBuild)?status.readerBuild:'unknown-or-legacy',pageMode:modes.has(status.pageMode)?status.pageMode:null,rootKind:rootKinds.has(status.rootKind)?status.rootKind:null};
 for(const k of counts)report[k]=Number.isSafeInteger(status[k])&&status[k]>=0&&status[k]<=1_000_000?status[k]:null;
 for(const k of ['packInstalled','budgetReached'])report[k]=typeof status[k]==='boolean'?status[k]:null;
 report.scanMs=Number.isFinite(status.scanMs)&&status.scanMs>=0&&status.scanMs<=60000?Math.round(status.scanMs*10)/10:null;
 report.contextualSenseGradesVerified=false;
 return report;
}
export function bindDiagnosticReport(doc,{read,version}){
 const el=id=>doc.getElementById(id),button=el('report-refresh'),output=el('report-output'),note=el('report-status'),download=el('report-download');
 let raw='';
 button.addEventListener('click',async()=>{
  button.disabled=true;download.disabled=true;raw='';output.value='';
  try{const status=await read();raw=JSON.stringify(buildReadingReport(status,version),null,2);output.value=raw;download.disabled=false;note.textContent='Review this aggregate report before sharing. No page text or website address included.'}
  catch{note.textContent='Could not read diagnostic. Try again.'}
  finally{button.disabled=false}
 });
 download.addEventListener('click',()=>{if(!raw)return;const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=doc.createElement('a');a.href=url;a.download='pareno-reading-diagnostic.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);note.textContent='Local report download requested.'});
}
