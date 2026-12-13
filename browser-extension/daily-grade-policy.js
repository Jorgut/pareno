// Separate source evidence; never a sense-level or proficiency assessment.
globalThis.__parenoGradePolicy=(()=>{
 const levels=['A1','A2','B1','B2','C1','C2'],digest='500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9',advancedDigest='18c33a407f2f89f7b8de9671c6d45fe3ea0bce45e7d2d7dcaab48d73e0f7b380';
 function collect(entries,allowed){const map=new Map();for(const e of entries){if(typeof e.term!=='string'||!e.term.trim()||!allowed.includes(e.level))return new Map();const term=e.term.trim().normalize('NFC').toLowerCase(),prev=map.get(term);map.set(term,prev===undefined?e.level:prev===e.level?prev:null)}return map}
 function index(pack){if(pack?.schema!==1||pack.digest!==digest||pack.entries?.length!==7801||!Array.isArray(pack.entries))return new Map();return collect(pack.entries,levels.slice(0,4))}
 function advancedIndex(pack){if(pack?.schema!==1||pack.source!=='Octanove 1.0'||pack.sourceSHA256!==advancedDigest||pack.entries?.length!==2096||!Array.isArray(pack.entries))return new Map();return collect(pack.entries,levels.slice(4))}
 function combine(basic,advanced){const map=new Map(basic);for(const [term,level] of advanced){if(map.has(term))map.set(term,null);else map.set(term,level)}return map}
 function grade(row,map){return map.get(row.term)??null}
 function evidence(row,basic,advanced){const b=basic.has(row.term),a=advanced.has(row.term),bv=basic.get(row.term),av=advanced.get(row.term);if(b&&a)return {level:null,source:'Conflicting CEFR-J / Octanove evidence'};if(b)return {level:bv,source:bv?'CEFR-J 1.6 headword':'Conflicting CEFR-J evidence'};if(a)return {level:av,source:av?'Octanove 1.0 headword':'Conflicting Octanove evidence'};return {level:null,source:'Unverified level'}}
 function eligible(row,map,preference,state){if(state==='known')return false;if(state==='unfamiliar'||state==='unsure')return true;
 if(row.domain)return preference.unknownGrades!==false;
 const level=grade(row,map);if(!level)return preference.unknownGrades!==false;
 return !levels.includes(preference.level)||levels.indexOf(level)>levels.indexOf(preference.level)}
 return Object.freeze({index,advancedIndex,combine,grade,evidence,eligible,digest,advancedDigest})
})();
