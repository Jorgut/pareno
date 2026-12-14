// Classic content script. The build prepends the original editorial glossary.
(()=>{if(globalThis.__parenoDailyReader)return;globalThis.__parenoDailyReader=true;
const attr='data-pareno-daily-v051',selector='span['+attr+']',excluded='script,style,noscript,template,input,textarea,select,button,a,code,pre,svg,math,[contenteditable],[role="textbox"],[hidden],[aria-hidden="true"],[inert],nav,aside,header,footer,['+attr+']';
let observer,timer,enabled=false,epoch=0,terms=[],single=new Map(),phrases=[],limit=30,hoverTimer=null,tip=null,hoverNode=null,hoverTerm=null,leaveTimer=null,feedback=new Map(),activeRoot=null,packInstalled=false,pageMode='auto';
const revision='v067-diagnostics-1';
let importedMorphology=new Map(),tipAnchor=null,pinned=false,dirty=false,rootKind='none';
const textRuns=globalThis.__parenoTextRuns;
const morphology=globalThis.__parenoMorphology,contextHints=globalThis.__parenoContextHints,annotationRows=new WeakMap();
const grading=globalThis.__parenoGradePolicy;let grades=new Map(),basicGrades=new Map(),advancedGrades=new Map(),preference={level:'unset',unknownGrades:true};
const allowed=r=>grading.eligible(r,grades,preference,feedback.get(feedbackKey(r)));
function publish(state,extra={}){globalThis.__parenoDailyStatus={schema:1,revision,state,pageMode,gradeHeadwords:grades.size,basicGradeHeadwords:basicGrades.size,advancedGradeHeadwords:advancedGrades.size,morphologyAliases:importedMorphology.size,preferredLevel:preference.level,includeUngraded:preference.unknownGrades,rootKind,dictionaryEntries:terms.length,packInstalled,annotations:0,scannedNodes:0,scannedChars:0,...extra}}
publish('starting');
const api=globalThis.chrome?.storage;if(!api)return;
function hideTip(restore=false){clearTimeout(hoverTimer);clearTimeout(leaveTimer);const anchor=tipAnchor;tip?.remove();tip=null;hoverNode=null;hoverTerm=null;tipAnchor=null;pinned=false;if(restore===true&&anchor?.isConnected)anchor.focus({preventScroll:true})}
const feedbackPrefix='parenoDailyFeedbackV1:';
async function writeFeedback(row,decision,expected){const result=await chrome.runtime.sendMessage({kind:'pareno-learning-write-v1',op:'daily-edit',payload:{key:feedbackKey(row),decision,expected:expected??null}});if(!result?.ok)throw Error(result?.error||'Learning service unavailable. Reload this page.');}
const feedbackKey=r=>feedbackPrefix+(r.source==='ECDICT'?'ecdict-5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed':'editorial-'+(r.sourceVersion||globalThis.__parenoDailyGlossary.version))+':'+r.term;
function clear(){hideTip();observer?.disconnect();for(const mark of document.querySelectorAll(selector))if(annotationRows.has(mark))mark.remove()}
function eligibleText(n,cache,allowWhitespace=false){const p=n.parentElement;if(!p||p.closest(excluded)||(!allowWhitespace&&!n.data.trim())||n.data.length>20000)return false;const visible=e=>{if(!e)return true;if(cache.has(e))return cache.get(e);const s=getComputedStyle(e),v=s.display!=='none'&&s.visibility!=='hidden'&&s.visibility!=='collapse'&&s.opacity!=='0'&&s.contentVisibility!=='hidden'&&visible(e.parentElement);cache.set(e,v);return v};return visible(p)}
function chooseArticleRoot(){
 rootKind='none';const cache=new WeakMap();
 for(const [kind,selector] of [['x-rich-text','[data-testid="twitterArticleRichTextView"], [data-testid="twitterArticleReadView"]'],['article','article'],['primary-column','[data-testid="primaryColumn"]'],['main','main, [role="main"]']]){
  let best=null,score=0;for(const root of [...document.querySelectorAll(selector)].slice(0,12)){
   if(root.closest(excluded))continue;
   const sample=textRuns.collect(root,{eligible:n=>eligibleText(n,cache,true),excluded,owned:n=>annotationRows.has(n),maxNodes:60,maxChars:12000,maxVisits:1200});
   const chars=sample.runs.reduce((n,r)=>n+r.text.trim().length,0);
   if(chars>score){best=root;score=chars}
  }
  if(best){rootKind=kind;return best}
 }return null
}
function articleRoot(){return activeRoot?.isConnected?activeRoot:null}
function collectRuns(root,limits={}){const cache=new WeakMap();return textRuns.collect(root,{eligible:n=>eligibleText(n,cache,true),excluded,owned:n=>annotationRows.has(n),...limits})}
function scan(){if(!enabled)return;observer?.disconnect();try{
 const root=chooseArticleRoot();if(activeRoot&&activeRoot!==root){hideTip();for(const mark of activeRoot.querySelectorAll(selector))if(annotationRows.has(mark))mark.remove()}activeRoot=root;if(!root){publish('no-readable-root');return;}
 if(dirty){hideTip();for(const mark of root.querySelectorAll(selector))if(annotationRows.has(mark))mark.remove();dirty=false}
 const existing=[...root.querySelectorAll(selector)].filter(x=>annotationRows.has(x)),seen=new Set(existing.map(x=>x.getAttribute(attr)));let left=limit-existing.length;if(left<=0){publish('annotated',{annotations:existing.length,budgetReached:true});return;}
 const {runs,nodes,chars}=collectRuns(root),matched=new Map();
 const classify=r=>{if(!matched.has(r.term)){const state=feedback.get(feedbackKey(r));matched.set(r.term,state==='known'?'known':allowed(r)?'eligible':(!r.domain&&grading.grade(r,grades))?'level':'ungraded')}return matched.get(r.term)};
 const word=/[\p{L}\p{N}\p{M}_]/u;
 for(const run of runs){if(left<=0)break;const raw=run.text,lower=raw.toLowerCase(),matches=[];if(lower.length!==raw.length)continue;
 const full=textRuns.phraseMatches(raw,phrases);
 for(const p of full)if(classify(p)==='eligible'&&!seen.has(p.term))matches.push(p);
 for(const match of lower.matchAll(/[a-z][a-z'-]{1,39}/g)){const at=match.index,end=at+match[0].length;const row=contextHints.suggest(morphology.resolve(match[0],single,importedMorphology),raw,at,end);if(!row||word.test(raw[at-1]||'')||word.test(raw[end]||'')||full.some(p=>at<p.end&&end>p.at))continue;if(classify(row)==='eligible'&&!seen.has(row.term))matches.push({...row,at,end})}
 matches.sort((a,b)=>Number(Boolean(b.domain))-Number(Boolean(a.domain))||Number(feedback.get(feedbackKey(b))==='unfamiliar')-Number(feedback.get(feedbackKey(a))==='unfamiliar')||a.at-b.at||b.term.length-a.term.length);
 const selected=[];for(const m of matches){if(left<=0)break;if(seen.has(m.term)||selected.some(x=>m.at<x.end&&m.end>x.at))continue;seen.add(m.term);selected.push(m);left--}
 selected.sort((a,b)=>a.at-b.at);
 for(const m of selected.reverse()){const point=textRuns.locate(run,m.end,true);if(!point||!point.node.isConnected)continue;const tail=point.node.splitText(point.offset),span=document.createElement('span');span.setAttribute(attr,m.term);annotationRows.set(span,m);span.lang='zh-Hans';span.dir='auto';span.tabIndex=0;span.setAttribute('role','button');span.setAttribute('aria-label',m.term+' · '+m.gloss+' · Open vocabulary actions');span.textContent='（'+m.gloss+'）';span.title='PARENO · '+m.term+' · '+m.gloss+' · '+(m.source==='ECDICT'?'ECDICT research resource':m.domain?'unreviewed domain glossary':'original editorial draft')+(m.surface?' · form: '+m.surface+(m.morphology==='unimorph-research-alias'?' · UniMorph candidate':''):'')+(m.contextHint?' · suggested by local context cue':' · possible meanings, not context-verified');span.style.cssText='font-size:.8em;font-weight:normal;color:inherit;opacity:1;cursor:pointer;text-decoration:underline dotted;text-underline-offset:.16em;text-decoration-thickness:1px;';tail.parentNode.insertBefore(span,tail)}
 }
 const annotations=[...root.querySelectorAll(selector)].filter(x=>annotationRows.has(x)).length;publish(annotations?'annotated':!grades.size&&!preference.unknownGrades?'ungraded-disabled':nodes?'no-matches':'no-readable-text',{annotations,scannedNodes:nodes,scannedChars:chars,matchedTerms:matched.size,knownFiltered:[...matched.values()].filter(v=>v==='known').length,levelFiltered:[...matched.values()].filter(v=>v==='level').length,ungradedFiltered:[...matched.values()].filter(v=>v==='ungraded').length,eligibleTerms:[...matched.values()].filter(v=>v==='eligible').length,budgetReached:left<=0});
 }catch{publish('scan-error')}finally{if(enabled)observer?.observe(document.body||document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','aria-hidden','inert','style','class']})}}
 function schedule(records){const relevant=r=>r.type!=='attributes'||!activeRoot||activeRoot.contains(r.target)||r.target.contains(activeRoot)||r.target.matches?.('article,main,[role="main"],[data-testid="twitterArticleRichTextView"],[data-testid="twitterArticleReadView"],[data-testid="primaryColumn"]');if(records&&!records.some(relevant))return;if(records?.some(r=>activeRoot&&(activeRoot.contains(r.target)||r.target.contains?.(activeRoot))))dirty=true;if(timer!=null)return;timer=setTimeout(()=>{timer=null;scan()},250)}
 async function configure(){const generation=++epoch;const s=await api.local.get(['parenoDailySites','languagePrefs','readingPrefs','parenoDailyBilingualV1','parenoDailyGradesV1','parenoDailyAdvancedGradesV1','parenoDailyMorphologyV1']);if(generation!==epoch)return;clearTimeout(timer);timer=null;clear();activeRoot=null;dirty=false;rootKind='none';enabled=false;terms=[];single=new Map();phrases=[];packInstalled=false;basicGrades=grading.index(s.parenoDailyGradesV1);advancedGrades=grading.advancedIndex(s.parenoDailyAdvancedGradesV1);grades=grading.combine(basicGrades,advancedGrades);importedMorphology=morphology.index(s.parenoDailyMorphologyV1);preference={level:s.readingPrefs?.level??'unset',unknownGrades:s.readingPrefs?.unknownGrades!==false};if(pageMode==='paused'){publish('page-paused');return}if(pageMode!=='once'&&(!Array.isArray(s.parenoDailySites)||!s.parenoDailySites.includes(location.origin))){publish('site-off');return}if((s.languagePrefs?.target??'en')!=='en'||(s.languagePrefs?.support??'zh-Hans')!=='zh-Hans'){publish('language-mismatch');return}publish('starting');limit=[10,30,60].includes(s.readingPrefs?.density)?s.readingPrefs.density:30;const p=s.parenoDailyBilingualV1,merged=new Map();
 packInstalled=p?.schema===1&&p.digest==='5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed'&&p.entries?.length===10000;if(packInstalled)for(const e of p.entries){if(typeof e.term==='string'&&typeof e.gloss==='string'&&e.gloss.length<=320)merged.set(e.term,{term:e.term,gloss:e.gloss,source:'ECDICT'})}
 for(const e of globalThis.__parenoDailyGlossary.entries)merged.set(e.term,{...e,source:'editorial'});
 terms=[...merged.values()];single=new Map(terms.filter(e=>/^[a-z][a-z'-]{1,39}$/.test(e.term)).map(e=>[e.term,e]));phrases=terms.filter(e=>!single.has(e.term));const keys=terms.map(feedbackKey),saved=await api.local.get(keys);if(generation!==epoch)return;feedback=new Map(Object.entries(saved).filter(([,v])=>['known','unfamiliar','unsure'].includes(v)));enabled=true;observer=new MutationObserver(schedule);scan()}

// Hover uses the visible text node and exact local match. No wrapping of every word.
function wordAt(x,y,target){
 const root=articleRoot();if(!root||!(target instanceof Element)||!root.contains(target)||target.closest(excluded))return null;
 const caret=document.caretPositionFromPoint?.(x,y),range=caret?null:document.caretRangeFromPoint?.(x,y),node=caret?.offsetNode||range?.startContainer,offset=caret?.offset??range?.startOffset;
 if(!node||node.nodeType!==3||!node.parentElement||!root.contains(node.parentElement)||node.parentElement.closest(excluded)||!Number.isInteger(offset)||node.length>20000)return null;
 const block=textRuns.containingBlock(node,root);
 const {runs}=collectRuns(block,{maxNodes:200,maxChars:20000,maxVisits:1200});
 const run=runs.find(r=>r.parts.some(p=>p.node===node));if(!run)return null;
 const part=run.parts.find(p=>p.node===node),position=part.start+offset,raw=run.text,lower=raw.toLowerCase();
 if(lower.length!==raw.length)return null;
 function hit(row,at,end){const first=textRuns.locate(run,at),last=textRuns.locate(run,end,true);if(!first||!last)return null;const r=document.createRange();r.setStart(first.node,first.offset);r.setEnd(last.node,last.offset);const rect=[...r.getClientRects()].find(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);return rect?{node,row,rect}:null}
 for(const row of textRuns.phraseMatches(raw,phrases))if(position>=row.at&&position<=row.end){const found=hit(row,row.at,row.end);if(found)return found}
 const boundary=/[\p{L}\p{N}\p{M}_]/u;
 for(const m of lower.matchAll(/[a-z][a-z'-]{1,39}/g)){const at=m.index,end=at+m[0].length;if(position<at||position>end||boundary.test(raw[at-1]||'')||boundary.test(raw[end]||''))continue;const row=contextHints.suggest(morphology.resolve(m[0],single,importedMorphology),raw,at,end);if(row){const found=hit(row,at,end);if(found)return found}}
 return null;
}

function showTip(hit,explicit=false){
 if(!enabled||!hit.node.isConnected)return;tip?.remove();pinned=explicit;tipAnchor=explicit?hit.node:null;
 const host=document.createElement('div');host.setAttribute('data-pareno-hover-v051','');host.style.cssText='all:initial;position:fixed;z-index:2147483647;pointer-events:auto;left:0;top:0;';
 const shadow=host.attachShadow({mode:'open'}),panel=document.createElement('div');
 panel.setAttribute('role','dialog');panel.setAttribute('aria-label','PARENO vocabulary actions');panel.className='panel';const style=document.createElement('style');style.textContent=`
:host{color-scheme:light dark}
*{box-sizing:border-box}
.panel{--bg:#faf9f5;--ink:#24231f;--muted:#625f57;--line:#817562;--accent:#695321;--raised:#fff;--hover:#ede8dd;background:var(--bg);color:var(--ink);width:max-content;max-width:min(320px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;overscroll-behavior:contain;padding:12px;border:1px solid var(--line);border-radius:8px;box-shadow:0 4px 18px #0003;font:14px/1.5 system-ui,sans-serif;overflow-wrap:anywhere;white-space:normal}
@media(prefers-color-scheme:dark){.panel{--bg:#171612;--ink:#f4efe4;--muted:#beb7aa;--line:#918571;--accent:#d8bc78;--raised:#22201b;--hover:#343027}}
.term{display:block;color:var(--accent);font-size:16px}.gloss{margin-top:4px}.source,.status{display:block;color:var(--muted);font-size:12px;margin-top:8px}.actions{display:flex;flex-wrap:wrap;gap:4px;margin-top:12px}button{font:12px/1.4 system-ui;color:var(--ink);background:var(--raised);border:1px solid var(--line);border-radius:6px;min-height:36px;padding:6px 10px;cursor:pointer}button:hover{background:var(--hover)}button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}button:disabled{opacity:.65;cursor:default}button[aria-pressed=true]{border:2px solid var(--accent)}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
`;shadow.append(style);
 const word=document.createElement('strong');word.textContent=hit.row.surface?hit.row.surface+' · '+hit.row.term:hit.row.term;word.className='term';
 const gloss=document.createElement('div');gloss.textContent=hit.row.gloss;gloss.lang='zh-Hans';gloss.className='gloss';
 const source=document.createElement('small');source.textContent=(hit.row.source==='ECDICT'?'ECDICT research':hit.row.domain?'PARENO '+hit.row.domain+' draft':'PARENO editorial')+(hit.row.morphology==='unimorph-research-alias'?' · UniMorph candidate':'')+(hit.row.contextHint?' · heuristic context suggestion':' · possible meanings');source.className='source';
 panel.append(word,gloss,source);const status=document.createElement('div');status.setAttribute('role','status');status.className='status';const state=feedback.get(feedbackKey(hit.row)),evidence=hit.row.domain?{level:null,source:'Unverified domain level'}:grading.evidence(hit.row,basicGrades,advancedGrades);status.textContent=[evidence.source+(evidence.level?': '+evidence.level:''),state?'Learning: '+state:''].filter(Boolean).join(' · ');const actions=document.createElement('div');actions.className='actions';const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(['known','unfamiliar','unsure'].includes(label))b.setAttribute('aria-pressed',String(state===label));b.addEventListener('click',e=>{if(!e.isTrusted||!enabled)return;e.stopPropagation();b.disabled=true;Promise.resolve().then(fn).catch(err=>{status.textContent=err.message||'Local action unavailable.'}).finally(()=>{b.disabled=false})});actions.append(b)};button('Speak',()=>{const s=globalThis.speechSynthesis,U=globalThis.SpeechSynthesisUtterance;const voice=s?.getVoices().filter(v=>v.localService===true&&/^en(?:-|$)/i.test(v.lang)).sort((a,b)=>Number(b.default)-Number(a.default))[0];if(!voice||!U)throw Error('No local English voice available.');const u=new U(hit.row.surface||hit.row.term);u.voice=voice;u.lang=voice.lang;u.onerror=()=>{status.textContent='Local speech failed.'};s.cancel();s.speak(u);status.textContent='Local speech requested.'});for(const choice of ['known','unfamiliar','unsure'])button(choice,()=>writeFeedback(hit.row,choice,state));button('Reset',()=>writeFeedback(hit.row,'remove',state));button('Close',()=>hideTip(true));panel.append(actions,status);shadow.append(panel);document.documentElement.append(host);tip=host;
 const rect=panel.getBoundingClientRect();host.style.left=Math.max(8,Math.min(hit.rect.left,innerWidth-rect.width-8))+'px';const top=hit.rect.bottom+8+rect.height<=innerHeight-8?hit.rect.bottom+8:hit.rect.top-rect.height-8;host.style.top=Math.max(8,Math.min(top,innerHeight-rect.height-8))+'px';
}
document.addEventListener('pointermove',e=>{if(!enabled||e.pointerType==='touch'||e.buttons)return;if(tip&&e.composedPath().includes(tip)){clearTimeout(leaveTimer);return}if(pinned)return;const hit=wordAt(e.clientX,e.clientY,e.target);if(!hit){if(tip){clearTimeout(leaveTimer);leaveTimer=setTimeout(hideTip,350)}else hideTip();return}clearTimeout(leaveTimer);if(hoverNode===hit.node&&hoverTerm===hit.row.term)return;hideTip();hoverNode=hit.node;hoverTerm=hit.row.term;hoverTimer=setTimeout(()=>showTip(hit),350)}, {passive:true});
function openAnnotation(e){if(!enabled||!e.isTrusted)return;const mark=e.target instanceof Element?e.target.closest(selector):null;if(!mark)return;const row=annotationRows.get(mark);if(!row)return;e.preventDefault();e.stopPropagation();hideTip();showTip({node:mark,row,rect:mark.getBoundingClientRect()},true);tip?.shadowRoot?.querySelector('button')?.focus()}
document.addEventListener('click',openAnnotation,true);document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if(e.target instanceof Element&&e.target.closest(selector))openAnnotation(e)}},true);
document.addEventListener('pointerdown',e=>{if(!tip||!e.composedPath().includes(tip))hideTip()},{passive:true});document.addEventListener('pointerleave',()=>{if(!pinned)hideTip()});document.addEventListener('scroll',e=>{if(tip&&e.composedPath().includes(tip))return;hideTip()},{capture:true,passive:true});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tip){e.stopPropagation();hideTip(true)}});

 // Explicit extension-world commands, never page messages or DOM events.
 globalThis.__parenoDailyControl=async mode=>{
  if(!['once','paused','auto'].includes(mode))throw Error('Unsupported reading action');
  pageMode=mode;
  try{await configure()}catch{enabled=false;clear();publish('configuration-error')}
  return globalThis.__parenoDailyStatus;
 };
 api.onChanged.addListener((changes,area)=>{if(area==='local'&&(['parenoDailySites','languagePrefs','readingPrefs','parenoDailyBilingualV1','parenoDailyGradesV1','parenoDailyAdvancedGradesV1','parenoDailyMorphologyV1'].some(k=>k in changes)||Object.keys(changes).some(k=>k.startsWith(feedbackPrefix))))configure().catch(()=>{enabled=false;clear();publish('configuration-error')})});
 configure().catch(()=>{enabled=false;clear();publish('configuration-error')});
})();
