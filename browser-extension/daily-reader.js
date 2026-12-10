// Classic content script. The build prepends the original editorial glossary.
(()=>{if(globalThis.__parenoDailyReader)return;globalThis.__parenoDailyReader=true;
const attr='data-pareno-daily-v051',selector='span['+attr+']',excluded='script,style,noscript,template,input,textarea,select,button,a,code,pre,svg,math,[contenteditable],[role="textbox"],[hidden],[aria-hidden="true"],[inert],nav,aside,header,footer,['+attr+']';
let observer,timer,enabled=false,epoch=0,terms=[],single=new Map(),phrases=[],limit=30;
const api=globalThis.chrome?.storage;if(!api)return;
function clear(){observer?.disconnect();for(const mark of document.querySelectorAll(selector))mark.remove()}
function scan(){if(!enabled)return;observer?.disconnect();try{
 const root=document.querySelector('[data-testid="twitterArticleRichTextView"]')||document.querySelector('[data-testid="twitterArticleReadView"]')||document.querySelector('article')||document.querySelector('main');if(!root)return;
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
 api.onChanged.addListener((changes,area)=>{if(area==='local'&&['parenoDailySites','languagePrefs','readingPrefs'].some(k=>k in changes))configure().catch(()=>{enabled=false;clear()})});
 configure().catch(()=>{enabled=false;clear()});
})();
