// D04.3 research-only context evidence. No inferred glosses or calibrated probability.
const tokenize=s=>s.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g)||[];
export function rankContextualSenses({text,start,end,rows,evidence,pos=null}){
 if(typeof text!=='string'||text.length>4096||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>text.length||!Array.isArray(rows)||rows.length>256||!Array.isArray(evidence)||evidence.length>256)throw Error('Invalid context input');
 const term=text.slice(start,end).toLowerCase();
 if(!/^[a-z]+(?:'[a-z]+)?$/.test(term)||/[a-z']/i.test(text[start-1]||'')||/[a-z']/i.test(text[end]||''))return {status:'invalid-span',selected:null};
 const left=tokenize(text.slice(0,start).split(/[.!?;\n]/).at(-1)).slice(-8);
 const right=tokenize(text.slice(end).split(/[.!?;\n]/)[0]).slice(0,8);
 const context=new Set([...left,...right]);
 const candidates=rows.filter(r=>r.source==='kaikki-zhwiktionary'&&r.kind==='extracted-sense'&&r.term===term&&typeof r.id==='string'&&Array.isArray(r.definitions)&&r.definitions.length);
 if(new Set(candidates.map(r=>r.id)).size!==candidates.length)throw Error('Duplicate sense identity');
 const scores=candidates.filter(r=>pos===null||r.pos===pos).map(row=>{
  const cues=new Set(evidence.filter(e=>e.term===term&&e.source===row.source&&e.id===row.id&&e.version===row.version&&e.digest===row.digest&&e.reviewed===true&&Array.isArray(e.cues)).flatMap(e=>e.cues).filter(c=>typeof c==='string'&&/^[a-z]+$/.test(c)&&c!==term));
  const matched=[...cues].filter(c=>context.has(c)).sort();
  return {row,score:matched.length,matched};
 }).sort((a,b)=>b.score-a.score||a.row.id.localeCompare(b.row.id));
 const top=scores[0],runner=scores[1];
 if(!top||top.score<2||(runner&&top.score-runner.score<2))return {status:'abstain',selected:null,scores:scores.map(({row,score})=>({id:row.id,score}))};
 return {status:'research-candidate',selected:top.row,matched:top.matched,score:top.score};
}
