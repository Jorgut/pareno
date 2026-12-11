// Self-contained function: serialized by scripting.executeScript.
export function applyReading(mode,entries=[],limit=30){
 const attr='data-pareno-reading-v05';
 if(!['original','adaptive'].includes(mode))throw Error('Unsupported reading mode');
 for(const node of document.querySelectorAll('span['+attr+']'))node.remove();
 if(mode==='original')return {count:0};
 const excluded='script,style,noscript,template,textarea,input,select,button,a,code,pre,svg,math,[contenteditable],[role="textbox"],[hidden],[aria-hidden="true"],[inert],['+attr+']';
 const root=document.querySelector('article')||document.querySelector('main')||document.body;
 if(!root)return {count:0};
 const terms=entries.filter(e=>typeof e.term==='string'&&e.term.length>1&&e.term.length<=256&&typeof e.gloss==='string'&&e.gloss.length>0&&e.gloss.length<=1000&&e.term!==e.gloss).slice(0,500).sort((a,b)=>b.term.length-a.term.length);
 const visible=new WeakMap();
 function isVisible(p){if(visible.has(p))return visible.get(p);const style=getComputedStyle(p);const own=style.display!=='none'&&style.visibility!=='hidden'&&style.visibility!=='collapse'&&style.opacity!=='0'&&style.contentVisibility!=='hidden';const result=own&&(!p.parentElement||isVisible(p.parentElement));visible.set(p,result);return result}
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){const p=node.parentElement;if(!p||p.closest(excluded)||!node.data.trim()||node.data.length>20000||!isVisible(p))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}});
 const nodes=[];let chars=0;while(walker.nextNode()&&nodes.length<3000){const node=walker.currentNode;if(chars+node.data.length>60000)break;nodes.push(node);chars+=node.data.length}
 let count=0;const seen=new Set(),max=Math.floor(Math.min(100,Math.max(0,Number(limit)||0)));
 const word=/[\p{L}\p{N}\p{M}_]/u,unspaced=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
 const needsBoundary=ch=>word.test(ch)&&!unspaced.test(ch);
 const plans=[];
 for(const node of nodes){
  const raw=node.data,candidates=[];
  for(const row of terms){
   if(seen.has(row.term))continue;
   let from=0,idx;
   while((idx=raw.indexOf(row.term,from))!==-1){
    const end=idx+row.term.length;from=idx+1;
    const before=Array.from(raw.slice(Math.max(0,idx-2),idx)).at(-1)||'',after=String.fromCodePoint(raw.codePointAt(end)||0);
    const first=Array.from(row.term)[0],last=Array.from(row.term).at(-1);
    if(needsBoundary(first)&&word.test(before)||needsBoundary(last)&&word.test(after))continue;
    candidates.push({...row,idx,end});break;
   }
  }
  if(candidates.length)plans.push({node,candidates,selected:[]});
 }
 const ranked=plans.flatMap((p,i)=>p.candidates.map(c=>({...c,plan:i}))).sort((a,b)=>(b.priority||1)-(a.priority||1)||a.plan-b.plan||a.idx-b.idx||b.term.length-a.term.length);
 let chosen=0;for(const c of ranked){if(chosen>=max)break;const p=plans[c.plan];if(seen.has(c.term)||p.selected.some(x=>c.idx<x.end&&x.idx<c.end))continue;p.selected.push(c);seen.add(c.term);chosen++}
 for(const {node,selected} of plans){
  // Work right-to-left to preserve earlier offsets.
  for(const c of selected.sort((a,b)=>b.end-a.end)){
   const tail=node.splitText(c.end),mark=document.createElement('span');mark.setAttribute(attr,'1');mark.textContent=' ('+c.gloss+')';mark.lang=c.support||'';mark.dir='auto';mark.style.cssText='font-size:.78em;color:inherit;opacity:.82;font-weight:normal;';tail.parentNode.insertBefore(mark,tail);count++;
  }
 }
 return {count};
}
export function readingEntries(dictionary,target,support,known,hash){
 if(target===support)return [];
 const groups=new Map();
 for(const r of dictionary.entries){if(r.lang!==target)continue;const key=r.term;const list=groups.get(key)||[];list.push(r);groups.set(key,list)}
 const out=[];
 for(const [term,rows] of groups){if(rows.length!==1)continue;const r=rows[0];if(!r.glosses?.[support])continue;const feedback=known.find(k=>k.locale===target&&k.source===dictionary.id&&k.version===dictionary.version&&k.digest===hash&&k.id===r.senseId);if(feedback?.state==='known')continue;out.push({term,gloss:r.glosses[support],support,state:feedback?.state??null,ref:{locale:target,source:dictionary.id,version:dictionary.version,digest:hash,id:r.senseId}})}
 return out;
}
