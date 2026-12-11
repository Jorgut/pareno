// PARENO V0.15 context *evidence display*, not word-sense disambiguation.
// The only matching signals are explicit, source-supplied cues. Never derive cues
// from definitions or choose a sense from a language model.
const normalize=value=>String(value??'').normalize('NFC').toLocaleLowerCase('und');
const isWordCharacter=char=>!!char&&/[\p{L}\p{N}]/u.test(char);
export function hasExplicitCue(context,cue){
 if(typeof context!=='string'||typeof cue!=='string'||!cue.trim())return false;
 const hay=normalize(context),needle=normalize(cue.trim());
 if(needle.length>64||hay.length>4000)return false;
 let at=hay.indexOf(needle);
 const hasHan=/\p{Script=Han}/u.test(needle);
 if(hasHan&&[...needle].length<2)return false;
 while(at>=0){
  if(hasHan||(!isWordCharacter(hay[at-1])&&!isWordCharacter(hay[at+needle.length])))return true;
  at=hay.indexOf(needle,at+1);
 }
 return false;
}
export function assessSenseEvidence(hits,context,term){
 const abstain=(reason,candidates=[])=>({status:'abstained',reason,suggestedSenseId:null,candidates});
 if(!Array.isArray(hits)||hits.length<2)return abstain('More than one candidate sense is required');
 if(typeof context!=='string'||!context.trim()||context.length>4000||
    typeof term!=='string'||!term.trim()||term.length>100)return abstain('No bounded selected-paragraph context');
 if(!hasExplicitCue(context,term))return abstain('Selected form not present in this paragraph');
 const candidates=hits.map(hit=>{
  const cues=Array.isArray(hit.contextCues)?hit.contextCues:[];
  const matched=[...new Set(cues.filter(cue=>cue!==term&&hasExplicitCue(context,cue)))];
  return {senseId:hit.senseId,matchedCues:matched,score:matched.length};
 });
 // No basis for a probability: all scores count explicit source cues only.
 const strongest=[...candidates].sort((a,b)=>b.score-a.score);
 if(strongest[0].score<2)return abstain('Insufficient independent source cues',candidates);
 if(strongest[1].score!==0)return abstain('Conflicting or shared contextual cues',candidates);
 if(strongest.filter(x=>x.score>=2).length!==1)return abstain('Ambiguous source cues',candidates);
 return {status:'evidence-present',reason:'At least two distinct source-provided cues; not a verified meaning',
  suggestedSenseId:strongest[0].senseId,candidates};
}
