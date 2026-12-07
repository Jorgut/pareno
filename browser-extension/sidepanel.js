import {lookup,localeOptions} from './lookup.mjs';
const el=id=>document.getElementById(id);
for(const id of ['target','support'])for(const lang of localeOptions){const o=document.createElement('option');o.value=lang;o.textContent=lang;el(id).append(o)}
el('target').value='en';el('support').value='zh-Hans';
async function refresh(){const {selections=[],languagePrefs}=await chrome.storage.local.get(['selections','languagePrefs']);if(languagePrefs)for(const k of ['target','support'])if(localeOptions.includes(languagePrefs[k]))el(k).value=languagePrefs[k];el('items').replaceChildren(...selections.map(s=>{const li=document.createElement('li');li.textContent=s;return li}))}
const ready=fetch(chrome.runtime.getURL('dictionary.json')).then(r=>r.json());
ready.catch(()=>{el('results').textContent='Local resource unavailable.'});
el('lookup').onclick=async()=>{try{const d=await ready;const rows=lookup(d,el('term').value,el('target').value,el('support').value);el('results').replaceChildren();for(const row of rows){const p=document.createElement('p');p.dir='auto';p.textContent=[row.gloss,row.definition].filter(Boolean).join(' · ');el('results').append(p)}if(!rows.length)el('results').textContent='No exact entry in the local demo dictionary.'}catch{el('results').textContent='Local resource unavailable.'}};
for(const k of ['target','support'])el(k).onchange=()=>chrome.storage.local.set({languagePrefs:{target:el('target').value,support:el('support').value}}).catch(()=>{el('results').textContent='Preferences not saved.'});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.selections||changes.languagePrefs))refresh().catch(()=>{})});refresh().catch(()=>{el('results').textContent='Storage unavailable.'});
