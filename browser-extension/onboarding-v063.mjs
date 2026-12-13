// Local first-use guide; completion records acknowledgement, never permissions or capability.
export const GUIDE_KEY='parenoOnboardingV063';
export const RESOURCE_KEYS=['parenoDailyBilingualV1','parenoDailyGradesV1','parenoDailyAdvancedGradesV1','parenoDailyMorphologyV1'];
const pins=[
 ['parenoDailyBilingualV1','digest','5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed',10000],
 ['parenoDailyGradesV1','digest','500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9',7801],
 ['parenoDailyAdvancedGradesV1','sourceSHA256','18c33a407f2f89f7b8de9671c6d45fe3ea0bce45e7d2d7dcaab48d73e0f7b380',2096],
 ['parenoDailyMorphologyV1','sourceSHA256','20a191cefdc7cad6fa74b00f49d6f658684f17b14541aae372e5a3d5a8c15c67',null]
];
export function guideAcknowledged(data){return data?.[GUIDE_KEY]?.schema===1&&data[GUIDE_KEY].acknowledged===true}
export function guideStatus(data,glossaryCount){
 const resources=pins.map(([key,field,digest,count])=>{const p=data[key],valid=p?.schema===1&&p[field]===digest&&Array.isArray(p.entries)&&(count===null?p.entries.length<=11702:p.entries.length===count);return {key,state:valid?'installed':p==null?'optional':'check-resource',count:valid?p.entries.length:0}});
 const lang=data.languagePrefs??{target:'en',support:'zh-Hans'};
 return {acknowledged:guideAcknowledged(data),bundledCount:Number.isSafeInteger(glossaryCount)&&glossaryCount>0?glossaryCount:0,readingPair:lang.target==='en'&&lang.support==='zh-Hans',resources};
}
export async function acknowledgeGuide(storage,consent){if(consent!==true)throw Error('Explicit acknowledgement required');await storage.set({[GUIDE_KEY]:{schema:1,acknowledged:true}})}
export function bindGuide(root,{storage,onChanged,loadGlossary,openPanel}){
 const el=id=>root.getElementById(id),guide=el('first-use-guide'),status=el('guide-status');let seq=0,expanded=!!(root.getElementById('resource-guide')&&root.defaultView?.location.hash==='#resource-guide');
 const refresh=async()=>{const i=++seq,data=await storage.get([GUIDE_KEY,...RESOURCE_KEYS,'languagePrefs']),glossary=await loadGlossary();if(i!==seq)return;const g=guideStatus(data,glossary?.entries?.length);guide.hidden=g.acknowledged&&!expanded;
  el('guide-coverage').textContent=g.bundledCount?g.bundledCount+' bundled reading entries available.':'Bundled vocabulary unavailable.';
  el('guide-pair').textContent=g.readingPair?'English → Simplified Chinese reading assistance.':'Current language pair uses limited manual sample lookup. Select English → Simplified Chinese for the daily reading pilot.';
  for(const [i,r] of g.resources.entries()){const n=el('guide-resource-'+i);if(n)n.textContent=r.state==='installed'?'Installed locally':r.state==='check-resource'?'Check installed resource':'Optional · not installed'}
 };
 const safe=()=>refresh().catch(()=>{status.textContent='Could not check local resources. Reopen the panel.'});
 el('guide-dismiss').onclick=async()=>{try{expanded=false;await acknowledgeGuide(storage,true);await refresh()}catch(e){status.textContent=e.message}};
 el('guide-reopen').onclick=()=>{expanded=true;guide.hidden=false;guide.scrollIntoView({block:'start'})};
 for(const b of root.querySelectorAll('[data-guide-destination]'))b.onclick=()=>openPanel(b.dataset.guideDestination);
 root.defaultView?.addEventListener('hashchange',()=>{if(root.getElementById('resource-guide')&&root.defaultView.location.hash==='#resource-guide'){expanded=true;safe()}});
 onChanged?.addListener((changes,area)=>{if(area==='local'&&[GUIDE_KEY,...RESOURCE_KEYS,'languagePrefs'].some(k=>k in changes))safe()});safe();
}
