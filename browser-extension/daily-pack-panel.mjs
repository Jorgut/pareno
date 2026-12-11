import {CSV_BYTES,convertDailyCSV} from './daily-csv-import.mjs';
import {PACK_BYTES,installDailyPack,removeDailyPack,dailyPackStatus} from './daily-bilingual-pack.mjs';
export function bindDailyPack(root,storage,serial){const el=id=>root.querySelector('#'+id),status=el('daily-pack-status');
 async function refresh(){const count=await dailyPackStatus(storage);status.textContent=count?'10,000 bilingual candidate entries installed locally.':'Original 177-entry glossary only.'}
 const run=fn=>serial(async()=>{el('daily-pack-install').disabled=el('daily-pack-remove').disabled=el('daily-pack-file').disabled=true;try{await fn();await refresh()}catch(e){status.textContent=e.message}finally{el('daily-pack-install').disabled=el('daily-pack-remove').disabled=el('daily-pack-file').disabled=false}});
 el('daily-pack-install').onclick=()=>run(async()=>{const f=el('daily-pack-file').files?.[0];if(!f||![PACK_BYTES,CSV_BYTES].includes(f.size))throw Error('Select the pinned ecdict.csv or audited candidate.json.');status.textContent='Reading selected local file…';const bytes=new Uint8Array(await f.arrayBuffer()),candidate=f.size===CSV_BYTES?await convertDailyCSV(bytes,message=>{status.textContent=message}):bytes;await installDailyPack(storage,candidate,true);el('daily-pack-file').value=''});
 el('daily-pack-remove').onclick=()=>run(()=>removeDailyPack(storage,true));refresh().catch(e=>{status.textContent=e.message});
}
