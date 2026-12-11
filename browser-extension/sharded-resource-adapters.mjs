import {shardedCatalog,verifyPinnedManifest} from './shared/sharded-pins-v05.mjs';
import {ShardedResearchIndex} from './shared/sharded-research-index-v05.mjs';
export const shardedId=locale=>'wiktionary-20261001-'+locale;
export function registerShardedResources(registry,{open=(locale,pin)=>ShardedResearchIndex.open(locale,pin)}={}){
 for(const p of shardedCatalog()){
  let db;const get=()=>db??=(Promise.resolve().then(()=>open(p.locale,p.digest)).catch(e=>{db=null;throw e}));
  registry.register({id:shardedId(p.locale),version:'2026-10-01-r'+p.exportRevision,locales:[p.locale],format:'sharded-v1',count:p.count,bytes:p.bytes,digest:p.digest,definitionLocale:'en',license:'CC BY-SA / GFDL; distribution review pending',attribution:'English Wiktionary contributors; Kaikki/Wiktextract',scope:'English Wiktionary via Kaikki · English definitions · research only'},{
   status:async()=>{const s=await(await get()).status();return s?{digest:s.digest,count:s.count}:null},
   query:async(locale,term)=>{if(locale!==p.locale)throw Error('Locale mismatch');return (await get()).query(term)},
   install:async()=>{throw Error('Use verified sharded installation')},
   installSharded:async(bytes,readShard,consent,progress)=>{await verifyPinnedManifest(p.locale,bytes);return (await get()).install(bytes,readShard,consent,progress)},
   remove:async consent=>(await get()).remove(consent)
  });
 }
 return registry;
}
export function indexSelectedFiles(files){
 const map=new Map();for(const f of files){if(!/^(manifest|\d{5})\.json$/.test(f.name))continue;if(map.has(f.name))throw Error('Duplicate file name; select only one language folder.');map.set(f.name,f)}
 if(!map.has('manifest.json'))throw Error('Select manifest.json and all numbered shards.');
 return map;
}
