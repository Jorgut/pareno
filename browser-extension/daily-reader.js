// Classic content script. The build prepends the original editorial glossary.
(()=>{if(globalThis.__parenoDailyReader)return;globalThis.__parenoDailyReader=true;
const attr='data-pareno-daily-v051',selector='span['+attr+']',excluded='script,style,noscript,template,input,textarea,select,button,a,code,pre,svg,math,[contenteditable],[role="textbox"],[hidden],[aria-hidden="true"],[inert],nav,aside,header,footer,['+attr+']';
let observer,timer,enabled=false,epoch=0,terms=[],single=new Map(),phrases=[],limit=30,hoverTimer=null,tip=null,hoverNode=null,hoverTerm=null,leaveTimer=null,feedback=new Map(),activeRoot=null,packInstalled=false,pageMode='auto',tipAnchor=null,tipPinned=false;
const revision='v052-phrase-1';
function publish(state,extra={}){globalThis.__parenoDailyStatus={schema:1,revision,state,pageMode,dictionaryEntries:terms.length,packInstalled,annotations:0,scannedNodes:0,scannedChars:0,...extra}}
publish('starting');
const api=globalThis.chrome?.storage;if(!api)return;
function hideTip(restoreFocus=false){const anchor=tipAnchor;clearTimeout(hoverTimer);clearTimeout(leaveTimer);tip?.remove();tip=null;hoverNode=null;hoverTerm=null;tipAnchor=null;tipPinned=false;if(restoreFocus===true&&anchor?.isConnected)anchor.focus({preventScroll:true})}
const feedbackPrefix='parenoDailyFeedbackV1:';
const feedbackKey=r=>feedbackPrefix+(r.source==='ECDICT'?'ecdict-5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed':'editorial-'+(r.sourceVersion||globalThis.__parenoDailyGlossary.version))+':'+r.term;
function clear(){hideTip();observer?.disconnect();for(const mark of document.querySelectorAll(selector))mark.remove()}
function eligibleText(n,cache){const p=n.parentElement;if(!p||p.closest(excluded)||!n.data.trim()||n.data.length>20000)return false;const visible=e=>{if(!e)return true;if(cache.has(e))return cache.get(e);const s=getComputedStyle(e),v=s.display!=='none'&&s.visibility!=='hidden'&&s.visibility!=='collapse'&&s.opacity!=='0'&&s.contentVisibility!=='hidden'&&visible(e.parentElement);cache.set(e,v);return v};return visible(p)}
function chooseArticleRoot(){const cache=new WeakMap();for(const selector of ['[data-testid="twitterArticleRichTextView"], [data-testid="twitterArticleReadView"]','article','[data-testid="primaryColumn"]','main, [role="main"]']){let best=null,score=0;for(const root of [...document.querySelectorAll(selector)].slice(0,12)){if(root.closest(excluded))continue;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>eligibleText(n,cache)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});let chars=0,nodes=0;while(nodes<60&&chars<12000&&walker.nextNode()){chars+=walker.currentNode.length;nodes++}if(chars>score){best=root;score=chars}}if(best)return best}return null}
function articleRoot(){return activeRoot?.isConnected?activeRoot:null}
function scan(){if(!enabled)return;observer?.disconnect();try{
 const root=chooseArticleRoot();if(activeRoot&&activeRoot!==root)hideTip();activeRoot=root;if(!root){publish('no-readable-root');return;}
 const existing=[...root.querySelectorAll(selector)],seen=new Set(existing.map(x=>x.getAttribute(attr)));let left=limit-existing.length;if(left<=0){publish('annotated',{annotations:existing.length,budgetReached:true});return;}
 const cache=new WeakMap(),walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>eligibleText(n,cache)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
 const nodes=[];let chars=0;while(walk.nextNode()&&nodes.length<2000){const n=walk.currentNode;if(chars+n.length>50000)break;chars+=n.length;nodes.push(n)}
 const word=/[\p{L}\p{N}\p{M}_]/u;
 // Rank eligible unique terms across the bounded readable region, not paragraph by paragraph.
 const candidates=new Map(),knownTerms=new Set();let order=0;
 const priority=row=>{const state=feedback.get(feedbackKey(row));return state==='unfamiliar'?3:state==='unsure'?2:1};
 for(const node of nodes){const nodeOrder=order++;const raw=node.data,lower=raw.toLowerCase(),matches=[];if(lower.length!==raw.length)continue;
 // First reserve all full phrase occurrences, even if already known or annotated.
 const reserved=[];
 for(const row of phrases){let at=-1;while((at=lower.indexOf(row.term,at+1))>=0){const end=at+row.term.length;if(word.test(raw[at-1]||'')||word.test(raw[end]||''))continue;reserved.push({...row,at,end})}}
 reserved.sort((a,b)=>(b.end-b.at)-(a.end-a.at)||a.at-b.at||a.term.localeCompare(b.term));
 const full=[];for(const p of reserved){if(!full.some(x=>p.at<x.end&&p.end>x.at))full.push(p)}
 for(const p of full){if(feedback.get(feedbackKey(p))==='known'){knownTerms.add(p.term);continue}if(!seen.has(p.term))matches.push(p)}
 for(const match of lower.matchAll(/[a-z][a-z'-]{1,39}/g)){const row=single.get(match[0]);if(!row)continue;const at=match.index,end=at+match[0].length;if(word.test(raw[at-1]||'')||word.test(raw[end]||'')||full.some(p=>at<p.end&&end>p.at))continue;if(feedback.get(feedbackKey(row))==='known'){knownTerms.add(row.term);continue}if(!seen.has(row.term))matches.push({...row,at,end})}
 // Phrase reservation guarantees non-overlap before unique-term ranking.
 for(const m of matches){if(!candidates.has(m.term))candidates.set(m.term,{...m,node,nodeOrder,priority:priority(m)})}
 }
 const ranked=[...candidates.values()].sort((a,b)=>b.priority-a.priority||Number(Boolean(b.domain))-Number(Boolean(a.domain))||a.nodeOrder-b.nodeOrder||a.at-b.at||b.term.length-a.term.length);
 const selectedByNode=new Map();
 for(const m of ranked.slice(0,left)){const list=selectedByNode.get(m.node)||[];list.push(m);selectedByNode.set(m.node,list);left--}
 for(const [node,selected] of selectedByNode){
 for(const m of selected.sort((a,b)=>b.end-a.end)){const tail=node.splitText(m.end),span=document.createElement('span');span.setAttribute(attr,m.term);span.lang='zh-Hans';span.dir='auto';span.tabIndex=0;span.setAttribute('role','button');span.setAttribute('aria-label',m.term+' · '+m.gloss+' · Open vocabulary actions');span.textContent='（'+m.gloss+'）';span.title='PARENO · '+m.term+' · '+m.gloss+' · '+(m.source==='ECDICT'?'ECDICT research resource':m.domain?'unreviewed domain glossary':'original editorial draft')+' · possible meanings, not context-verified';span.style.cssText='font-size:.76em;opacity:.82;font-weight:normal;color:inherit;cursor:pointer;';tail.parentNode.insertBefore(span,tail)}
 }
 const annotations=root.querySelectorAll(selector).length;publish(annotations?'annotated':nodes.length?'no-matches':'no-readable-text',{annotations,scannedNodes:nodes.length,scannedChars:chars,budgetReached:left<=0,eligibleNewTerms:candidates.size,knownTermsSkipped:knownTerms.size,ranking:'feedback-first-v1',gradeCoverage:'unverified'});
 }catch{publish('scan-error')}finally{if(enabled)observer?.observe(document.body||document.documentElement,{childList:true,subtree:true,characterData:true})}}
 function schedule(){if(timer!=null)return;timer=setTimeout(()=>{timer=null;scan()},250)}
 async function configure(){const generation=++epoch;const s=await api.local.get(['parenoDailySites','languagePrefs','readingPrefs','parenoDailyBilingualV1']);if(generation!==epoch)return;clearTimeout(timer);timer=null;clear();activeRoot=null;enabled=false;terms=[];single=new Map();phrases=[];packInstalled=false;if(pageMode==='paused'){publish('page-paused');return}if(pageMode!=='once'&&(!Array.isArray(s.parenoDailySites)||!s.parenoDailySites.includes(location.origin))){publish('site-off');return}if((s.languagePrefs?.target??'en')!=='en'||(s.languagePrefs?.support??'zh-Hans')!=='zh-Hans'){publish('language-mismatch');return}if(s.readingPrefs?.unknownGrades===false){publish('ungraded-disabled');return}publish('starting');limit=[10,30,60].includes(s.readingPrefs?.density)?s.readingPrefs.density:30;const p=s.parenoDailyBilingualV1,merged=new Map();
 packInstalled=p?.schema===1&&p.digest==='5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed'&&p.entries?.length===10000;if(packInstalled)for(const e of p.entries){if(typeof e.term==='string'&&typeof e.gloss==='string'&&e.gloss.length<=320)merged.set(e.term,{term:e.term,gloss:e.gloss,source:'ECDICT'})}
 for(const e of globalThis.__parenoDailyGlossary.entries)merged.set(e.term,{...e,source:'editorial'});
 terms=[...merged.values()];single=new Map(terms.filter(e=>/^[a-z][a-z'-]{1,39}$/.test(e.term)).map(e=>[e.term,e]));phrases=terms.filter(e=>!single.has(e.term));const keys=terms.map(feedbackKey),saved=await api.local.get(keys);if(generation!==epoch)return;feedback=new Map(Object.entries(saved).filter(([,v])=>['known','unfamiliar','unsure'].includes(v)));enabled=true;observer=new MutationObserver(schedule);scan()}

// Hover uses the visible text node and exact local match. No wrapping of every word.
function wordAt(x,y,target){
 const root=articleRoot();if(!root||!(target instanceof Element)||!root.contains(target)||target.closest(excluded))return null;
 const caret=document.caretPositionFromPoint?.(x,y),range=caret?null:document.caretRangeFromPoint?.(x,y),node=caret?.offsetNode||range?.startContainer,offset=caret?.offset??range?.startOffset;
 if(!node||node.nodeType!==3||!node.parentElement||!root.contains(node.parentElement)||node.parentElement.closest(excluded)||!Number.isInteger(offset)||node.length>20000)return null;
 const raw=node.data,lower=raw.toLowerCase(),boundary=/[\p{L}\p{N}\p{M}_]/u,phraseHits=[];
 for(const row of phrases){let at=-1;while((at=lower.indexOf(row.term,at+1))>=0){const end=at+row.term.length;if(offset<at||offset>end||boundary.test(raw[at-1]||'')||boundary.test(raw[end]||''))continue;const r=document.createRange();r.setStart(node,at);r.setEnd(node,end);const rect=[...r.getClientRects()].find(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);if(rect)phraseHits.push({node,row,rect})}}
 if(phraseHits.length)return phraseHits.sort((a,b)=>b.row.term.length-a.row.term.length)[0];
 for(const m of raw.matchAll(/[a-zA-Z][a-zA-Z'-]{1,39}/g)){
  const at=m.index,end=at+m[0].length;if(offset<at||offset>end)continue;const term=m[0].toLowerCase(),row=single.get(term);if(!row)return null;
  const r=document.createRange();r.setStart(node,at);r.setEnd(node,end);const rect=[...r.getClientRects()].find(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);if(!rect)return null;return {node,row,rect};
 }return null;
}
function showTip(hit,pinned=false){
 if(!enabled||!hit.node.isConnected)return;tip?.remove();tipPinned=pinned;tipAnchor=pinned&&hit.node instanceof HTMLElement?hit.node:null;
 const host=document.createElement('div');host.setAttribute('data-pareno-hover-v051','');host.style.cssText='all:initial;position:fixed;z-index:2147483647;pointer-events:auto;left:0;top:0;';
 const shadow=host.attachShadow({mode:'open'}),panel=document.createElement('div');
 panel.setAttribute('role','dialog');panel.setAttribute('aria-label','PARENO vocabulary actions');panel.setAttribute('aria-modal','false');const dark=globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches===true;const palettes=/* design-palette:start */{"light":{"surface":"#faf9f5","ink":"#22221f","mute":"#595951","edge":"#b4afa3","focus":"#795b23","well":"#eeece5"},"dark":{"surface":"#292b26","ink":"#f2efe5","mute":"#bdbdb1","edge":"#787b6d","focus":"#e4cda0","well":"#30332c"}}/* design-palette:end */;const colors=palettes[dark?'dark':'light'];panel.style.cssText='box-sizing:border-box;background:'+colors.surface+';color:'+colors.ink+';border:1px solid '+colors.edge+';width:min(300px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;overscroll-behavior:contain;padding:14px;border-radius:12px;box-shadow:0 8px 28px #0003;font:13px/1.5 system-ui;overflow-wrap:anywhere;white-space:normal;';
 const word=document.createElement('strong');word.textContent=hit.row.term;word.style.cssText='display:block;color:'+colors.ink+';font:600 20px/1.3 system-ui;margin-bottom:6px;';
 const gloss=document.createElement('div');gloss.textContent=hit.row.gloss;gloss.lang='zh-Hans';gloss.style.cssText='font-size:14px;line-height:1.65;';
 const source=document.createElement('small');source.textContent=(hit.row.source==='ECDICT'?'ECDICT research':hit.row.domain?'PARENO '+hit.row.domain+' draft':'PARENO editorial')+' · possible meanings';source.style.cssText='display:block;color:'+colors.mute+';font-size:11px;margin-top:6px';
 panel.append(word,gloss,source);const status=document.createElement('div');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.style.cssText='font:12px system-ui;margin-top:8px;color:'+colors.mute;const state=feedback.get(feedbackKey(hit.row));status.textContent=state?'Learning: '+state:'';const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:10px';const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='font:12px system-ui;min-height:32px;padding:6px 9px;border:1px solid '+colors.edge+';border-radius:8px;background:'+colors.well+';color:'+colors.ink+';cursor:pointer;';b.addEventListener('focus',()=>{b.style.outline='2px solid '+colors.focus;b.style.outlineOffset='2px'});b.addEventListener('blur',()=>{b.style.outline='';b.style.outlineOffset=''});b.addEventListener('click',e=>{if(!e.isTrusted||!enabled)return;e.stopPropagation();Promise.resolve().then(fn).catch(err=>{status.textContent=err.message||'Local action unavailable.'})});actions.append(b)};button('Speak',()=>{const s=globalThis.speechSynthesis,U=globalThis.SpeechSynthesisUtterance;const voice=s?.getVoices().filter(v=>v.localService===true&&/^en(?:-|$)/i.test(v.lang)).sort((a,b)=>Number(b.default)-Number(a.default))[0];if(!voice||!U)throw Error('No local English voice available.');const u=new U(hit.row.term);u.voice=voice;u.lang=voice.lang;u.onerror=()=>{status.textContent='Local speech failed.'};s.cancel();s.speak(u);status.textContent='Local speech requested.'});for(const choice of ['known','unfamiliar','unsure'])button(choice,()=>api.local.set({[feedbackKey(hit.row)]:choice}));button('Reset',()=>api.local.remove(feedbackKey(hit.row)));button('Close',()=>hideTip(true));panel.append(actions,status);shadow.append(panel);document.documentElement.append(host);tip=host;
 const rect=panel.getBoundingClientRect();host.style.left=Math.max(8,Math.min(hit.rect.left,innerWidth-rect.width-8))+'px';const preferred=hit.rect.bottom+8+rect.height<=innerHeight-8?hit.rect.bottom+8:hit.rect.top-rect.height-8;host.style.top=Math.max(8,Math.min(preferred,innerHeight-rect.height-8))+'px';
}
document.addEventListener('pointermove',e=>{if(!enabled||e.pointerType==='touch'||e.buttons)return;if(tip&&(tipPinned||e.composedPath().includes(tip))){clearTimeout(leaveTimer);return}const hit=wordAt(e.clientX,e.clientY,e.target);if(!hit){if(tip){clearTimeout(leaveTimer);leaveTimer=setTimeout(hideTip,350)}else hideTip();return}clearTimeout(leaveTimer);if(hoverNode===hit.node&&hoverTerm===hit.row.term)return;hideTip();hoverNode=hit.node;hoverTerm=hit.row.term;hoverTimer=setTimeout(()=>showTip(hit),350)}, {passive:true});
function openAnnotation(e){if(!enabled||!e.isTrusted)return;const mark=e.target instanceof Element?e.target.closest(selector):null;if(!mark)return;const row=terms.find(x=>x.term===mark.getAttribute(attr));if(!row)return;e.preventDefault();e.stopPropagation();hideTip();showTip({node:mark,row,rect:mark.getBoundingClientRect()},true);tip?.shadowRoot?.querySelector('button')?.focus()}
document.addEventListener('click',openAnnotation,true);document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if(e.target instanceof Element&&e.target.closest(selector))openAnnotation(e)}},true);
document.addEventListener('pointerdown',e=>{if(!tip||!e.composedPath().includes(tip))hideTip()},{passive:true});document.addEventListener('pointerleave',()=>{if(!tipPinned)hideTip()});document.addEventListener('scroll',e=>{if(!tip||!e.composedPath().includes(tip))hideTip()},{capture:true,passive:true});window.addEventListener('resize',()=>hideTip());document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tip){const pinned=tipPinned;hideTip(pinned);if(pinned){e.preventDefault();e.stopPropagation()}}});

 // Explicit extension-world commands, never page messages or DOM events.
 globalThis.__parenoDailyControl=async mode=>{
  if(!['once','paused','auto'].includes(mode))throw Error('Unsupported reading action');
  pageMode=mode;
  try{await configure()}catch{enabled=false;clear();publish('configuration-error')}
  return globalThis.__parenoDailyStatus;
 };
 api.onChanged.addListener((changes,area)=>{if(area==='local'&&(['parenoDailySites','languagePrefs','readingPrefs','parenoDailyBilingualV1'].some(k=>k in changes)||Object.keys(changes).some(k=>k.startsWith(feedbackPrefix))))configure().catch(()=>{enabled=false;clear();publish('configuration-error')})});
 configure().catch(()=>{enabled=false;clear();publish('configuration-error')});
})();
