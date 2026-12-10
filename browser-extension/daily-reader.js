// Classic content script. The build prepends the original editorial glossary.
(()=>{if(globalThis.__parenoDailyReader)return;globalThis.__parenoDailyReader=true;
const attr='data-pareno-daily-v051',selector='span['+attr+']',excluded='script,style,noscript,template,input,textarea,select,button,a,code,pre,svg,math,[contenteditable],[role="textbox"],[hidden],[aria-hidden="true"],[inert],nav,aside,header,footer,['+attr+']';
let observer,timer,enabled=false,epoch=0,terms=[],single=new Map(),phrases=[],limit=30,hoverTimer=null,tip=null,hoverNode=null,hoverTerm=null;
const api=globalThis.chrome?.storage;if(!api)return;
function hideTip(){clearTimeout(hoverTimer);tip?.remove();tip=null;hoverNode=null;hoverTerm=null}
function clear(){hideTip();observer?.disconnect();for(const mark of document.querySelectorAll(selector))mark.remove()}
function articleRoot(){return document.querySelector('[data-testid="twitterArticleRichTextView"]')||document.querySelector('[data-testid="twitterArticleReadView"]')||document.querySelector('article')||document.querySelector('main')}
function scan(){if(!enabled)return;observer?.disconnect();try{
 const root=articleRoot();if(!root)return;
 const existing=[...root.querySelectorAll(selector)],seen=new Set(existing.map(x=>x.getAttribute(attr)));let left=limit-existing.length;if(left<=0)return;
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){const p=n.parentElement;if(!p||p.closest(excluded)||!n.data.trim()||n.data.length>20000)return NodeFilter.FILTER_REJECT;for(let e=p;e;e=e.parentElement){const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0')return NodeFilter.FILTER_REJECT}return NodeFilter.FILTER_ACCEPT}});
 const nodes=[];let chars=0;while(walk.nextNode()&&nodes.length<2000){const n=walk.currentNode;if(chars+n.length>50000)break;chars+=n.length;nodes.push(n)}
 const word=/[\p{L}\p{N}\p{M}_]/u;
 for(const node of nodes){if(left<=0)break;const raw=node.data,lower=raw.toLowerCase(),matches=[];if(lower.length!==raw.length)continue;
 for(const match of lower.matchAll(/[a-z][a-z'-]{1,39}/g)){const row=single.get(match[0]);if(!row||seen.has(row.term))continue;const at=match.index,end=at+match[0].length;if(word.test(raw[at-1]||'')||word.test(raw[end]||''))continue;matches.push({...row,at,end})}
 for(const row of phrases){if(seen.has(row.term))continue;let at=-1;while((at=lower.indexOf(row.term,at+1))>=0){const end=at+row.term.length;if(word.test(raw[at-1]||'')||word.test(raw[end]||''))continue;matches.push({...row,at,end});break}}
 matches.sort((a,b)=>a.at-b.at||b.term.length-a.term.length);let end=-1;const selected=[];for(const m of matches){if(left<=0)break;if(m.at<end||seen.has(m.term))continue;seen.add(m.term);selected.push(m);end=m.end;left--}
 for(const m of selected.reverse()){const tail=node.splitText(m.end),span=document.createElement('span');span.setAttribute(attr,m.term);span.lang='zh-Hans';span.dir='auto';span.textContent='（'+m.gloss+'）';span.title='PARENO · '+m.term+' · '+m.gloss+' · '+(m.source==='ECDICT'?'ECDICT research resource':'original editorial draft')+' · possible meanings, not context-verified';span.style.cssText='font-size:.76em;opacity:.82;font-weight:normal;color:inherit;';tail.parentNode.insertBefore(span,tail)}
 }
 }finally{if(enabled)observer?.observe(document.body||document.documentElement,{childList:true,subtree:true,characterData:true})}}
 function schedule(){clearTimeout(timer);timer=setTimeout(scan,250)}
 async function configure(){const generation=++epoch;const s=await api.local.get(['parenoDailySites','languagePrefs','readingPrefs','parenoDailyBilingualV1']);if(generation!==epoch)return;clearTimeout(timer);clear();enabled=Array.isArray(s.parenoDailySites)&&s.parenoDailySites.includes(location.origin)&&(s.languagePrefs?.target??'en')==='en'&&(s.languagePrefs?.support??'zh-Hans')==='zh-Hans'&&s.readingPrefs?.unknownGrades!==false;if(!enabled)return;limit=[10,30,60].includes(s.readingPrefs?.density)?s.readingPrefs.density:30;const p=s.parenoDailyBilingualV1,merged=new Map();
 if(p?.schema===1&&p.digest==='5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed'&&p.entries?.length===10000)for(const e of p.entries){if(typeof e.term==='string'&&typeof e.gloss==='string'&&e.gloss.length<=320)merged.set(e.term,{term:e.term,gloss:e.gloss,source:'ECDICT'})}
 for(const e of globalThis.__parenoDailyGlossary.entries)merged.set(e.term,{...e,source:'editorial'});
 terms=[...merged.values()];single=new Map(terms.filter(e=>/^[a-z][a-z'-]{1,39}$/.test(e.term)).map(e=>[e.term,e]));phrases=terms.filter(e=>!single.has(e.term));observer=new MutationObserver(schedule);scan()}

// Hover uses the visible text node and exact local match. No wrapping of every word.
function wordAt(x,y,target){
 const root=articleRoot();if(!root||!(target instanceof Element)||!root.contains(target)||target.closest(excluded))return null;
 const caret=document.caretPositionFromPoint?.(x,y),range=caret?null:document.caretRangeFromPoint?.(x,y),node=caret?.offsetNode||range?.startContainer,offset=caret?.offset??range?.startOffset;
 if(!node||node.nodeType!==3||!node.parentElement||!root.contains(node.parentElement)||node.parentElement.closest(excluded)||!Number.isInteger(offset)||node.length>20000)return null;
 const raw=node.data;for(const m of raw.matchAll(/[a-zA-Z][a-zA-Z'-]{1,39}/g)){
  const at=m.index,end=at+m[0].length;if(offset<at||offset>end)continue;const term=m[0].toLowerCase(),row=single.get(term);if(!row)return null;
  const r=document.createRange();r.setStart(node,at);r.setEnd(node,end);const rect=[...r.getClientRects()].find(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);if(!rect)return null;return {node,row,rect};
 }return null;
}
function showTip(hit){
 if(!enabled||!hit.node.isConnected)return;tip?.remove();
 const host=document.createElement('div');host.setAttribute('data-pareno-hover-v051','');host.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;left:0;top:0;';
 const shadow=host.attachShadow({mode:'closed'}),panel=document.createElement('div');
 panel.setAttribute('role','tooltip');panel.style.cssText='background:#20201e;color:#faf9f5;max-width:min(300px,85vw);padding:10px 12px;border-radius:7px;box-shadow:0 4px 18px #0004;font:13px/1.5 system-ui;overflow-wrap:anywhere;white-space:normal;';
 const word=document.createElement('strong');word.textContent=hit.row.term;word.style.cssText='display:block;color:#e4cda0;font-size:14px;';
 const gloss=document.createElement('div');gloss.textContent=hit.row.gloss;gloss.lang='zh-Hans';
 const source=document.createElement('small');source.textContent=(hit.row.source==='ECDICT'?'ECDICT research':'PARENO editorial')+' · possible meanings';source.style.cssText='display:block;color:#c5c5c5;font-size:10px;margin-top:5px';
 panel.append(word,gloss,source);shadow.append(panel);document.documentElement.append(host);tip=host;
 const rect=panel.getBoundingClientRect();host.style.left=Math.max(8,Math.min(hit.rect.left,innerWidth-rect.width-8))+'px';host.style.top=Math.max(8,hit.rect.bottom+8+rect.height<innerHeight?hit.rect.bottom+8:hit.rect.top-rect.height-8)+'px';
}
document.addEventListener('pointermove',e=>{if(!enabled||e.pointerType==='touch'||e.buttons){hideTip();return}const hit=wordAt(e.clientX,e.clientY,e.target);if(!hit){hideTip();return}if(hoverNode===hit.node&&hoverTerm===hit.row.term)return;hideTip();hoverNode=hit.node;hoverTerm=hit.row.term;hoverTimer=setTimeout(()=>showTip(hit),350)}, {passive:true});
document.addEventListener('pointerdown',hideTip,{passive:true});document.addEventListener('pointerleave',hideTip);document.addEventListener('scroll',hideTip,{capture:true,passive:true});document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});

 api.onChanged.addListener((changes,area)=>{if(area==='local'&&['parenoDailySites','languagePrefs','readingPrefs','parenoDailyBilingualV1'].some(k=>k in changes))configure().catch(()=>{enabled=false;clear()})});
 configure().catch(()=>{enabled=false;clear()});
})();
