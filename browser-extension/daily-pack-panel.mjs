import {PACK_BYTES,installDailyPack,removeDailyPack,dailyPackStatus} from './daily-bilingual-pack.mjs';
export function bindDailyPack(root,storage,serial){const el=id=>root.querySelector('#'+id),status=el('daily-pack-status');
 async function refresh(){const count=await dailyPackStatus(storage);status.textContent=count?'10,000 bilingual candidate entries installed locally.':'Original 177-entry glossary only.'}
 const run=fn=>serial(async()=>{el('daily-pack-install').disabled=el('daily-pack-remove').disabled=true;try{await fn();await refresh()}catch(e){status.textContent=e.message}finally{el('daily-pack-install').disabled=el('daily-pack-remove').disabled=false}});
 el('daily-pack-install').onclick=()=>run(async()=>{const f=el('daily-pack-file').files?.[0];if(!f||f.size!==PACK_BYTES)throw Error('Select the exact audited candidate.json.');await installDailyPack(storage,new Uint8Array(await f.arrayBuffer()),true);el('daily-pack-file').value=''});
 el('daily-pack-remove').onclick=()=>run(()=>removeDailyPack(storage,true));refresh().catch(e=>{status.textContent=e.message});
}
