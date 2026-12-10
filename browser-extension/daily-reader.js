// Classic content script. The build prepends the original editorial glossary.
(()=>{if(globalThis.__parenoDailyReader)return;globalThis.__parenoDailyReader=true;
const attr='data-pareno-daily-v051',selector='span['+attr+']',excluded='script,style,noscript,template,input,textarea,select,button,a,code,pre,svg,math,[contenteditable],[role="textbox"],[hidden],[aria-hidden="true"],[inert],nav,aside,header,footer,['+attr+']';
let observer,timer,enabled=false,epoch=0,terms=[],limit=30;
const api=globalThis.chrome?.storage;if(!api)return;
function clear(){observer?.disconnect();for(const mark of document.querySelectorAll(selector))mark.remove()}
function scan(){if(!enabled)return;observer?.disconnect();try{
 const root=document.querySelector('[data-testid="twitterArticleRichTextView"]')||document.querySelector('[data-testid="twitterArticleReadView"]')||document.querySelector('article')||document.querySelector('main');if(!root)return;
 const existing=[...root.querySelectorAll(selector)],seen=new Set(existing.map(x=>x.getAttribute(attr)));let left=limit-existing.length;if(left<=0)return;
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){const p=n.parentElement;if(!p||p.closest(excluded)||!n.data.trim()||n.data.length>20000)return NodeFilter.FILTER_REJECT;for(let e=p;e;e=e.parentElement){const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0')return NodeFilter.FILTER_REJECT}return NodeFilter.FILTER_ACCEPT}});
 const nodes=[];let chars=0;while(walk.nextNode()&&nodes.length<2000){const n=walk.currentNode;if(chars+n.length>50000)break;chars+=n.length;nodes.push(n)}
 const word=/[\p{L}\p{N}\p{M}_]/u;
 for(const node of nodes){if(left<=0)break;const raw=node.data,lower=raw.toLowerCase(),matches=[];if(lower.length!==raw.length)continue;
 for(const row of terms){if(seen.has(row.term))continue;let at=-1;while((at=lower.indexOf(row.term,at+1))>=0){const end=at+row.term.length;if(word.test(raw[at-1]||'')||word.test(raw[end]||''))continue;matches.push({...row,at,end});break}}
 matches.sort((a,b)=>a.at-b.at||b.term.length-a.term.length);let end=-1;const selected=[];for(const m of matches){if(left<=0)break;if(m.at<end||seen.has(m.term))continue;seen.add(m.term);selected.push(m);end=m.end;left--}
 for(const m of selected.reverse()){const tail=node.splitText(m.end),span=document.createElement('span');span.setAttribute(attr,m.term);span.lang='zh-Hans';span.dir='auto';span.textContent='（'+m.gloss+'）';span.title='PARENO · editorial glossary, possible meanings';span.style.cssText='font-size:.76em;opacity:.82;font-weight:normal;color:inherit;';tail.parentNode.insertBefore(span,tail)}
 }
 }finally{if(enabled)observer?.observe(document.body||document.documentElement,{childList:true,subtree:true,characterData:true})}}
 function schedule(){clearTimeout(timer);timer=setTimeout(scan,250)}
 async function configure(){const generation=++epoch;const s=await api.local.get(['parenoDailySites','languagePrefs','readingPrefs']);if(generation!==epoch)return;clearTimeout(timer);clear();enabled=Array.isArray(s.parenoDailySites)&&s.parenoDailySites.includes(location.origin)&&(s.languagePrefs?.target??'en')==='en'&&(s.languagePrefs?.support??'zh-Hans')==='zh-Hans'&&s.readingPrefs?.unknownGrades!==false;if(!enabled)return;limit=[10,30,60].includes(s.readingPrefs?.density)?s.readingPrefs.density:30;terms=globalThis.__parenoDailyGlossary.entries;observer=new MutationObserver(schedule);scan()}
 api.onChanged.addListener((changes,area)=>{if(area==='local'&&['parenoDailySites','languagePrefs','readingPrefs'].some(k=>k in changes))configure().catch(()=>{enabled=false;clear()})});
 configure().catch(()=>{enabled=false;clear()});
})();
