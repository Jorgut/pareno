// Explicit English inflection aliases; not a general lemmatizer.
globalThis.__parenoMorphology=(()=>{
 const groups={
 evaluate:['evaluates','evaluated','evaluating'],perceive:['perceives','perceived','perceiving'],
 persuade:['persuades','persuaded','persuading'],articulate:['articulates','articulated','articulating'],
 synthesize:['synthesizes','synthesized','synthesizing'],persist:['persists','persisted','persisting'],
 prioritize:['prioritizes','prioritized','prioritizing'],streamline:['streamlines','streamlined','streamlining'],
 consolidate:['consolidates','consolidated','consolidating'],differentiate:['differentiates','differentiated','differentiating'],
 assumption:['assumptions'],hypothesis:['hypotheses'],anecdote:['anecdotes'],counterargument:['counterarguments'],
 implication:['implications'],premise:['premises'],rationale:['rationales'],inference:['inferences'],
 deduction:['deductions'],contradiction:['contradictions'],interpretation:['interpretations'],
 perspective:['perspectives'],framework:['frameworks'],occupant:['occupants'],affordance:['affordances'],
 prototype:['prototypes'],constraint:['constraints'],repository:['repositories'],stakeholder:['stakeholders'],
 deliverable:['deliverables'],expenditure:['expenditures'],incentive:['incentives'],allocation:['allocations'],
 trajectory:['trajectories'],consequence:['consequences'],distinction:['distinctions'],measurement:['measurements'],
 assertion:['assertions'],narrative:['narratives'],critique:['critiques'],revision:['revisions'],
 metaphor:['metaphors'],threshold:['thresholds'],contingency:['contingencies'],jurisdiction:['jurisdictions'],
 subscription:['subscriptions'],benchmark:['benchmarks'],bottleneck:['bottlenecks'],
 annotation:['annotations'],adaptation:['adaptations'],corpus:['corpora'],typology:['typologies'],
 methodology:['methodologies'],variance:['variances'],regression:['regressions'],deployment:['deployments'],
 acquisition:['acquisitions'],valuation:['valuations'],perception:['perceptions'],disclosure:['disclosures'],
 counterexample:['counterexamples'],invariant:['invariants'],hitbox:['hitboxes']
 };
 const aliases=new Map();for(const [lemma,forms] of Object.entries(groups))for(const f of forms){if(aliases.has(f))throw Error('Duplicate alias');aliases.set(f,lemma)}
 const digest='20a191cefdc7cad6fa74b00f49d6f658684f17b14541aae372e5a3d5a8c15c67',word=/^[a-z][a-z'-]{1,39}$/;
 function index(pack){const out=new Map();if(pack?.schema!==1||pack.sourceSHA256!==digest||!Array.isArray(pack.entries)||pack.entries.length>11702)return out;for(const pair of pack.entries){if(!Array.isArray(pair)||pair.length!==2||!pair.every(x=>typeof x==='string'&&word.test(x))||pair[0]===pair[1]||out.has(pair[0]))return new Map();out.set(...pair)}return out}
 function resolve(surface,dictionary,imported=new Map()){const form=surface.toLowerCase(),exact=dictionary.get(form);if(exact)return exact;const editorial=aliases.get(form),external=imported.get(form);if(editorial&&external&&editorial!==external)return null;const lemma=editorial||external,base=lemma&&dictionary.get(lemma);return base?{...base,surface:form,morphology:editorial?'editorial-inflection-alias':'unimorph-research-alias'}:null}
 return Object.freeze({index,resolve,aliasCount:aliases.size})
})();
