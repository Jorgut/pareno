import {REVIEW_PREFIX,collectReview,dueQueue,reviewSummary,recordReview,reviewStorageKey} from './daily-vocabulary-review.mjs';
import {PACK_KEY,PACK_DIGEST} from './daily-bilingual-pack.mjs';
import {PREFIX,STATES,collectVocabulary,vocabularyView,reviewQueue,summary,changeVocabulary,exportVocabulary,parseVocabularyBackup,previewVocabularyMerge} from './daily-vocabulary.mjs';
export function bindDailyVocabulary(root,{storage,serial,onChanged,loadGlossary}){
 const el=id=>root.querySelector('#'+id),status=el('vocab-status'),list=el('vocab-list'),doc=root.ownerDocument||root;
 let items=[],scheduled=[],page=0,pending=null,generation=0,reviewKey=null,revealed=false,glossary=null,bilingual=null;
 const node=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e};
 const read=async()=>collectVocabulary(await storage.get(null));
 const dateLabel=t=>new Date(t).toLocaleString();
 const currentQueue=()=>dueQueue(collectReview(items,Object.fromEntries(scheduled.filter(r=>r.schedule).map(r=>[reviewStorageKey(r.key),r.schedule])),Date.now()));
 const snapshot=xs=>exportVocabulary(xs,true);
 const clearPending=()=>{pending=null;el('vocab-merge').disabled=true};
 const run=fn=>serial(async()=>{try{await fn()}catch(e){status.textContent=e.message||'Local vocabulary action failed.'}});
 const action=(text,fn)=>{const b=node('button',text);b.type='button';b.onclick=()=>run(fn);return b};
 function render(){
  const counts=summary(items),stats=reviewSummary(collectReview(items,Object.fromEntries(scheduled.filter(r=>r.schedule).map(r=>[reviewStorageKey(r.key),r.schedule])),Date.now()));el('vocab-review-summary').textContent=stats.due+' due · '+stats.scheduled+' scheduled · '+stats.reviews+' recorded review answers'+(stats.nextDue!==null?' · Next: '+dateLabel(stats.nextDue):'');el('vocab-counts').textContent=counts.total+' recorded · '+counts.known+' known · '+counts.unfamiliar+' unfamiliar · '+counts.unsure+' unsure';
  const rows=vocabularyView(items,{filter:el('vocab-filter').value,query:el('vocab-query').value});page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(rows.length/20)-1)));list.replaceChildren();
  for(const r of rows.slice(page*20,page*20+20)){const a=node('article');a.className='sense';a.append(node('strong',r.term),node('small',r.source),node('p','State: '+r.state));const schedule=scheduled.find(x=>x.key===r.key)?.schedule;if(schedule)a.append(node('small','Next review: '+dateLabel(schedule.dueAt)+' · '+schedule.reviews+' review answers'));for(const d of [...STATES,'remove'])a.append(action(d,async()=>{await changeVocabulary(storage,r.key,d,true);await refresh()}));list.append(a)}
  if(!rows.length)list.append(node('p','No matching daily vocabulary feedback.'));
  el('vocab-page').textContent=rows.length?(page+1)+' / '+Math.ceil(rows.length/20):'0 / 0';el('vocab-prev').disabled=page===0;el('vocab-next').disabled=(page+1)*20>=rows.length;
  renderReview();
 }
 async function refresh(){const g=++generation,raw=await storage.get(null);if(g!==generation)return;items=collectVocabulary(raw);scheduled=collectReview(items,raw,Date.now());clearPending();render()}
 function renderReview(){
  const queue=currentQueue(),area=el('vocab-review-card');area.replaceChildren();
  if(!reviewKey){el('vocab-review-start').disabled=!queue.length;area.append(node('p',queue.length+' entries due for review.'));return}
  let row=queue.find(r=>r.key===reviewKey);if(!row){row=queue[0];reviewKey=row?.key||null;revealed=false}
  if(!row){area.append(node('p','No entries due now.'));el('vocab-review-start').disabled=true;return}
  el('vocab-review-start').disabled=false;area.append(node('strong',row.term),node('small','Entry-level self-review · '+row.state));
  if(!revealed){area.append(action('Reveal available meaning',async()=>{revealed=true;renderReview()}));return}
  const entry=glossary?.entries?.find(e=>e.term===row.term&&row.source==='editorial-'+(e.sourceVersion||glossary.version));
  // Imported dictionary glosses are not persisted in feedback; resolve only installed exact version.
  const candidate=row.source==='ecdict-'+PACK_DIGEST&&bilingual?.schema===1&&bilingual.digest===PACK_DIGEST&&bilingual.entries?.length===10000?bilingual.entries.find(e=>e.term===row.term):null;
  const meaning=entry?.gloss||candidate?.gloss;
  area.append(node('p',meaning||'No matching installed meaning. Use the local dictionary or original reading page to check this word.'));
  for(const d of STATES)area.append(action(d,async()=>{const before=currentQueue(),i=before.findIndex(r=>r.key===row.key);await recordReview(storage,row.key,row.state,d,Date.now(),true);reviewKey=before.length>1?before[(i+1)%before.length]?.key||null:null;revealed=false;await refresh()}));
  area.append(action('Skip',async()=>{const i=queue.findIndex(r=>r.key===row.key);reviewKey=queue[(i+1)%queue.length]?.key||null;revealed=false;renderReview()}));
 }
 el('vocab-query').oninput=()=>{page=0;render()};el('vocab-filter').onchange=()=>{page=0;render()};el('vocab-prev').onclick=()=>{page--;render()};el('vocab-next').onclick=()=>{page++;render()};
 el('vocab-review-start').onclick=()=>run(async()=>{await refresh();glossary=await loadGlossary();bilingual=(await storage.get(PACK_KEY))[PACK_KEY];reviewKey=currentQueue()[0]?.key||null;revealed=false;renderReview()});
 el('vocab-export').onclick=()=>run(async()=>{const raw=exportVocabulary(await read(),true),url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=node('a');a.href=url;a.download='pareno-daily-vocabulary-v1.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Vocabulary export requested.'});
 el('vocab-backup').onchange=clearPending;
 el('vocab-preview').onclick=()=>run(async()=>{clearPending();const f=el('vocab-backup').files?.[0];if(!f||f.size>4_000_000)throw Error('Select a daily vocabulary backup under 4 MB.');const incoming=parseVocabularyBackup(await f.text()),current=await read(),p=previewVocabularyMerge(current,incoming);pending={incoming,base:snapshot(current)};el('vocab-merge').disabled=false;status.textContent=p.additions.length+' new · '+p.unchanged+' unchanged · '+p.conflicts+' conflicts (existing decisions kept).'});
 el('vocab-merge').onclick=()=>run(async()=>{const current=await read();if(!pending||snapshot(current)!==pending.base)throw Error('Feedback changed. Preview again.');const p=previewVocabularyMerge(current,pending.incoming);if(current.length+p.additions.length>10000)throw Error('Vocabulary backup limit exceeded.');if(p.additions.length)await storage.set(Object.fromEntries(p.additions.flatMap(r=>[[r.key,r.state],[reviewStorageKey(r.key),null]])));clearPending();el('vocab-backup').value='';await refresh();status.textContent='Reviewed feedback merged locally.'});
 onChanged?.addListener((changes,area)=>{if(area==='local'&&(PACK_KEY in changes||Object.keys(changes).some(k=>k.startsWith(PREFIX)||k.startsWith(REVIEW_PREFIX)))){if(PACK_KEY in changes)bilingual=changes[PACK_KEY].newValue||null;refresh().catch(e=>{status.textContent=e.message})}});
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)refresh().catch(e=>{status.textContent=e.message})});
 el('vocab-refresh-due').onclick=()=>run(refresh);
 refresh().catch(e=>{status.textContent=e.message});
}
