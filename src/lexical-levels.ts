import { LEVELS, type Level, type LanguageProfile, readingSupport, wordKey, domainWordFeedback } from './language-profile.ts';

export type LexicalRow = { headword:string; pos:string; level:Level };
export type LexicalSource = { version:'1.5'|'1.6'; url:string; retrievedAt:string; attribution:string };
export type LexicalIndex = { source:LexicalSource; entries:Map<string,LexicalRow[]> };
const normalized=(s:string)=>s.normalize('NFKC').trim().toLocaleLowerCase('en');
const validLexicalLevels=['A1','A2','B1','B2'];

// RFC 4180-style parser: quoted commas, escaped quotes, CRLF, BOM and embedded newlines.
export function parseCsv(text:string):string[][]{
  if(text.length>5_000_000) throw new Error('CSV too large.');
  text=text.replace(/^\uFEFF/,'');
  const rows:string[][]=[];let row:string[]=[],field='',quoted=false,closed=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
    if(closed&&c!==','&&c!=='\n'&&c!=='\r')throw new Error('Unexpected character after quoted field.');
    if(c==='"'){if(field)throw new Error('Unexpected quote.');quoted=true;continue}
    if(c===','){row.push(field);field='';closed=false;continue}
    if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);rows.push(row);row=[];field='';closed=false;continue}
    field+=c;
  }
  if(quoted)throw new Error('Unclosed CSV quote.');
  if(row.length||field||closed){row.push(field);rows.push(row)}
  return rows.filter(r=>r.some(c=>c.trim()!==''));
}
export function buildLexicalIndex(csv:string,source:LexicalSource):LexicalIndex{
  if(!['1.5','1.6'].includes(source.version)||!source.attribution.trim()||!source.url.startsWith('https://')||!Number.isFinite(Date.parse(source.retrievedAt)))throw new Error('Missing lexical provenance.');
  const [header,...rows]=parseCsv(csv);
  if(!header)throw new Error('Empty wordlist.');
  const keys=header.map(normalized);
  const h=keys.indexOf('headword'),p=keys.indexOf('pos'),l=keys.indexOf('cefr');
  if([h,p,l].includes(-1))throw new Error('Expected headword,pos,CEFR columns (export the ALL worksheet).');
  const entries=new Map<string,LexicalRow[]>();
  for(const row of rows){
    const headword=row[h]?.trim(),pos=row[p]?.trim(),level=row[l]?.trim().toUpperCase() as Level;
    if(!headword||!pos||!validLexicalLevels.includes(level))throw new Error('Invalid CEFR-J row.');
    const entry={headword,pos,level};
    // Slash-separated spelling variants are explicitly listed in CEFR-J.
    for(const alias of new Set([headword,...headword.split('/')].map(normalized).filter(Boolean))){
      const found=entries.get(alias)??[];
      if(!found.some(r=>r.headword===headword&&r.pos===pos&&r.level===level))found.push(entry);
      entries.set(alias,found);
    }
  }
  if(!entries.size)throw new Error('Empty wordlist.');
  return {source,entries};
}
export function lookupLexicalLevel(index:LexicalIndex,lemma:string,pos?:string){
  const candidates=(index.entries.get(normalized(lemma))??[]).filter(x=>!pos||normalized(x.pos)===normalized(pos));
  const levels=[...new Set(candidates.map(x=>x.level))].sort((a,b)=>LEVELS.indexOf(a)-LEVELS.indexOf(b));
  return {candidates,levels,level:levels.length===1?levels[0]:null,status:levels.length===0?'unknown':levels.length===1?'matched':'ambiguous',source:index.source} as const;
}

export type AnnotationCandidate = { start:number; end:number; term:string; lemma:string; sense:string; pos?:string; domain?:string; gloss:string; importance?:'high'|'normal'; protected?:boolean };
export type AnnotationDecision = AnnotationCandidate & { level:Level|null; reason:'explicit'|'lexical'|'domain' };
const upper:Record<Level,number>={A1:12,A2:10,B1:6,B2:4,C1:2,C2:1};
// Input spans must come from an explicit context analysis. Never annotate code, quotes, links or citations.
export function selectAnnotations(text:string,candidates:AnnotationCandidate[],p:LanguageProfile,index:LexicalIndex|null):AnnotationDecision[]{
  if(!p.enabled)return [];
  const level=readingSupport(p).level;
  const words=text.match(/[\p{L}\p{N}]+/gu)?.length??0;
  const multiplier=p.density==='light'?.5:p.density==='high'?1.5:1;
  const budget=Math.ceil(words/100*upper[level]*multiplier);
  const scored:AnnotationDecision[]=[];
  for(const c of candidates){
    if(c.protected||!Number.isInteger(c.start)||!Number.isInteger(c.end)||c.start<0||c.end<=c.start||c.end>text.length||text.slice(c.start,c.end)!==c.term||!c.sense.trim()||!c.gloss.trim())continue;
    const domainFeedback=c.domain?domainWordFeedback(p,c.domain,c.lemma,c.sense):undefined;
    const feedback=domainFeedback??p.words[wordKey(c.lemma,c.sense)];
    if(feedback?.state==='known')continue;
    const lexical=index?lookupLexicalLevel(index,c.lemma,c.pos):null;
    const candidateLevel=lexical?.level??null;
    if(feedback?.state==='unfamiliar')scored.push({...c,level:candidateLevel,reason:'explicit'});
    else if(candidateLevel&&LEVELS.indexOf(candidateLevel)>LEVELS.indexOf(level))scored.push({...c,level:candidateLevel,reason:'lexical'});
    else if(c.domain&&c.importance==='high'&&candidateLevel===null)scored.push({...c,level:null,reason:'domain'});
  }
  const priority={explicit:3,domain:2,lexical:1};
  scored.sort((a,b)=>priority[b.reason]-priority[a.reason]||a.start-b.start||b.end-a.end);
  const chosen:AnnotationDecision[]=[];const seen=new Set<string>();
  for(const c of scored){
    if(chosen.length>=budget&&c.reason!=='explicit')continue;
    const key=JSON.stringify([c.domain??'',wordKey(c.lemma,c.sense)]);
    if(seen.has(key)||chosen.some(x=>x.start<c.end&&x.end>c.start))continue;
    chosen.push(c);seen.add(key);
  }
  return chosen.sort((a,b)=>a.start-b.start);
}
