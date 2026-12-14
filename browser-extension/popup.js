import {bindGuide} from './onboarding-v063.mjs';
import {dailySite,setDailySite,readDailyStatus,dailyStatusText,controlDailyPage,diagnosticReport} from './daily-site.mjs';
import {readingPreference,prioritizeReading} from './shared/reading-policy-v05.mjs';
import {applyReading,readingEntries} from './reading.mjs';
import {lookup,localeOptions} from './lookup.mjs';
const el=id=>document.getElementById(id);
let current='',busy=false,dictionary,dictionaryHash,tabId=null,anchor=null;
for(const id of ['target','support'])for(const locale of localeOptions){const o=document.createElement('option');o.value=locale;o.textContent=locale;el(id).append(o)}
el('target').value='en';el('support').value='zh-Hans';
const ready=(async()=>{const raw=await (await fetch(chrome.runtime.getURL('dictionary.json'))).text();dictionary=JSON.parse(raw);dictionaryHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');const p=await chrome.storage.local.get(['languagePrefs','readingPrefs']);const rp=readingPreference(p.readingPrefs);el('level').value=rp.level;el('density').value=String(rp.density);el('unknown-grades').checked=rp.unknownGrades;if(p.languagePrefs){for(const k of ['target','support'])if(localeOptions.includes(p.languagePrefs[k]))el(k).value=p.languagePrefs[k]}await refresh()})();
ready.catch(()=>el('status').textContent='Local resources unavailable.');
async function refresh(){const {selections=[]}=await chrome.storage.local.get('selections');el('items').replaceChildren(...selections.map(s=>{const li=document.createElement('li');li.textContent=s;return li}))}
function results(){return lookup(dictionary,current,el('target').value,el('support').value)}
function render(){el('selection').textContent=current;el('results').replaceChildren();if(!current)return;const rows=results();if(!rows.length){el('results').textContent='No exact entry in the local demo dictionary.';return}for(const r of rows){const d=document.createElement('div');d.className='sense';d.dir='auto';const s=document.createElement('strong');s.textContent=r.gloss??r.term;const p=document.createElement('p');p.textContent=r.definition;d.append(s,p);el('results').append(d)}}
async function action(fn){if(busy)return;busy=true;for(const id of ['read','float','save','clear','target','support','side','annotate','restore','density','level','unknown-grades'])el(id).disabled=true;try{await ready;await fn()}catch{el('status').textContent='Unavailable on this page or local operation failed.'}finally{busy=false;for(const id of ['read','float','clear','target','support','side','annotate','restore','density','level','unknown-grades'])el(id).disabled=false;el('save').disabled=!current}}
async function capture(){current='';tabId=null;anchor=null;render();const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.id)throw Error('No active tab');const [r]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>{const sel=window.getSelection();if(!sel||sel.isCollapsed||sel.rangeCount!==1)return '';const node=sel.getRangeAt(0).commonAncestorContainer;const p=node.nodeType===1?node:node.parentElement;const excluded='input,textarea,select,[contenteditable],[role="textbox"]';if(!p||p.closest(excluded)||p.querySelector(excluded))return '';const value=sel.toString().trim();const rect=sel.getRangeAt(0).getBoundingClientRect();return value.length<=256?{term:value,rect:{left:rect.left,bottom:rect.bottom,top:rect.top}}:null}});current=typeof r?.result?.term==='string'?r.result.term:'';anchor=r?.result?.rect??null;tabId=tab.id;render();el('status').textContent=current?'Selection captured locally.':'Select up to 256 characters of ordinary page text.'}
el('read').onclick=()=>action(capture);
for(const k of ['target','support'])el(k).onchange=()=>action(async()=>{await chrome.storage.local.set({languagePrefs:{target:el('target').value,support:el('support').value}});render()});
el('float').onclick=()=>action(async()=>{await capture();if(!current)return;await chrome.scripting.executeScript({target:{tabId},func:(term,rows,anchor)=>{document.getElementById('pareno-dev-overlay')?.remove();const host=document.createElement('div');host.id='pareno-dev-overlay';const shadow=host.attachShadow({mode:'closed'});const panel=document.createElement('section');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','PARENO local dictionary');panel.dir='auto';panel.style.cssText='position:fixed;top:16px;right:16px;width:min(340px,calc(100vw - 32px));max-height:70vh;overflow:auto;z-index:2147483647;background:#faf9f5;color:#24231f;border:1px solid #a69b85;border-radius:8px;padding:16px;font:14px system-ui;box-shadow:0 6px 24px #0003';const close=document.createElement('button');close.textContent='Close';close.onclick=()=>host.remove();const title=document.createElement('h2');title.textContent=term;const note=document.createElement('p');note.textContent='PARENO · local demo dictionary';panel.append(close,title,note);for(const r of rows){const p=document.createElement('p');p.textContent=[r.gloss,r.definition].filter(Boolean).join(' · ');panel.append(p)}if(!rows.length){const p=document.createElement('p');p.textContent='No exact entry in the local demo dictionary.';panel.append(p)}shadow.append(panel);document.documentElement.append(host);if(anchor&&[anchor.left,anchor.bottom,anchor.top].every(Number.isFinite)){panel.style.right='auto';panel.style.left=Math.max(8,Math.min(anchor.left,innerWidth-panel.offsetWidth-8))+'px';const below=anchor.bottom+8;panel.style.top=Math.max(8,below+panel.offsetHeight<=innerHeight?below:anchor.top-panel.offsetHeight-8)+'px'}close.focus();panel.addEventListener('keydown',e=>{if(e.key==='Escape')host.remove()})},args:[current,results(),anchor]});el('status').textContent='Local lookup displayed on page.'});
el('save').onclick=()=>action(async()=>{if(!current)return;const {selections=[]}=await chrome.storage.local.get('selections');await chrome.storage.local.set({selections:[...new Set([current,...selections])].slice(0,500)});current='';render();el('status').textContent='Saved locally.';await refresh()});
el('clear').onclick=()=>action(async()=>{await chrome.storage.local.remove('selections');el('status').textContent='Saved selections removed.';await refresh()});

el('side').onclick=()=>{if(!chrome.sidePanel?.open){el('status').textContent='Side panel unavailable in this browser.';return}chrome.windows.getCurrent().then(w=>chrome.sidePanel.open({windowId:w.id})).catch(()=>{el('status').textContent='Open the side panel from the browser menu.'})};

async function reading(mode){
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.id)throw Error('No tab');
 const pref=readPreference();await chrome.storage.local.set({readingPrefs:pref});
 // Clear legacy marks before using the shared daily reading engine.
 if(mode==='original'){
  await controlDailyPage(chrome,tab.id,'paused');
  await chrome.scripting.executeScript({target:{tabId:tab.id},func:applyReading,args:['original',[],0]});
  el('status').textContent='Original text restored. Reading paused in this document.';el('daily-status').textContent=el('status').textContent;return;
 }
 if(el('target').value==='en'&&el('support').value==='zh-Hans'){
  await chrome.scripting.executeScript({target:{tabId:tab.id},func:applyReading,args:['original',[],0]});
  const s=await controlDailyPage(chrome,tab.id,'once');el('status').textContent=dailyStatusText(s);el('daily-status').textContent=el('status').textContent;return;
 }
 const {parenoLearningV1}=await chrome.storage.local.get('parenoLearningV1');
 const entries=prioritizeReading(readingEntries(dictionary,el('target').value,el('support').value,parenoLearningV1?.items||[],dictionaryHash),pref).map(({term,gloss,support,priority})=>({term,gloss,support,priority}));
 const [r]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:applyReading,args:['adaptive',entries,pref.density]});el('status').textContent=(r?.result?.count??0)+' local sample annotations added for this language pair.';
}
el('annotate').onclick=()=>action(()=>reading('adaptive'));el('restore').onclick=()=>action(()=>reading('original'));

function readPreference(){return readingPreference({schema:1,level:el('level').value,density:Number(el('density').value),unknownGrades:el('unknown-grades').checked})}
for(const id of ['level','density','unknown-grades'])el(id).onchange=()=>action(async()=>{await chrome.storage.local.set({readingPrefs:readPreference()});el('status').textContent='Reading preferences saved locally.'});

let dailyTab,dailyOrigin,dailyBusy=false;
async function refreshDailyButtons(){if(!dailyOrigin)return;const {parenoDailySites=[]}=await chrome.storage.local.get('parenoDailySites');const granted=await chrome.permissions.contains({origins:[dailyOrigin.pattern]});const scripts=await chrome.scripting.getRegisteredContentScripts({ids:[dailyOrigin.id]});el('daily-on').disabled=dailyBusy;el('daily-off').disabled=dailyBusy||(!granted&&!scripts.length&&!parenoDailySites.includes(dailyOrigin.origin));el('daily-check').disabled=dailyBusy}
(async()=>{try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});dailyTab=tab.id;dailyOrigin=dailySite(tab.url);const {parenoDailySites=[]}=await chrome.storage.local.get('parenoDailySites');el('daily-site').textContent=dailyOrigin.origin;await refreshDailyButtons();await checkDaily()}catch{el('daily-site').textContent='Open a standard HTTPS article.'}})();
function dailyLock(){dailyBusy=true;for(const id of ['daily-on','daily-off','daily-check'])el(id).disabled=true}
async function dailyUnlock(){dailyBusy=false;try{await refreshDailyButtons()}catch{el('daily-on').disabled=false;el('daily-off').disabled=false;el('daily-check').disabled=false}}
el('daily-on').onclick=()=>{if(!dailyOrigin||dailyBusy)return;dailyLock();setDailySite(chrome,dailyOrigin,dailyTab,true).then(()=>controlDailyPage(chrome,dailyTab,'auto')).then(()=>checkDaily(true)).catch(e=>{el('daily-status').textContent=e.message}).finally(dailyUnlock)};
el('daily-off').onclick=()=>{if(!dailyOrigin||dailyBusy)return;dailyLock();controlDailyPage(chrome,dailyTab,'paused').catch(()=>{}).then(()=>setDailySite(chrome,dailyOrigin,dailyTab,false)).then(()=>{el('daily-status').textContent='Automatic reading disabled for this site.'}).catch(e=>{el('daily-status').textContent=e.message}).finally(dailyUnlock)};

async function checkDaily(retry=false){if(!dailyOrigin)return;el('daily-check').disabled=true;try{let s;for(let i=0;i<(retry?6:1);i++){s=await readDailyStatus(chrome,dailyOrigin,dailyTab);if(!['starting','script-unavailable'].includes(s.state))break;if(retry)await new Promise(r=>setTimeout(r,250))}el('daily-status').textContent=dailyStatusText(s);el('daily-report').value=JSON.stringify(diagnosticReport(s),null,2)}catch{el('daily-report').value='';el('daily-status').textContent='Unable to check this page. Reload the article and try again.'}finally{el('daily-check').disabled=dailyBusy}}
el('daily-check').onclick=()=>{if(!dailyBusy)checkDaily(true)};

for(const [id,route] of [['daily-dictionary','daily-dictionary'],['popup-learning','learning'],['popup-settings','settings']])el(id).onclick=()=>{chrome.tabs.create({url:chrome.runtime.getURL('sidepanel.html')+'#'+route}).catch(()=>{el('status').textContent='Open the reading panel from the browser menu.'})};

bindGuide(document,{storage:chrome.storage.local,onChanged:chrome.storage.onChanged,loadGlossary:async()=>{const r=await fetch(chrome.runtime.getURL('daily-glossary.json'));if(!r.ok)throw Error('Glossary unavailable');return r.json()},openPanel:route=>chrome.tabs.create({url:chrome.runtime.getURL('sidepanel.html')+'#'+route}).catch(()=>{el('guide-status').textContent='Open the Resources panel from the browser menu.'})});
