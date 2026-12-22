// D06.2: research-only multi-source grade evidence, never a proficiency estimate.
// Caller must separately verify source integrity and licensing before ingestion.
const LEVELS=['A1','A2','B1','B2','C1','C2'];
const SOURCES=Object.freeze({
 'cefr-j':Object.freeze({version:'1.6',digest:'c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a',levels:LEVELS.slice(0,4)}),
 'octanove':Object.freeze({version:'1.0',digest:'3a0505e98c9a6ef92be32466e43de4b7f14683d0',levels:LEVELS.slice(4)})
});
const normalize=s=>typeof s==='string'?s.normalize('NFC').trim().toLowerCase():'';
export function createGradeEvidenceRegistry(records){
 if(!Array.isArray(records)||records.length>50000)throw Error('Invalid evidence inventory');
 const index=new Map();
 for(const row of records){
  const spec=Object.hasOwn(SOURCES,row?.source)?SOURCES[row.source]:null;
  const term=normalize(row?.term);
  if(!spec||row.version!==spec.version||row.digest!==spec.digest||!term||term.length>256||typeof row.pos!=='string'||!row.pos.trim()||row.pos.length>128||!spec.levels.includes(row.level))throw Error('Invalid source grade evidence');
  const record=Object.freeze({term,pos:row.pos.trim(),level:row.level,source:row.source,version:row.version,digest:row.digest});
  const group=index.get(term)||new Map();
  group.set(JSON.stringify([record.source,record.pos,record.level]),record);index.set(term,group);
 }
 return Object.freeze({
  lookup(term){
   const key=normalize(term);
   if(!key||key.length>256)throw Error('Invalid lookup term');
   const evidence=[...(index.get(key)?.values()||[])].sort((a,b)=>LEVELS.indexOf(a.level)-LEVELS.indexOf(b.level)||a.source.localeCompare(b.source)||a.pos.localeCompare(b.pos));
   const levels=[...new Set(evidence.map(r=>r.level))];
   const grade=levels.length===1?levels[0]:null;
   return {term:key,status:grade?'consistent':levels.length?'conflict':'unknown',grade,levels,evidence,gradeScope:grade?'headword-only':'unknown',proficiency:null,annotationApproved:false,distributionApproved:false};
  },
  stats(){return {headwords:index.size}}
 });
}
