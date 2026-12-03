// PARENO Language Layer v0.1: local, opt-in assistance; not a CEFR certification.
export const LEVELS = ['A1','A2','B1','B2','C1','C2'] as const;
export type Level = typeof LEVELS[number];
export type Skill = 'reading' | 'writing' | 'listening' | 'speaking';
export type WordState = 'known' | 'unfamiliar';
export type Observation = { id: string; session: string; skill: Skill; level: Level; kind: 'comprehension' | 'authentic-writing' | 'audio-comprehension' | 'spoken-task'; rubric: string; at: string };
export type Estimate = { level: Level; basis: 'self-report' | 'provisional'; evidenceCount: number; at: string; confidence?: 'low' | 'moderate' };
export type WordFeedback = { term: string; sense: string; state: WordState; at: string };
export interface LanguageProfile {
  schemaVersion: 1;
  targetLanguage: string;
  supportLanguage: string;
  enabled: boolean;
  assessmentConsent: boolean;
  persistConsent: boolean;
  correction: 'all' | 'major' | 'off';
  density: 'light' | 'adaptive' | 'high';
  manualReading: Level | null;
  accent: 'en' | 'en-GB' | 'en-US';
  audio: boolean;
  domains: string[];
  domainWords?: Record<string, WordFeedback>;
  estimates: Partial<Record<Skill, Estimate>>;
  evidence: Observation[];
  words: Record<string, WordFeedback>;
}
export function newLanguageProfile(): LanguageProfile {
  return {schemaVersion:1,targetLanguage:'en',supportLanguage:'zh',enabled:false,assessmentConsent:false,persistConsent:false,correction:'all',density:'adaptive',manualReading:null,accent:'en',audio:true,domains:[],estimates:{},evidence:[],words:{}};
}
const expectedKind: Record<Skill, Observation['kind']> = {reading:'comprehension',writing:'authentic-writing',listening:'audio-comprehension',speaking:'spoken-task'};
const validDate = (s: string) => typeof s === 'string' && Number.isFinite(Date.parse(s));
const validLevel = (s: unknown): s is Level => LEVELS.includes(s as Level);
export function recordObservation(p: LanguageProfile, o: Observation): LanguageProfile {
  if (!p.enabled || !p.assessmentConsent || !Object.hasOwn(expectedKind,o.skill) || expectedKind[o.skill]!==o.kind || !validLevel(o.level) || !validDate(o.at) || !o.id.trim() || !o.session.trim() || !o.rubric.trim() || p.evidence.some(x=>x.id===o.id || (x.skill===o.skill && x.session===o.session))) return p;
  // Only rubric-scored, modality-specific tasks may reach this boundary. Never use clicks or raw chat length.
  const evidence=[...p.evidence,o].slice(-200);
  const recent=evidence.filter(x=>x.skill===o.skill).slice(-3);
  const estimates={...p.estimates};
  if(recent.length===3 && recent.every(x=>x.level===o.level)){
    const previous=estimates[o.skill]?.level;
    // Limit adjustment to a single adjacent level at a time; all estimates remain provisional.
    const ix=LEVELS.indexOf(o.level);
    const start=previous?LEVELS.indexOf(previous):ix;
    const level=LEVELS[start+Math.sign(ix-start)]!;
    estimates[o.skill]={level,basis:'provisional',evidenceCount:recent.length,at:o.at,confidence:previous && previous===level ? 'moderate' : 'low'};
  }
  return {...p,evidence,estimates};
}
export function readingSupport(p: LanguageProfile): {level:Level; basis:'manual'|'self-report'|'provisional'|'default'} {
  if(p.manualReading) return {level:p.manualReading,basis:'manual'};
  const e=p.estimates.reading;
  return e?{level:e.level,basis:e.basis}:{level:'B1',basis:'default'};
}
export function wordKey(term:string,sense:string):string {
  return JSON.stringify([term.normalize('NFKC').trim().toLocaleLowerCase('en'),sense.normalize('NFKC').trim().toLocaleLowerCase('en')]);
}
export function recordWordFeedback(p:LanguageProfile, f:WordFeedback):LanguageProfile {
  if(!p.enabled || !f.term.trim() || !f.sense.trim() || !validDate(f.at) || !['known','unfamiliar'].includes(f.state)) return p;
  return {...p,words:{...p.words,[wordKey(f.term,f.sense)]:{...f}}};
}
export function shouldAnnotate(p:LanguageProfile, term:string,sense:string, candidateLevel:Level|null):boolean {
  if(!p.enabled) return false;
  const feedback=p.words[wordKey(term,sense)];
  if(feedback) return feedback.state==='unfamiliar';
  return candidateLevel!==null && LEVELS.indexOf(candidateLevel)>LEVELS.indexOf(readingSupport(p).level);
}
export function resetAssessment(p:LanguageProfile):LanguageProfile {
  return {...p,assessmentConsent:false,evidence:[],estimates:{}};
}
export function profileForPersistence(p:LanguageProfile):LanguageProfile|null {
  // Host still must implement secure local storage, deletion and explicit consent.
  if(!p.enabled || !p.persistConsent) return null;
  return p.assessmentConsent?p:{...p,evidence:[],estimates:{}};
}

export function setManualReading(p:LanguageProfile, level:Level|null):LanguageProfile{
  if(level!==null&&!validLevel(level)) throw new Error('Invalid reading level.');
  return {...p,manualReading:level};
}
export function reportConfidence(p:LanguageProfile, skill:Skill):'unknown'|'manual'|'low'|'moderate'{
  if(skill==='reading'&&p.manualReading) return 'manual';
  const estimate=p.estimates[skill];
  if(!estimate) return 'unknown';
  if(estimate.basis==='self-report') return 'low';
  const recent=p.evidence.filter(x=>x.skill===skill).slice(-3);
  if(recent.length!==3||recent.some(x=>x.level!==estimate.level)) return 'low';
  return estimate.confidence??'low';
}
const domainKey=(domain:string,term:string,sense:string)=>JSON.stringify([domain.trim().toLocaleLowerCase('en'),wordKey(term,sense)]);
export function recordDomainFeedback(p:LanguageProfile,domain:string,f:WordFeedback):LanguageProfile{
  if(!p.enabled||!domain.trim()||!f.term.trim()||!f.sense.trim()||!validDate(f.at)||!['known','unfamiliar'].includes(f.state))return p;
  return {...p,domainWords:{...p.domainWords,[domainKey(domain,f.term,f.sense)]:{...f}}};
}
export function domainWordFeedback(p:LanguageProfile,domain:string,term:string,sense:string):WordFeedback|undefined{
  return p.domainWords?.[domainKey(domain,term,sense)];
}
