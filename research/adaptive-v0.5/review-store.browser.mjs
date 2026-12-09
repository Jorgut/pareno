export async function runStoreChecks(openReviewStore,exportReviewBackup,parseReviewBackup){
 const name='pareno-test-'+crypto.randomUUID();
 const a=await openReviewStore(indexedDB,name),b=await openReviewStore(indexedDB,name);
 const sense={locale:'en',source:'oewn',version:'2025',digest:'fixture',id:'bank-1'};
 const event={eventId:'r1',sense,rating:'good',reviewedAt:2000,product:'reader'};
 const check=(x,msg)=>{if(!x)throw new Error(msg)};
 const refuses=async(fn)=>{let failed=false;try{await fn()}catch{failed=true}check(failed,'Expected refusal')};
 try{
  const enrolled=await a.enroll(sense,1000);
  const results=await Promise.allSettled([a.record(event,enrolled.revision),b.record({...event,eventId:'r2',reviewedAt:3000},enrolled.revision)]);
  check(results.filter(r=>r.status==='fulfilled').length===1,'Atomic conflict refusal');
  const state=await b.snapshot();check(state.history.length===1,'One committed review');
  const backup=exportReviewBackup(state);
  check(parseReviewBackup(backup).history.length===1,'Valid backup');
  await refuses(()=>b.restore(backup,state.revision));
  await refuses(()=>b.clear(enrolled.revision));
  const cleared=await a.clear(state.revision);
  check(cleared.history.length===0&&cleared.cards.length===0,'Clear all');
  await refuses(()=>b.restore(JSON.stringify({...JSON.parse(backup),privateText:'invalid'}),cleared.revision));
  const restored=await b.restore(backup,cleared.revision);
  check(restored.history.length===1&&restored.cards.length===1,'Restore');
  a.close();
  const reopened=await openReviewStore(indexedDB,name);
  try{
   const persisted=await reopened.snapshot();
   check(JSON.stringify(persisted)===JSON.stringify(restored),'Persistence across reopen');
   const removed=await reopened.remove(sense,persisted.revision);
   check(!removed.cards.length&&!removed.history.length,'Cascade removal');
  }finally{reopened.close()}
  return 'PASS: native IndexedDB atomic conflict, backup, restore, reopen and removal';
 }finally{a.close();b.close();indexedDB.deleteDatabase(name)}
}
