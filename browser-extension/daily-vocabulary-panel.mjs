import {startSession,advanceSession,reconcileSession,sessionProgress,SESSION_LIMIT} from './daily-review-session-v066.mjs';
import {learningWrite} from './learning-client.mjs';
import {REVIEW_PREFIX,collectReview,dueQueue,reviewSummary,recordReview,reviewStorageKey} from './daily-vocabulary-review.mjs';
import {PACK_KEY,PACK_DIGEST} from './daily-bilingual-pack.mjs';
import {PREFIX,STATES,collectVocabulary,vocabularyView,reviewQueue,summary,changeVocabulary,exportVocabulary,parseVocabularyBackup,previewVocabularyMerge} from './daily-vocabulary.mjs';
export function bindDailyVocabulary(root,{storage,serial,onChanged,loadGlossary}){
 const el=id=>root.querySelector('#'+id),status=el('vocab-status'),list=el('vocab-list'),doc=root.ownerDocument||root;
 let lastDueSignature='',items=[],scheduled=[],page=0,pending=null,generation=0,reviewKey=null,session=null,revealed=false,glossary=null,bilingual=null;
 const node=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e};
 const read=async()=>collectVocabulary(await storage.get(null));
 const dateLabel=t=>new Date(t).toLocaleString();
 const currentQueue=()=>dueQueue(collectReview(items,Object.fromEntries(scheduled.filter(r=>r.schedule).map(r=>[reviewStorageKey(r.key),r.schedule])),Date.now()));
 const snapshot=xs=>exportVocabulary(xs,true);
 const clearPending=()=>{pending=null;el('vocab-merge').disabled=true};
 const run=fn=>serial(async()=>{try{await fn()}catch(e){status.textContent=e.message||'Local vocabulary action failed.'}});
 const action=(text,fn)=>{const b=node('button',text);b.type='button';b.onclick=()=>{b.disabled=true;return run(async()=>{try{await fn()}finally{if(b.isConnected)b.disabled=false}})};return b};
 function render(){
  lastDueSignature=JSON.stringify(currentQueue().map(r=>r.key));
  const counts=summary(items),stats=reviewSummary(collectReview(items,Object.fromEntries(scheduled.filter(r=>r.schedule).map(r=>[reviewStorageKey(r.key),r.schedule])),Date.now()));el('vocab-review-summary').textContent=stats.due+' due · '+stats.scheduled+' scheduled · '+stats.reviews+' recorded review answers'+(stats.nextDue!==null?' · Next: '+dateLabel(stats.nextDue):'');el('vocab-counts').textContent=counts.total+' recorded · '+counts.known+' known · '+counts.unfamiliar+' unfamiliar · '+counts.unsure+' unsure';
  for(const [key,value] of Object.entries({...counts,due:stats.due,scheduled:stats.scheduled}))el('learning-'+key).textContent=String(value);el('learning-next').textContent=stats.nextDue===null?'No future review scheduled.':'Next scheduled review: '+dateLabel(stats.nextDue);
  const rows=vocabularyView(items,{filter:el('vocab-filter').value,query:el('vocab-query').value});page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(rows.length/20)-1)));list.replaceChildren();
  const scheduleIndex=new Map(scheduled.map(r=>[r.key,r]));for(const r of rows.slice(page*20,page*20+20)){const a=node('article');a.className='sense vocabulary-entry';const heading=node('strong',r.term),state=node('span','State: '+r.state);state.className='vocab-state';a.append(heading,state,node('small',r.source));const schedule=scheduleIndex.get(r.key)?.schedule;if(schedule)a.append(node('small','Next review: '+dateLabel(schedule.dueAt)+' · '+schedule.reviews+' review answers'));const buttons=node('div');buttons.className='vocab-actions';for(const d of [...STATES,'remove']){const b=action(d,async()=>{await learningWrite('daily-edit',{key:r.key,expected:r.state,decision:d});await refresh()});if(STATES.includes(d))b.setAttribute('aria-pressed',String(r.state===d));buttons.append(b)}a.append(buttons);list.append(a)}
  if(!rows.length)list.append(node('p','No matching daily vocabulary feedback.'));
  el('vocab-page').textContent=rows.length?(page+1)+' / '+Math.ceil(rows.length/20):'0 / 0';el('vocab-prev').disabled=page===0;el('vocab-next').disabled=(page+1)*20>=rows.length;
  renderReview();
 }
 async function refresh(){const g=++generation,raw=await storage.get(null);if(g!==generation)return;items=collectVocabulary(raw);scheduled=collectReview(items,raw,Date.now());clearPending();render()}
 function renderReview(){
  const queue=currentQueue(),area=el('vocab-review-card'),focused=area.contains(doc.activeElement)?doc.activeElement?.textContent:null;area.replaceChildren();const restoreFocus=()=>{if(focused){const buttons=[...area.querySelectorAll('button')];(buttons.find(b=>b.textContent===focused)||buttons[0])?.focus({preventScroll:true})}};
  const reconciled=reconcileSession(session,queue);session=reconciled.session;const row=reconciled.row;
  if(reviewKey!==row?.key){revealed=false;reviewKey=row?.key??null}
  const progress=sessionProgress(session),active=!!row;
  el('vocab-review-start').disabled=active||!queue.length;
  el('vocab-review-stop').hidden=!active;
  el('vocab-session-progress').hidden=!progress;
  el('vocab-session-progress').max=progress?.total||1;el('vocab-session-progress').value=progress?.completed||0;
  el('vocab-session-status').textContent=progress?(progress.finished?'Session complete · ':'Session · ')+progress.completed+' of '+progress.total+' processed · '+progress.answered+' answered · '+progress.skipped+' skipped'+(progress.changed?' · '+progress.changed+' changed elsewhere':''):'Up to '+SESSION_LIMIT+' due entries per session.';
  if(!row){area.append(node('p',progress?.finished?'Start another session when you are ready.':queue.length+' entries due for review.'));return}
  const term=node('strong',row.term);term.className='review-term';area.append(term,node('small','Entry-level self-review · '+row.state));
  if(!revealed){area.append(action('Reveal available meaning',async()=>{revealed=true;renderReview();area.querySelector('[data-review-answer]')?.focus()}));restoreFocus();return}
  const entry=glossary?.entries?.find(e=>e.term===row.term&&row.source==='editorial-'+(e.sourceVersion||glossary.version));
  const candidate=row.source==='ecdict-'+PACK_DIGEST&&bilingual?.schema===1&&bilingual.digest===PACK_DIGEST&&bilingual.entries?.length===10000?bilingual.entries.find(e=>e.term===row.term):null;
  const meaning=entry?.gloss||candidate?.gloss;const gloss=node('p',meaning||'No matching installed meaning. Check the word in the local dictionary or original reading page.');gloss.className='review-meaning';area.append(gloss);
  const buttons=node('div');buttons.className='review-answers';
  for(const d of STATES){const b=action(d,async()=>{const previous=session;if(previous?.keys[previous.index]!==row.key)throw Error('Review session changed.');await learningWrite('daily-review',{key:row.key,expected:row.state,decision:d,review:row.schedule});session=advanceSession(previous,row.key,'answered');revealed=false;reviewKey=null;await refresh();el('vocab-review-card').querySelector('button')?.focus()});b.dataset.reviewAnswer=d;buttons.append(b)}
  area.append(buttons,action('Skip',async()=>{session=advanceSession(session,row.key,'skipped');revealed=false;reviewKey=null;renderReview();area.querySelector('button')?.focus()}));restoreFocus();
 }
 el('vocab-query').oninput=()=>{page=0;render()};el('vocab-filter').onchange=()=>{page=0;render()};el('vocab-prev').onclick=()=>{page--;render()};el('vocab-next').onclick=()=>{page++;render()};
 el('vocab-review-start').onclick=()=>run(async()=>{await refresh();glossary=await loadGlossary();bilingual=(await storage.get(PACK_KEY))[PACK_KEY];session=startSession(currentQueue());reviewKey=null;revealed=false;renderReview();el('vocab-review-card').querySelector('button')?.focus()});
 el('vocab-review-stop').onclick=()=>run(async()=>{session=null;reviewKey=null;revealed=false;renderReview();el('vocab-review-start').focus()});
 el('vocab-export').onclick=()=>run(async()=>{const raw=exportVocabulary(await read(),true),url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=node('a');a.href=url;a.download='pareno-daily-vocabulary-v1.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Vocabulary export requested.'});
 el('vocab-backup').onchange=clearPending;
 el('vocab-preview').onclick=()=>run(async()=>{clearPending();const f=el('vocab-backup').files?.[0];if(!f||f.size>4_000_000)throw Error('Select a daily vocabulary backup under 4 MB.');const incoming=parseVocabularyBackup(await f.text()),current=await read(),p=previewVocabularyMerge(current,incoming);pending={incoming,base:snapshot(current)};el('vocab-merge').disabled=false;status.textContent=p.additions.length+' new · '+p.unchanged+' unchanged · '+p.conflicts+' conflicts (existing decisions kept).'});
 el('vocab-merge').onclick=()=>run(async()=>{const current=await read();if(!pending||snapshot(current)!==pending.base)throw Error('Feedback changed. Preview again.');await learningWrite('daily-merge',{base:pending.base,raw:JSON.stringify({schema:1,scope:'daily-entry-feedback',items:pending.incoming})});clearPending();el('vocab-backup').value='';await refresh();status.textContent='Reviewed feedback merged locally.'});
 onChanged?.addListener((changes,area)=>{if(area==='local'&&(PACK_KEY in changes||Object.keys(changes).some(k=>k.startsWith(PREFIX)||k.startsWith(REVIEW_PREFIX)))){if(PACK_KEY in changes)bilingual=changes[PACK_KEY].newValue||null;run(refresh)}});
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)run(refresh)});
 el('vocab-refresh-due').onclick=()=>run(refresh);
 const tick=setInterval(()=>{if(!doc.hidden&&!el('panel-learning')?.hidden&&lastDueSignature!==JSON.stringify(currentQueue().map(r=>r.key)))run(async()=>{render()})},30000);doc.defaultView?.addEventListener('pagehide',()=>clearInterval(tick),{once:true});
 refresh().catch(e=>{status.textContent=e.message});
}
