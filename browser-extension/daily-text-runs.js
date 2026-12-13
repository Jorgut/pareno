// Bounded contiguous inline text runs. Never join separate blocks or excluded subtrees.
globalThis.__parenoTextRuns=(()=>{
 const inlineTags=new Set(['SPAN','B','STRONG','I','EM','U','S','SMALL','BIG','SUB','SUP','MARK','ABBR','CITE','DFN','TIME','VAR','BDI','BDO','WBR']);
 function inline(e){return inlineTags.has(e.tagName)&&['inline','contents'].includes(getComputedStyle(e).display)}
 function collect(root,{eligible,excluded,owned,maxNodes=2000,maxChars=50000,maxVisits=8000}){
  const runs=[];let parts=[],text='',nodes=0,chars=0,visits=0;
  const flush=()=>{if(text.trim())runs.push({text,parts});parts=[];text=''};
  // Iterator stack bounds work without materializing large sibling arrays.
  const stack=[{next:root.firstChild,boundary:false}];
  while(stack.length&&visits<maxVisits&&nodes<maxNodes&&chars<maxChars){
   const frame=stack[stack.length-1];if(!frame.next){stack.pop();if(frame.boundary)flush();continue}
   const node=frame.next;frame.next=node.nextSibling;visits++;
   if(node.nodeType===3){if(!eligible(node)||node.length>maxChars-chars){flush();continue}if(!node.length)continue;parts.push({node,start:text.length,end:text.length+node.length});text+=node.data;nodes++;chars+=node.length;continue}
   if(node.nodeType!==1)continue;
   if(owned(node))continue;
   if(node.matches(excluded)||node.tagName==='BR'||node.tagName==='HR'){flush();continue}
   const isInline=inline(node);
   if(!isInline)flush();
   if(stack.length>=80){flush();continue}
   stack.push({next:node.firstChild,boundary:!isInline});
  }
  flush();return {runs,nodes,chars};
 }
 const boundary=/[\p{L}\p{N}\p{M}_]/u;
 function phraseMatches(raw,rows){
  const lower=raw.toLowerCase();if(lower.length!==raw.length)return [];
  const hits=[];
  for(const row of rows){const pattern=row.term.split(/\s+/u).map(s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('\\s+');for(const match of lower.matchAll(new RegExp(pattern,'gu'))){const at=match.index,end=at+match[0].length;if(boundary.test(raw[at-1]||'')||boundary.test(raw[end]||''))continue;hits.push({...row,at,end})}}
  hits.sort((a,b)=>(b.end-b.at)-(a.end-a.at)||a.at-b.at||a.term.localeCompare(b.term));
  const full=[];for(const p of hits)if(!full.some(x=>p.at<x.end&&p.end>x.at))full.push(p);
  return full;
 }
 function locate(run,offset,end=false){const p=run.parts.find(p=>end?offset>p.start&&offset<=p.end:offset>=p.start&&offset<p.end);return p?{node:p.node,offset:offset-p.start}:null}
 function containingBlock(node,root){let e=node.parentElement;while(e&&e!==root&&inline(e))e=e.parentElement;return e&&root.contains(e)?e:root}
 return Object.freeze({collect,phraseMatches,locate,containingBlock})
})();
