// Research-only reading support policy. A reading preference is not a proficiency diagnosis.
const LEVELS=['A1','A2','B1','B2','C1','C2'];
export function readingSupport({preferredLevel='unset',grades=[],feedback='unsure',includeUngraded=true,exact=true}={}){
 if(preferredLevel!=='unset'&&!LEVELS.includes(preferredLevel))throw Error('Invalid reading preference');
 if(!['known','unfamiliar','unsure','familiar'].includes(feedback)||!Array.isArray(grades)||grades.length>128||typeof exact!=='boolean'||typeof includeUngraded!=='boolean')throw Error('Invalid reading evidence');
 const levels=[...new Set(grades.map(g=>g?.level).filter(l=>LEVELS.includes(l)))];
 const grade=exact&&grades.length>0&&grades.every(g=>LEVELS.includes(g?.level))&&levels.length===1?levels[0]:null;
 const result={preferredLevel,grade,gradeScope:grade?'headword-only':'unknown',proficiency:null};
 if(feedback==='known')return {...result,eligible:false,priority:0,reason:'user-known'};
 if(feedback==='unfamiliar')return {...result,eligible:true,priority:3,reason:'user-unfamiliar'};
 if(!grade)return {...result,eligible:includeUngraded,priority:includeUngraded?1:0,reason:'ungraded'};
 if(preferredLevel==='unset')return {...result,eligible:true,priority:1,reason:'no-preference'};
 const above=LEVELS.indexOf(grade)>LEVELS.indexOf(preferredLevel);
 return {...result,eligible:above,priority:above?2:0,reason:above?'above-preference':'within-preference'};
}
