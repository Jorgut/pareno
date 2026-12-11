import {shardedCatalog,verifyPinnedManifest} from './shared/sharded-pins-v05.mjs';
import {shardedId,indexSelectedFiles} from './sharded-resource-adapters.mjs';
export function bindShardedPanel(root,{registry,serial,onChange}){
 const el=id=>root.querySelector('#'+id),catalog=shardedCatalog(),locale=el('shard-locale'),status=el('shard-status'),input=el('shard-files'),bar=el('shard-progress');
 for(const p of catalog){const o=document.createElement('option');o.value=p.locale;o.textContent=p.locale+' · '+p.count.toLocaleString()+' records';locale.append(o)}
 async function refresh(){const p=catalog.find(p=>p.locale===locale.value),installed=await registry.status(shardedId(p.locale));status.textContent=installed?'Installed · '+p.count+' records.':'Not installed · '+p.shards+' shards · '+(p.bytes/1000000).toFixed(2)+' MB.'}
 const run=fn=>serial(async()=>{for(const id of ['shard-locale','shard-files','shard-install','shard-remove'])el(id).disabled=true;try{await fn();await refresh()}catch(e){status.textContent=e.message}finally{bar.hidden=true;for(const id of ['shard-locale','shard-files','shard-install','shard-remove'])el(id).disabled=false}});
 locale.onchange=()=>{input.value='';refresh().catch(e=>{status.textContent=e.message})};
 el('shard-install').onclick=()=>run(async()=>{const selected=locale.value,map=indexSelectedFiles(input.files),file=map.get('manifest.json');if(file.size>2000000)throw Error('Manifest exceeds size limit');const bytes=new Uint8Array(await file.arrayBuffer()),m=await verifyPinnedManifest(selected,bytes);
 if(map.size!==m.shards.length+1||m.shards.some(s=>map.get(s.name)?.size!==s.bytes))throw Error('Missing, extra or incorrect-size shard.');
 bar.hidden=false;bar.max=m.count;bar.value=0;status.textContent='Verifying and indexing local shards. Keep this panel open.';
 await registry.installSharded(shardedId(selected),bytes,async name=>new Uint8Array(await map.get(name).arrayBuffer()),true,(done,total)=>{bar.value=done;status.textContent='Indexing '+Math.floor(done/total*100)+'%';});input.value='';onChange()});
 el('shard-remove').onclick=()=>run(async()=>{await registry.remove(shardedId(locale.value),true);onChange()});
 refresh().catch(e=>{status.textContent=e.message});
}
