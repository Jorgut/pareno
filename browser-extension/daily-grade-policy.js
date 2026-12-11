// CEFR-J headword-level evidence, never a sense-level assessment.
globalThis.__parenoGradePolicy=(()=>{
 const levels=['A1','A2','B1','B2','C1','C2'],digest='500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9';
 function index(pack){const map=new Map();if(pack?.schema!==1||pack.digest!==digest||pack.entries?.length!==7801)return map;
 for(const e of pack.entries){if(typeof e.term!=='string'||!levels.slice(0,4).includes(e.level))continue;const term=e.term.normalize('NFC').toLowerCase(),prev=map.get(term);map.set(term,prev===undefined?e.level:prev===e.level?prev:null)}return map}
 function grade(row,map){return map.get(row.term)??null}
 function eligible(row,map,preference,state){if(state==='known')return false;if(state==='unfamiliar'||state==='unsure')return true;
 // A domain term can be hard even when its component words are basic.
 if(row.domain)return preference.unknownGrades!==false;
 const level=grade(row,map);if(!level)return preference.unknownGrades!==false;
 return !levels.includes(preference.level)||levels.indexOf(level)>levels.indexOf(preference.level)}
 return Object.freeze({index,grade,eligible,digest})
})();
