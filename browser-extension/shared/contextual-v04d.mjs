// English context vs English dictionary text, not a multilingual WSD model.
// No persistence, network, automatic selection or calibrated probability.
const stop=new Set('a an and are as at be been being by for from had has have in into is it its of on or that the their them these they this to was were will with you your can could should would not than then there which who what when where'.split(' '));
const tokens=s=>new Set((String(s).normalize('NFC').toLowerCase().match(/[a-z]+/g)||[]).filter(w=>w.length>=3&&!stop.has(w)));
export function rankContext(senses,context,term=''){
 if(!Array.isArray(senses)||typeof context!=='string'||context.length>2000)throw Error('Invalid context');
 const ctx=tokens(context);for(const w of tokens(term))ctx.delete(w);
 const ranked=senses.map((sense,i)=>{
  const words=tokens([...(sense.definitions||[]),sense.gloss||''].join(' '));
  const evidence=[...ctx].filter(w=>words.has(w)).sort();
  return {sense,index:i,score:evidence.length,evidence};
 }).sort((a,b)=>b.score-a.score||a.index-b.index);
 const first=ranked[0],second=ranked[1];
 const usable=ctx.size>=2&&first?.score>=2&&first.score>(second?.score??0);
 return {ranked:usable?ranked:ranked.sort((a,b)=>a.index-b.index),grade:usable?'tentative lexical overlap':'abstain',probability:null,selected:null};
}
