import {importPublication} from './import.js';
import {restorePositions,restoreReadingAnchors,restoreBookmarks,paragraphMode,paragraphSegments,makeReadingLocator,makeTextLocator,repairTextLocator,resolveReadingLocator,chapterLabel,matchesBook} from './reading-state.js';
import {readSourceSelection,focusSourceSelection} from './reading-selection.js';
import {parseReaderLexicon,mergeReaderLexiconPacks,verifyReaderLexiconManifest,lookupReaderLexicon} from './reader-lexicon.js';
import {assessSenseEvidence} from './reader-sense-evidence.js';
import {listBooks,saveBook,removeBook,loadState,saveState,loadPrefs,savePrefs,loadVocabulary,saveVocabulary} from './storage.js';

const $=s=>document.querySelector(s), dev=$('#device'), reader=$('#reader'), lib=$('#library'), inspector=$('#inspector'), status=$('#status');
const ranks=['A1','A2','B1','B2','C1','C2'], modes=['Off','Light','Adaptive','Intensive'];
const entries={evaluate:{zh:'评估',level:3,def:'To study something and decide how good or useful it is.',ex:'Architects evaluate different design options.'},surroundings:{zh:'周围环境',level:3,def:'The places and things around a person.',ex:'People respond to their surroundings.'},autonomy:{zh:'自主权',level:4,def:'The ability to make your own choices.',ex:'Design should protect user autonomy.'},occupants:{zh:'使用者',level:3,def:'People who use or occupy a building.',ex:'Occupants need comfortable rooms.'},empirical:{zh:'实证的',level:4,def:'Based on observation or experience.',ex:'Empirical research uses observations.'},design:{zh:'设计',level:1,def:'To plan the form or function of something.',ex:'We design spaces for people.'},resources:{zh:'资源',level:2,def:'Things available for use.',ex:'The team shares its resources.'}};
const books=[{id:1,title:'Human-centred architecture',type:'Original sample · Research',chapters:['Architects evaluate design options to understand how people interact with their surroundings. The goal is to improve the experience of occupants while protecting their autonomy.\n\nEmpirical research helps designers study real behavior. A good building should support people in different situations without forcing them to use a space in one particular way.','Design decisions should respond to evidence. Architects evaluate resources, comfort and accessibility before selecting a proposal.\n\nA useful evaluation considers the experience of occupants over time.']},{id:2,title:'Design and everyday life',type:'Original sample · Essay',chapters:['Good design helps people use their surroundings with less effort. Designers evaluate everyday problems before making changes.\n\nPeople need autonomy in the places where they live and work.']},{id:3,title:'A note on research methods',type:'Original sample · Article',chapters:['Empirical research requires careful observation. Researchers evaluate resources and explain the limits of their evidence.']}];
let localLexicon=null;
let book=books[0],positions={},anchors=Object.create(null),bookmarks=[],scrollSaveTimer=null,suppressScrollUntil=0,selectedAnchor=null,known=new Set(),feedback={},mode='Adaptive',level='B1',font=21,theme='dark',query='',view='reader',active='evaluate',trigger=null,annotationPosition='Above',glossLanguage='Chinese',markStyle='Underline',showPOS='Off',preset='Custom',settingsOpen=false;
const el=(tag,cls,t)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;return n};
function btn(t,fn,pressed){const b=el('button','',t);b.onclick=fn;if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));return b}
function select(values,val,fn,label){const s=el('select');s.setAttribute('aria-label',label);for(const v of values){const o=el('option','',v);o.value=v;s.append(o)}s.value=val;s.onchange=()=>fn(s.value);return s}
let dictStatus='Loading offline dictionary…', dictReady=false, activeFull=null, lookupEpoch=0, annotationEpoch=0, importedMarks=[], coverURLs=new Map(), worker=null, rpcId=0, pending=new Map(), storageReady=false, saveQueue=Promise.resolve(), vocab=new Map(), persistVocab=false, vocabQueue=Promise.resolve(), prefsQueue=Promise.resolve();
function saveReadingPrefs(){if(!storageReady)return;const data={mode,level,font,theme,annotationPosition,glossLanguage,markStyle,showPOS,preset};prefsQueue=prefsQueue.catch(()=>{}).then(()=>savePrefs(data)).catch(e=>{status.textContent='Preferences not saved: '+e.message})}
function restorePrefs(p){if(!p)return;const val=(v,options,fallback)=>options.includes(v)?v:fallback;mode=val(p.mode,modes,mode);level=val(p.level,ranks,level);font=Number.isFinite(p.font)?Math.max(16,Math.min(28,p.font)):font;theme=val(p.theme,['dark','light'],theme);annotationPosition=val(p.annotationPosition,['Above','Below','Hybrid'],annotationPosition);glossLanguage=val(p.glossLanguage,['Chinese','English','Bilingual'],glossLanguage);markStyle=val(p.markStyle,['Underline','Color','Highlight'],markStyle);showPOS=val(p.showPOS,['On','Off'],showPOS);preset=val(p.preset,['Custom','Immersive','Learning','Professional'],preset)}
const vocabKey=(term,key)=>JSON.stringify([term.toLowerCase(),key]);
function writeVocabulary(){if(!storageReady)return Promise.reject(Error('Local storage unavailable'));const snapshot={enabled:persistVocab,words:persistVocab?[...vocab.values()]:[]};vocabQueue=vocabQueue.catch(()=>{}).then(()=>saveVocabulary(snapshot));return vocabQueue}
async function storeSense(hit,state){if(!dictReady)return;await rpc('feedback',{term:hit.lemma,key:hit.key,state});vocab.set(vocabKey(hit.lemma,hit.key),{term:hit.lemma,key:hit.key,state,definition:hit.definition,pos:hit.pos,source:hit.source.name,at:new Date().toISOString()});let saved=false;if(persistVocab)try{await writeVocabulary();saved=true}catch(e){status.textContent='Vocabulary not saved: '+e.message}if($('#sheet').open)$('#sheet').close();if(view==='vocabulary')drawReader();drawDict(inspector);updateAnnotations();status.textContent=saved?'Sense saved locally':persistVocab?'Sense retained for this session; disk save failed':'Sense feedback recorded for this session'}
async function setVocabularyConsent(enabled){const old=persistVocab;persistVocab=enabled;try{await writeVocabulary();render();status.textContent=enabled?'Local vocabulary persistence enabled':'Stored vocabulary deleted; session feedback retained'}catch(e){persistVocab=old;render();status.textContent='Could not change storage preference: '+e.message}}
function vocabularySettings(){const box=el('div','field'),label=el('label','row'),input=el('input');input.type='checkbox';input.checked=persistVocab;input.disabled=!storageReady;input.setAttribute('aria-label','Save vocabulary on this device');input.onchange=()=>setVocabularyConsent(input.checked);label.append(input,document.createTextNode(' Save vocabulary on this device'));box.append(label,el('p','note','Optional local storage only. Off removes saved vocabulary; no account or cloud sync.'));return box}
async function clearVocabulary(){if(!confirm('Clear all Reader vocabulary feedback?'))return;try{if(dictReady)await rpc('reset-feedback');vocab.clear();known.clear();feedback={};await writeVocabulary();render();status.textContent='Vocabulary cleared'}catch(e){status.textContent='Could not clear vocabulary: '+e.message}}
function exportVocabulary(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:1,words:[...vocab.values()]},null,2)],{type:'application/json'}));a.download='pareno-reader-vocabulary.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

try{worker=new Worker('./dictionary-worker.js',{type:'module'});worker.onmessage=e=>{const {id,result,error}=e.data;const p=pending.get(id);if(!p)return;pending.delete(id);error?p.reject(Error(error)):p.resolve(result)};worker.onerror=()=>{dictStatus='Offline dictionary worker unavailable';dictReady=false;for(const p of pending.values())p.reject(Error(dictStatus));pending.clear();render()}}catch{}
function rpc(op,payload={}){if(!worker)return Promise.reject(Error('Offline dictionary not available'));return new Promise((resolve,reject)=>{const id=++rpcId;pending.set(id,{resolve,reject});worker.postMessage({id,op,...payload})})}
function saveProgress(){
 if(!storageReady)return;
 // Keep the previous V0.11 positions/lastId for backwards compatibility.
 const snapshot={schemaVersion:2,positions:{...positions},lastId:book.id,anchors:{...anchors},bookmarks:bookmarks.map(v=>({...v}))};
 saveQueue=saveQueue.catch(()=>{}).then(()=>saveState(snapshot)).catch(e=>{status.textContent='Local reading position not saved: '+e.message});
}
function currentReadingLocator(){
 if(!book.original||view!=='reader'||reader.dataset.bookId!==String(book.id))return null;
 const chapterIndex=positions[book.id]||0;
 if(reader.dataset.chapterIndex!==String(chapterIndex))return null;
 const visible=[...reader.querySelectorAll('.reading-paragraph')];
 if(!visible.length)return null;
 const threshold=Math.min(250,window.innerHeight*0.4);
 const closest=visible.find(p=>p.getBoundingClientRect().bottom>threshold)??visible.at(-1);
 return makeReadingLocator(book.id,chapterIndex,Number(closest.dataset.paragraphIndex),book.chapters[chapterIndex],paragraphMode(book));
}
function scheduleRestore(locator){
 if(!book.original||!locator||locator.bookId!==book.id||locator.chapterIndex!==(positions[book.id]||0))return;
 const bookId=book.id, chapterIndex=positions[book.id];
 requestAnimationFrame(()=>{
  if(book.id!==bookId||positions[bookId]!==chapterIndex||view!=='reader')return;
  const index=resolveReadingLocator(book.chapters[chapterIndex],locator,paragraphMode(book));
  const target=reader.querySelector('.reading-paragraph[data-paragraph-index="'+index+'"]');
  if(!target)return;
  suppressScrollUntil=Date.now()+650;
  target.scrollIntoView({block:'start',behavior:'auto'});
  if(Number.isSafeInteger(locator.charOffset)&&locator.selectionQuote){
    requestAnimationFrame(()=>focusSourceSelection(target,locator.charOffset,locator.selectionQuote));
  }
 });
}
function rememberParagraph(index){
 if(!book.original)return;
 const ix=positions[book.id]||0;
 anchors[book.id]=makeReadingLocator(book.id,ix,index,book.chapters[ix],paragraphMode(book));
 saveProgress();
}
function navigateChapter(index){
 const ix=Math.max(0,Math.min(book.chapters.length-1,index));
 selectedAnchor=null;
 positions[book.id]=ix;
 if(book.original)anchors[book.id]=makeReadingLocator(book.id,ix,0,book.chapters[ix],paragraphMode(book));
 render();
 scheduleRestore(anchors[book.id]);
 saveProgress();
}
function selectBook(b){
 lookupEpoch++;book=b;activeFull=null;selectedAnchor=null;
 if(book.original&&anchors[book.id])positions[book.id]=anchors[book.id].chapterIndex;
 openView('reader');
 scheduleRestore(anchors[book.id]);
 saveProgress();
}
function addBookmark(precise=false){
 if(!book.original)return;
 const ix=positions[book.id]||0;
 if(precise&&(!selectedAnchor||selectedAnchor.bookId!==book.id||selectedAnchor.chapterIndex!==ix)){
  status.textContent='Select text within one paragraph first (up to 80 characters).';
  return;
 }
 const locator=precise?selectedAnchor:(anchors[book.id]||currentReadingLocator()||makeReadingLocator(book.id,ix,0,book.chapters[ix],paragraphMode(book)));
 const key=item=>String(item.bookId)+':'+item.chapterIndex+':'+item.paragraphIndex+':'+(item.charOffset??'paragraph');
 if(bookmarks.some(item=>key(item)===key(locator))){
  status.textContent='This location is already bookmarked';return;
 }
 bookmarks.unshift({...locator,id:crypto.randomUUID(),createdAt:new Date().toISOString()});
 bookmarks=bookmarks.slice(0,100);
 anchors[book.id]=locator;
 saveProgress();
 render();
 scheduleRestore(locator);
 status.textContent=precise?'Selected text bookmarked on this device':'Paragraph bookmarked on this device';
}
function jumpToBookmark(item){
 const target=books.find(b=>b.id===item.bookId);
 if(!target)return;
 book=target;view='reader';dev.dataset.view='reader';activeFull=null;selectedAnchor=null;
 positions[book.id]=item.chapterIndex;
 anchors[book.id]=repairTextLocator(book.id,item.chapterIndex,book.chapters[item.chapterIndex],paragraphMode(book),item);
 render();scheduleRestore(anchors[book.id]);saveProgress();
}
function deleteBookmark(id){
 bookmarks=bookmarks.filter(item=>item.id!==id);
 render();saveProgress();
 status.textContent='Bookmark removed from view; saving locally';
}
function drawBookmarks(){
 const list=el('div','bookmark-list');
 if(!bookmarks.length)return list;
 list.append(el('div','rule'),el('div','label','BOOKMARKS · LOCAL'));
 for(const item of bookmarks){
  const target=books.find(b=>b.id===item.bookId);if(!target)continue;
  const row=el('div','bookmark-item');
  const open=btn(target.title+' · '+chapterLabel(item.chapterIndex,target.chapters.length)+' · §'+(item.paragraphIndex+1),()=>jumpToBookmark(item));
  open.className='bookmark-open';
  const snippet=el('small','',item.selectionQuote?'Selected: “'+item.selectionQuote+'”':'Paragraph: '+item.quote);
  row.append(open,snippet,btn('Delete bookmark',()=>deleteBookmark(item.id)));
  list.append(row);
 }
 return list;
}
async function updateAnnotations(){const epoch=++annotationEpoch;if(!book.original||view!=='reader')return;const id=book.id,ix=positions[id]||0,text=book.chapters[ix];try{const result=dictReady?await rpc('annotate',{text,level,mode}):[];if(epoch!==annotationEpoch||book.id!==id||view!=='reader')return;importedMarks=result;const location=currentReadingLocator();reader.querySelector('.chapter')?.replaceWith(importedBlock(text,result));const anchored=anchors[id];scheduleRestore(anchored||location)}catch(e){status.textContent='Hints unavailable: '+e.message}}
async function lookupFull(term,triggerEl,{fromSelection=false}={}){const text=String(term).trim();
const matches=lookupReaderLexicon(localLexicon,text);
if(matches.length){
 const ix=positions[book.id]||0;
 const validSelection=fromSelection && selectedAnchor?.bookId===book.id &&
  selectedAnchor.chapterIndex===ix && selectedAnchor.selectionQuote?.trim()===text;
 const context=validSelection?paragraphSegments(book.chapters[ix],paragraphMode(book))[selectedAnchor.paragraphIndex]?.text:null;
 const evidence=assessSenseEvidence(matches,context,text);
 activeFull={kind:'local-lexicon',term:text,hits:matches,source:localLexicon.source,evidence,chosenSenseId:null};
 trigger=triggerEl;
 drawDict(inspector);
 if(getComputedStyle(inspector).display==='none'){drawDict($('#sheetContent'));if(!$('#sheet').open)$('#sheet').showModal()}
 status.textContent='Local lexicon match · '+matches.length+' unranked sense(s) · '+(activeFull.evidence.status==='evidence-present'?'source cues shown for review':'no contextual determination');
 return;
}
if(!/^[A-Za-z][A-Za-z'’ -]{0,79}$/.test(text)){
 status.textContent=localLexicon?'No exact local entry for this form. No automatic translations.':'Import an authorized local lexicon for non-English lookup.';
 return;
}if(!dictReady){status.textContent=dictStatus;return}const epoch=++lookupEpoch;try{const result=await rpc('lookup',{term:text,context:book.chapters[positions[book.id]||0]||''});if(epoch!==lookupEpoch)return;activeFull={term:text,...result};trigger=triggerEl;drawDict(inspector);if(getComputedStyle(inspector).display==='none'){drawDict($('#sheetContent'));if(!$('#sheet').open)$('#sheet').showModal()}}catch(e){status.textContent=e.message}}
function importedBlock(text,marks){
 // Render bounded paragraphs while keeping original textContent, including paragraph separators.
 // Ranges from the offline dictionary remain offsets into the unmodified source chapter.
 const root=el('div','chapter');root.dataset.mark=markStyle;
 root.style.fontSize=font+'px';root.style.lineHeight=annotationPosition==='Hybrid'?'2.6':'2.2';
 root.style.setProperty('--highlight',theme==='light'?'#f4e5b1':'#514121');
 for(const part of paragraphSegments(text,paragraphMode(book))){
  const node=el('div','reading-paragraph');
  node.setAttribute('role','paragraph');node.dataset.paragraphIndex=String(part.index);
  node.dataset.paragraphStart=String(part.start);
  node.addEventListener('click',e=>{if(e.target.closest('button'))return;rememberParagraph(part.index)});
  let at=part.start;
  for(const m of marks){
   if(m.start<part.start||m.end>part.end||m.start<at||text.slice(m.start,m.end)!==m.term)continue;
   node.append(document.createTextNode(text.slice(at,m.start)));
   const r=el('ruby'),b=btn(m.term,()=>speak(m.term));b.className='word';r.append(b);
   const rt=el('rt',annotationPosition==='Below'?'below':'above');
   const gloss=btn((showPOS==='On'?m.hit.pos+' ':'')+(m.gloss==='See definition'?'See definition':glossLanguage==='English'?m.gloss:'EN: '+m.gloss),()=>lookupFull(m.lemma,gloss));
   gloss.className='gloss';rt.append(gloss);r.append(rt);node.append(r);at=m.end;
  }
  node.append(document.createTextNode(text.slice(at,part.end)));
  root.append(node);
  if(part.separator){const separator=el('span','reading-separator',part.separator);separator.setAttribute('aria-hidden','true');root.append(separator)}
 }
 return root;
}
function fullDictionary(target){target.replaceChildren(el('div','label','OFFLINE DICTIONARY'),el('p','note',dictStatus));const input=el('input');input.placeholder='Exact word or phrase';input.setAttribute('aria-label','Offline dictionary lookup');input.style.maxWidth='100%';const row=el('div','row');row.append(input,btn('Look up',()=>lookupFull(input.value,null)));target.append(row,btn('Import CEFR-J CSV',()=>$('#lexical-file').click()),btn('Import lexicon JSON pack(s)',()=>$('#dict-pack-file').click()),el('p','note','English OEWN remains separate. Local forms and context cues must be source-declared. Context signals are uncalibrated, always require review, and abstain without evidence. Converter shards require manifest.json plus every shard. No automatic sense ranking, upstream source authentication or cloud upload.'));
if(localLexicon){target.append(el('p','note','Local session pack: '+localLexicon.source.id+' · '+localLexicon.source.version+' · '+localLexicon.source.sourceLanguage+' → '+localLexicon.source.supportLanguage+' · '+localLexicon.source.license+' · '+localLexicon.source.attribution+' · '+localLexicon.entries+' sense records'+(localLexicon.source.sourceDigest?' · SHA-256 '+localLexicon.source.sourceDigest.slice(0,16)+'… · '+localLexicon.source.shards+' source shard(s)':'')),btn('Unload local lexicon',()=>{localLexicon=null;activeFull=null;drawDict(inspector);if($('#sheet').open)drawDict($('#sheetContent'));status.textContent='Local lexicon unloaded'}))}
if(!activeFull){target.append(el('p','note','Select text and use Look up selection, or enter a word.'));return}
if(activeFull.kind==='local-lexicon'){
 target.append(el('div','dictword',activeFull.term),el('p','note','Exact or source-asserted form; all meanings remain in source order. Choose the intended sense manually.'));
 const evidence=activeFull.evidence;
 target.append(el('p','note',evidence?.status==='evidence-present'
  ?'Possible context evidence only, not a verified meaning. Source cues require your review.'
  :'Context: abstained ('+(evidence?.reason||'no evidence')+'). No meaning inferred.'));
 for(const hit of activeFull.hits){
  const card=el('div','dict-result');
  card.append(el('p','label',hit.pos||'Sense'),el('p','definition',hit.definition));
  if(hit.reading)card.append(el('p','note','Reading: '+hit.reading));
  if(hit.matchKind==='source-asserted-form')card.append(el('p','note','Source-declared form of '+hit.form));
  const signals=evidence?.candidates?.find(e=>e.senseId===hit.senseId)?.matchedCues||[];
  if(signals.length)card.append(el('p','note','Matched source cues: '+signals.join(', ')+' (not a probability)'));
  if(evidence?.suggestedSenseId===hit.senseId)card.append(el('p','note','Source cues support reviewing this sense. Not automatically selected.'));
  if(activeFull.chosenSenseId===hit.senseId)card.append(el('p','note','Your choice for this lookup (session only).'));
  card.append(el('p','note',activeFull.source.id+' · '+activeFull.source.version+' · sense '+hit.senseId+' · '+activeFull.source.license));
  card.append(btn('Choose sense (session)',()=>{
   activeFull.chosenSenseId=hit.senseId;drawDict(inspector);
   if($('#sheet').open)drawDict($('#sheetContent'));
   status.textContent='Sense explicitly selected for this lookup; not saved';
  }));
  target.append(card);
 }
 return;
}
target.append(el('div','dictword',activeFull.term),el('p','note',activeFull.status==='ambiguous'?'Multiple possible meanings. Choose the contextually correct sense; no automatic first-sense selection.':activeFull.status==='unknown'?'No exact lemma found. Try the base form.':'Local candidate; verify context.'));
for(const hit of activeFull.hits.slice(0,20)){const card=el('div','dict-result');card.append(el('p','label',hit.pos),el('p','definition',hit.definition));if(hit.example)card.append(el('p','note',hit.example));card.append(el('p','note',hit.source.name+' '+hit.source.version+' · '+hit.key),btn('Play word',()=>speak(activeFull.term)),btn('Play definition',()=>speak(hit.definition)));if(hit.example)card.append(btn('Play example',()=>speak(hit.example)));const prior=vocab.get(vocabKey(hit.lemma,hit.key));if(prior)card.append(el('p','note','Your feedback: '+prior.state));for(const state of ['known','unfamiliar'])card.append(btn(state==='known'?'Mark known':'Keep learning',()=>storeSense(hit,state).catch(e=>{status.textContent=e.message})));target.append(card)}
if(activeFull.hits.length>20)target.append(el('p','note','Showing first 20 candidate senses; no automatic selection.'))}
const brief={evaluate:{en:'assess',pos:'v.'},surroundings:{en:'nearby places',pos:'n.'},autonomy:{en:'independence',pos:'n.'},occupants:{en:'building users',pos:'n.'},empirical:{en:'evidence-based',pos:'adj.'},design:{en:'plan',pos:'v.'},resources:{en:'available means',pos:'n.'}};
const presets={Immersive:['Above','Chinese','Light','Underline','Off'],Learning:['Below','Bilingual','Intensive','Highlight','On'],Professional:['Hybrid','Bilingual','Adaptive','Underline','On']};
function setPreset(v){preset=v;if(presets[v])[annotationPosition,glossLanguage,mode,markStyle,showPOS]=presets[v];render();saveReadingPrefs()}
function changeSetting(fn){fn();preset='Custom';render();saveReadingPrefs()}
function annotationSettings(){const d=el('details','annotation-controls');d.open=settingsOpen;d.ontoggle=()=>{settingsOpen=d.open};d.append(el('summary','','Annotation settings'));const g=el('div','annotation-grid');const items=[
['Reading preset',['Custom','Immersive','Learning','Professional'],preset,setPreset],
['Annotation position',['Above','Below','Hybrid'],annotationPosition,v=>changeSetting(()=>annotationPosition=v)],
['Gloss language',['Chinese','English','Bilingual'],glossLanguage,v=>changeSetting(()=>glossLanguage=v)],
['Visual marking',['Underline','Color','Highlight'],markStyle,v=>changeSetting(()=>markStyle=v)],
['Show part of speech',['Off','On'],showPOS,v=>changeSetting(()=>showPOS=v)],
['Appearance',['dark','light'],theme,v=>{theme=v;render();saveReadingPrefs()}]];
for(const [label,values,val,fn]of items){const l=el('label','',label);l.append(select(values,val,fn,label));g.append(l)}d.append(g,el('p','note','Hybrid: bilingual mode separates Chinese above and English below; single-language mode shows compact detail below the active word. Full definitions stay in the dictionary. Off hides all marks and hints. Display preferences are saved locally when storage is available.'));return d}
const localVoice=()=>('speechSynthesis'in window)?speechSynthesis.getVoices().find(v=>v.localService&&/^en(?:[-_]|$)/i.test(v.lang)):null;
function speak(t){const v=localVoice();if(!v){status.textContent='No local English voice available.';return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.onerror=()=>status.textContent='Speech playback did not complete.';speechSynthesis.speak(u)}
function openView(v){view=v;dev.dataset.view=v;render()}
function bookOpen(b){selectBook(b)}
function drawLibrary(){lib.replaceChildren(el('h2','','Library'));const b=btn('+ Import book',()=>$('#file').click());b.className='primary';lib.append(b);const s=el('input');s.type='search';s.placeholder='Search library';s.setAttribute('aria-label','Search library');s.value=query;s.oninput=()=>{query=s.value;drawBooks()};lib.append(s);const list=el('div');list.id='booklist';lib.append(list);drawBooks();lib.append(el('div','rule'),el('div','label','WORKSPACE'));for(const [v,t]of [['reader','Reading now'],['vocabulary','Vocabulary'],['profile','Language profile']])lib.append(btn(t,()=>openView(v),view===v));lib.append(drawBookmarks())}
function drawBooks(){const list=$('#booklist');list.replaceChildren();for(const b of books.filter(b=>matchesBook(b,query))){const k=btn('',()=>bookOpen(b));k.className='book';k.setAttribute('aria-current',String(book.id===b.id));const d=el('div');d.append(el('strong','',b.title),el('small','',b.type));const cover=el('span','cover',b.title[0].toUpperCase());if(b.cover){if(!coverURLs.has(b.id))coverURLs.set(b.id,URL.createObjectURL(b.cover));const img=el('img');img.src=coverURLs.get(b.id);img.alt='';cover.replaceChildren(img)}if(b.author)d.append(el('small','',b.author));d.append(el('small','',chapterLabel(positions[b.id],b.chapters.length)+(anchors[b.id]?' · Paragraph '+(anchors[b.id].paragraphIndex+1):'')));k.append(cover,d);list.append(k)}if(!list.children.length)list.append(el('p','note','No matching books.'))}
function showWord(w,b){activeFull=null;active=w;trigger=b;if(view==='reader'&&annotationPosition==='Hybrid'){const original=reader.querySelector('.chapter');if(original){original.replaceWith(textBlock(book.chapters[positions[book.id]||0]));trigger=reader.querySelector('[data-gloss="'+w+'"]')||null}}drawDict(inspector);if(getComputedStyle(inspector).display==='none'){drawDict($('#sheetContent'));$('#sheet').showModal();$('#close').focus()}}
function drawDict(target){if(book.original||activeFull)return fullDictionary(target);target.replaceChildren(el('div','label','SAMPLE DICTIONARY'),el('div','dictword',active));const d=entries[active];target.append(el('p','muted','Original illustrative sense · '+brief[active].pos+' · '+ranks[d.level]),el('p','definition',d.zh),el('p','definition',d.def),el('p','note',d.ex));const a=el('div','row');for(const [t,s]of [['Word',active],['Definition',d.def],['Example',d.ex]]){const b=btn('Play '+t,()=>speak(s));b.disabled=!localVoice();a.append(b)}target.append(a,el('p','note',localVoice()?'Local English voice detected.':'No local English voice detected; playback unavailable.'),el('div','rule'));const row=el('div','row');for(const state of ['known','unfamiliar']){const b=btn(state==='known'?'Mark known':'Keep learning',()=>{feedback[active]=state;if(state==='known')known.add(active);else known.delete(active);if($('#sheet').open)$('#sheet').close();render();status.textContent=active+': '+state+' (session only)'});row.append(b)}target.append(row,el('p','note',feedback[active]?'Current state: '+feedback[active]:'No feedback yet.'))}
function textBlock(s){const p=el('p','chapter');p.dataset.mark=markStyle;p.style.fontSize=font+'px';p.style.lineHeight=annotationPosition==='Hybrid'?'2.6':'2.2';p.style.setProperty('--highlight',theme==='light'?'#f4e5b1':'#514121');const budget={Off:0,Light:2,Adaptive:4,Intensive:12}[mode];let count=0;
for(const chunk of s.split(/(\b[A-Za-z]+\b)/)){const w=chunk.toLowerCase(),d=entries[w],b=brief[w];const annotate=d&&b&&!known.has(w)&&count<budget&&(mode==='Intensive'||feedback[w]==='unfamiliar'||d.level>ranks.indexOf(level));if(!annotate){p.append(document.createTextNode(chunk));continue}count++;
const r=el('ruby'),base=btn(chunk,()=>speak(w));base.className='word';base.dataset.word=w;base.setAttribute('aria-label','Pronounce '+chunk);r.append(base);
const gloss=(value,where)=>{const rt=el('rt',where),gl=btn(value,()=>showWord(w,gl));gl.className='gloss';gl.dataset.gloss=w;gl.setAttribute('aria-label','Explain '+chunk);rt.append(gl);r.append(rt)};
const hint=glossLanguage==='Chinese'?d.zh:glossLanguage==='English'?b.en:d.zh+' · '+b.en;
const prefix=showPOS==='On'?b.pos+' ':'';
if(annotationPosition==='Hybrid'){gloss(glossLanguage==='English'?b.en:d.zh,'above');if(w===active)gloss(prefix+(glossLanguage==='Chinese'?d.zh:b.en),'below');else if(glossLanguage==='Bilingual')gloss(prefix+b.en,'below')}
else gloss(prefix+hint,annotationPosition==='Below'?'below':'above');
p.append(r)}return p}
function drawReader(){reader.replaceChildren();reader.dataset.bookId=String(book.id);reader.dataset.chapterIndex=String(positions[book.id]||0);if(view==='vocabulary'){reader.append(el('div','meta','VOCABULARY'),el('h1','','Your words'),el('p','note','Real dictionary sense feedback. Original sample-demo feedback is separate.'),vocabularySettings());const ul=el('ul','wordlist');for(const v of vocab.values()){const li=el('li');li.dataset.senseKey=v.key;li.append(el('strong','',v.term+' · '+v.pos+' · '+v.state),el('p','definition',v.definition),el('p','note',v.source),btn('Details',()=>lookupFull(v.term,null)));ul.append(li)}if(!ul.children.length)ul.append(el('li','','No saved dictionary senses yet.'));reader.append(ul,btn('Export JSON',exportVocabulary),btn('Clear vocabulary',clearVocabulary));return}if(view==='profile'){reader.append(el('div','meta','LANGUAGE PROFILE'),el('h1','','Reading preferences'),el('p','note','Manual support setting, not a measured CEFR level. Listening, speaking and writing remain unassessed.'));const row=el('div','field');row.append(el('label','','Reading support'),select(ranks,level,v=>{level=v;render();saveReadingPrefs()},'Reading support level'));reader.append(row,el('p','definition','Known dictionary senses: '+[...vocab.values()].filter(v=>v.state==='known').length),vocabularySettings(),btn('Reset feedback',clearVocabulary));return}
const ix=positions[book.id]||0;reader.append(el('div','meta','READING / '+book.type.toUpperCase()),el('h1','',book.title),el('p','note','Chapter '+(ix+1)+' of '+book.chapters.length+' · Original text'));if(book.original){reader.append(el('p','note',book.author||'Author not supplied'));const tools=el('div','import-tools');const toc=el('select');toc.setAttribute('aria-label','Table of contents');book.chapterTitles.forEach((title,i)=>{const o=el('option','',title);o.value=String(i);toc.append(o)});toc.value=String(ix);toc.onchange=()=>navigateChapter(Number(toc.value));toc.style.maxWidth='100%';tools.append(toc,btn('Bookmark paragraph',()=>addBookmark()),btn('Bookmark selected text',()=>addBookmark(true)),btn('Look up selection',()=>{
 const chapterIndex=positions[book.id]||0;
 const pinned=selectedAnchor?.bookId===book.id&&selectedAnchor.chapterIndex===chapterIndex
  ?selectedAnchor.selectionQuote:'';
 const live=window.getSelection()?.toString()?.trim()||'';
 return lookupFull(pinned||live,null,{fromSelection:true});
}),btn('Dictionary',()=>{if(getComputedStyle(inspector).display==='none'){drawDict($('#sheetContent'));$('#sheet').showModal()}else inspector.querySelector('input')?.focus()}),btn('Export original',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(book.original);a.download=book.filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}),btn('Remove book',async()=>{if(!confirm('Remove this local book and its saved position?'))return;const id=book.id;try{await removeBook(id);const i=books.findIndex(b=>b.id===id);books.splice(i,1);delete positions[id];delete anchors[id];bookmarks=bookmarks.filter(item=>item.bookId!==id);if(coverURLs.has(id)){URL.revokeObjectURL(coverURLs.get(id));coverURLs.delete(id)}selectBook(books[0])}catch(e){status.textContent=e.message}}));reader.append(tools)}if(book.original)reader.append(el('p','note','Automatic hints remain English-only; authorized local packs support manual exact lookup. Click a paragraph to mark progress or select up to 80 characters and choose Bookmark selected text.'));const t=el('div','toolbar');t.append(select(modes,mode,v=>changeSetting(()=>mode=v),'Assistance density'),select(ranks,level,v=>{level=v;render();saveReadingPrefs()},'Reading support level'),btn('A−',()=>{font=Math.max(16,font-1);render();saveReadingPrefs()}),btn('A+',()=>{font=Math.min(28,font+1);render();saveReadingPrefs()}));reader.append(t,annotationSettings(),book.original?importedBlock(book.chapters[ix],[]):textBlock(book.chapters[ix]));const p=el('div','progress'),i=el('i');i.style.width=(ix+1)/book.chapters.length*100+'%';p.append(i);reader.append(p);const nav=el('div','row');const prev=btn('Previous',()=>navigateChapter(ix-1)),next=btn('Next chapter',()=>navigateChapter(ix+1));prev.disabled=ix===0;next.disabled=ix===book.chapters.length-1;nav.append(prev,el('small','',chapterLabel(ix,book.chapters.length)+' · chapter position'),next);reader.append(nav,el('p','note',book.original?'Extracted text edition. Original file remains unchanged; complex formatting and exact positions are not yet supported.':'Word hints are illustrative and selected from a small sample dictionary. Original text is unchanged.'))}
function render(){const location=currentReadingLocator();annotationEpoch++;dev.dataset.theme=theme;$('#sheet').dataset.theme=theme;drawLibrary();drawReader();drawDict(inspector);const mobile=$('#mobile');mobile.replaceChildren();for(const [v,t] of [['library','Library'],['reader','Reader'],['vocabulary','Words'],['profile','Profile']])mobile.append(btn(t,()=>openView(v),view===v));if(dev.clientWidth>600&&view==='library'&&!dev.dataset.device.startsWith('duo-')){view='reader';dev.dataset.view=view;drawReader()}updateAnnotations();const saved=anchors[book.id];const candidate=saved||location;if(candidate?.chapterIndex===(positions[book.id]||0))scheduleRestore(candidate)}
$('#close').onclick=()=>$('#sheet').close();$('#sheet').onclose=()=>{if('speechSynthesis'in window)speechSynthesis.cancel();if(trigger?.isConnected)trigger.focus()};$('#devices').onclick=e=>{const d=e.target.dataset.device;if(!d)return;dev.dataset.device=d;for(const b of $('#devices').children)b.setAttribute('aria-pressed',String(b.dataset.device===d));render()};$('#file').onchange=async()=>{const input=$('#file'),f=input.files[0];if(!f)return;input.disabled=true;status.textContent='Importing local book…';try{if(!storageReady)throw Error('Local storage unavailable. Open the served app in a normal browser tab.');const b=await importPublication(f);const existing=books.find(x=>x.id===b.id);if(existing){selectBook(existing);status.textContent='Book already in library';return}await saveBook(b);books.push(b);selectBook(b);status.textContent='Saved local book · '+b.format+' · '+b.chapters.length+' sections'}catch(e){status.textContent='Import rejected: '+e.message}finally{input.value='';input.disabled=false}};
$('#dict-pack-file').onchange=async()=>{
 const input=$('#dict-pack-file'),files=[...input.files];if(!files.length)return;
 try{
  if(files.length>81||files.some(f=>f.size<=0||f.size>2_000_000)||files.reduce((n,f)=>n+f.size,0)>80_000_000)
   throw Error('Use at most 80 JSON shards plus one manifest, each file at most 2 MB, total at most 80 MB');
  const manifests=files.filter(f=>f.name==='manifest.json');
  if(manifests.length>1)throw Error('Choose only one converter manifest');
  const dataFiles=files.filter(f=>f.name!=='manifest.json');
  if(!dataFiles.length)throw Error('Choose dictionary JSON shards');
  // Parse, merge and independently verify all selected bytes before changing the active pack.
  const parts=[];
  for(const f of dataFiles)parts.push(parseReaderLexicon(await f.text()));
  const parsed=mergeReaderLexiconPacks(parts);
  if(parsed.source.sourceDigest){
   if(manifests.length!==1)throw Error('Digest-bound shards require converter manifest.json');
   await verifyReaderLexiconManifest(await manifests[0].text(),dataFiles,parsed);
  }else if(manifests.length)throw Error('Manifest supplied for an unsharded legacy pack');
  localLexicon=parsed;activeFull=null;
  drawDict(inspector);if($('#sheet').open)drawDict($('#sheetContent'));
  status.textContent='Local lexicon loaded for this session · '+parsed.entries+' entries · '+parsed.source.id+
    (parsed.source.shards?' · '+parsed.source.shards+' SHA-256-checked shard(s)':'');
 }catch(e){status.textContent='Lexicon rejected: '+e.message}
 finally{input.value=''}
};
$('#lexical-file').onchange=async()=>{const f=$('#lexical-file').files[0];if(!f)return;try{if(f.size>5_000_000)throw Error('CSV too large');const version=prompt('Enter verified CEFR-J Wordlist version (1.5 or 1.6). Confirm you are authorized to import this CSV.');if(!['1.5','1.6'].includes(version))return;const r=await rpc('lexical',{csv:await f.text(),version});status.textContent='Lexical list imported: '+r.keys+' keys (session only)';updateAnnotations()}catch(e){status.textContent=e.message}finally{$('#lexical-file').value=''}};
async function boot(){try{const [local,state,prefs,saved]=await Promise.all([listBooks(),loadState(),loadPrefs(),loadVocabulary()]);books.push(...local);restorePrefs(prefs);persistVocab=saved?.enabled===true;if(persistVocab&&Array.isArray(saved.words)){for(const v of saved.words){if(typeof v.term==='string'&&typeof v.key==='string'&&['known','unfamiliar'].includes(v.state))vocab.set(vocabKey(v.term,v.key),v)}}positions=restorePositions(books,state?.positions);anchors=restoreReadingAnchors(books,state?.anchors);bookmarks=restoreBookmarks(books,state?.bookmarks);for(const [id,locator] of Object.entries(anchors))positions[id]=locator.chapterIndex;const last=books.find(b=>b.id===state?.lastId);if(last)book=last;storageReady=true;render();status.textContent='Local library ready'}catch(e){status.textContent='Local storage unavailable: '+e.message}try{const r=await rpc('init');for(const v of vocab.values())await rpc('feedback',{term:v.term,key:v.key,state:v.state});dictReady=true;dictStatus='OEWN 2025 · '+r.count.toLocaleString('en-US')+' lemma-sense entries · local English dictionary';render()}catch(e){dictStatus='Full dictionary unavailable: '+e.message;render()}}
window.addEventListener('scroll',()=>{
 if(!storageReady||Date.now()<suppressScrollUntil||view!=='reader'||!book.original)return;
 if(scrollSaveTimer)clearTimeout(scrollSaveTimer);
 scrollSaveTimer=setTimeout(()=>{
  if(Date.now()<suppressScrollUntil)return;
  const location=currentReadingLocator();
  if(location){anchors[book.id]=location;saveProgress()}
 },250);
},{passive:true});
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden'){
  const location=currentReadingLocator();
  if(location){anchors[book.id]=location;saveProgress()}
 }
});
document.addEventListener('selectionchange',()=>{
 if(!book.original||view!=='reader')return;
 const selection=window.getSelection();
 if(!selection||!selection.rangeCount||selection.isCollapsed)return;
 const range=selection.getRangeAt(0);
 const paragraph=range.startContainer.parentElement?.closest('.reading-paragraph');
 if(!paragraph||!reader.contains(paragraph))return;
 const picked=readSourceSelection(range,paragraph);
 if(!picked)return;
 const chapterIndex=positions[book.id]||0;
 selectedAnchor=makeTextLocator(book.id,chapterIndex,Number(paragraph.dataset.paragraphIndex),
   book.chapters[chapterIndex],paragraphMode(book),picked.charOffset,picked.selectionQuote);
});
boot();
render();
if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',()=>{drawDict(inspector);if($('#sheet').open)drawDict($('#sheetContent'))});
