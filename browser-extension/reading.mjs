// Self-contained function: serialized by scripting.executeScript, no external closures.
export function applyReading(mode,entries=[],limit=30){
 const attr='data-pareno-reading-v05';
 // Remove only our added nodes; never replace original text or site elements.
 for(const node of document.querySelectorAll('span['+attr+']'))node.remove();
 if(mode==='original')return {count:0};
 if(mode!=='adaptive')throw Error('Unsupported reading mode');
 const excluded='script,style,noscript,template,textarea,input,select,button,a,code,pre,svg,math,[contenteditable],[role="textbox"],[hidden],[aria-hidden="true"],['+attr+']';
 const root=document.querySelector('article')||document.querySelector('main')||document.body;
 if(!root)return {count:0};
 const terms=entries.filter(e=>typeof e.term==='string'&&e.term.length>1&&typeof e.gloss==='string'&&e.gloss.length>0&&e.term!==e.gloss).slice(0,500).sort((a,b)=>b.term.length-a.term.length);
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){const p=node.parentElement;if(!p||p.closest(excluded)||!node.data.trim()||node.data.length>20000)return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}});
 const nodes=[];while(walker.nextNode()&&nodes.length<3000)nodes.push(walker.currentNode);
 let count=0;const seen=new Set(),max=Math.min(100,Math.max(0,Number(limit)||0));
 for(const node of nodes){
  if(count>=max)break;
  const raw=node.data;let best=null;
  for(const row of terms){
   if(seen.has(row.term))continue;
   const idx=raw.indexOf(row.term);if(idx<0)continue;
   const word=/[A-Za-z0-9_]/;if(word.test(row.term[0])&&idx>0&&word.test(raw[idx-1]))continue;
   if(word.test(row.term.at(-1))&&idx+row.term.length<raw.length&&word.test(raw[idx+row.term.length]))continue;
   if(!best||idx<best.idx)best={...row,idx};
  }
  if(!best)continue;
  // Split the text node at the match end, then insert a separate removable gloss.
  const tail=node.splitText(best.idx+best.term.length);
  const mark=document.createElement('span');mark.setAttribute(attr,'1');mark.textContent=' ('+best.gloss+')';mark.lang=best.support||'';mark.dir='auto';mark.style.cssText='font-size:.78em;color:inherit;opacity:.82;font-weight:normal;';tail.parentNode.insertBefore(mark,tail);
  seen.add(best.term);count++;
 }
 return {count};
}
export function readingEntries(dictionary,target,support,known,hash){
 if(target===support)return [];
 const groups=new Map();
 for(const r of dictionary.entries){if(r.lang!==target||!r.glosses?.[support])continue;const key=r.term;const list=groups.get(key)||[];list.push(r);groups.set(key,list)}
 const out=[];
 for(const [term,rows] of groups){if(rows.length!==1)continue;const r=rows[0];if(known.some(k=>k.locale===target&&k.source===dictionary.id&&k.version===dictionary.version&&k.digest===hash&&k.id===r.senseId&&k.state==='known'))continue;out.push({term,gloss:r.glosses[support],support})}
 return out;
}
