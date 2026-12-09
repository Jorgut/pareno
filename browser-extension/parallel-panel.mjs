import {alignParallelText,parallelRows} from './shared/parallel-reading-v05.mjs';
export function bindParallelPanel(root,localeOptions){
 const el=id=>root.querySelector('#'+id);let aligned=null;
 for(const id of ['parallel-source','parallel-target'])for(const locale of localeOptions){const o=document.createElement('option');o.value=locale;o.textContent=locale;el(id).append(o)}
 el('parallel-source').value='en';el('parallel-target').value='zh-Hans';
 function invalidate(){aligned=null;el('parallel-confirm').checked=false;el('parallel-output').replaceChildren();el('parallel-mode').disabled=true;el('parallel-status').textContent='Review paragraph correspondence.'}
 function render(){
  const output=el('parallel-output');output.replaceChildren();if(!aligned)return;
  for(const row of parallelRows(aligned,el('parallel-mode').value)){
   const section=document.createElement('section');section.className='parallel-pair';
   const index=document.createElement('small');index.textContent='Paragraph '+row.id;section.append(index);
   for(const part of row.parts){const p=document.createElement('p');p.className='parallel-'+part.kind;p.lang=part.locale;p.dir='auto';p.textContent=part.text;section.append(p)}output.append(section)
  }
 }
 for(const id of ['parallel-original','parallel-translation','parallel-source','parallel-target'])el(id).addEventListener(id.includes('original')||id.includes('translation')?'input':'change',invalidate);
 el('parallel-confirm').addEventListener('change',()=>{if(!el('parallel-confirm').checked)invalidate()});
 el('parallel-preview').onclick=()=>{try{aligned=alignParallelText({original:el('parallel-original').value,translation:el('parallel-translation').value,sourceLocale:el('parallel-source').value,targetLocale:el('parallel-target').value,confirmed:el('parallel-confirm').checked});el('parallel-mode').disabled=false;el('parallel-mode').value='parallel';render();el('parallel-status').textContent=aligned.pairs.length+' aligned paragraphs · user-provided translation, not independently verified.'}catch(e){aligned=null;el('parallel-output').replaceChildren();el('parallel-mode').disabled=true;el('parallel-status').textContent=e.message}};
 el('parallel-mode').onchange=render;
 el('parallel-clear').onclick=()=>{el('parallel-original').value='';el('parallel-translation').value='';invalidate();el('parallel-status').textContent='Parallel text cleared.'};
}
