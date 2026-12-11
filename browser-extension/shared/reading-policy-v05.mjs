// Reading preference is not a proficiency assessment.
export const LEVELS=Object.freeze(['A1','A2','B1','B2','C1','C2']);
export function readingPreference(v={schema:1,level:'unset',density:30,unknownGrades:true}){
 if(v.schema!==1||!['unset',...LEVELS].includes(v.level)||![10,30,60].includes(v.density)||typeof v.unknownGrades!=='boolean')throw Error('Invalid reading preference');
 return {schema:1,level:v.level,density:v.density,unknownGrades:v.unknownGrades};
}
const fields=['locale','source','version','digest','id'];
const key=r=>r&&fields.every(k=>typeof r[k]==='string'&&r[k].length)&&/^[a-f0-9]{64}$/.test(r.digest)?JSON.stringify(fields.map(k=>r[k])):null;
export function prioritizeReading(entries,preference,grades=[]){
 const p=readingPreference(preference),index=new Map();
 for(const g of grades){const k=key(g?.ref);if(!k||g.reviewStatus!=='verified'||!LEVELS.includes(g.level)||!g.source||!g.version||!/^[a-f0-9]{64}$/.test(g.digest))continue;const prev=index.get(k);index.set(k,prev===undefined?g.level:prev===g.level?prev:null)}
 const out=[];
 for(const e of entries){if(e.state==='known')continue;const grade=index.get(key(e.ref))||null,explicit=['unfamiliar','unsure'].includes(e.state);if(!explicit&&p.level!=='unset'&&grade&&LEVELS.indexOf(grade)<=LEVELS.indexOf(p.level))continue;if(!explicit&&!grade&&!p.unknownGrades)continue;out.push({...e,grade,priority:e.state==='unfamiliar'?3:e.state==='unsure'?2:1})}
 return out.sort((a,b)=>b.priority-a.priority||a.term.localeCompare(b.term));
}
