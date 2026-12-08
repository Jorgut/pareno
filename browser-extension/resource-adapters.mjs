import {ResourceRegistry} from './shared/resource-registry-v05.mjs';
import {FullIndex,FULL_DIGEST,FULL_BYTES} from './full-index.mjs';
import {ChineseIndex,CHINESE_DIGEST,CHINESE_BYTES} from './chinese-index.mjs';
export const ENGLISH_ID='oewn-full-v05',CHINESE_ID='cedict-20261207-v05';
export function createBrowserRegistry({openEnglish=()=>FullIndex.open(),openChinese=()=>ChineseIndex.open()}={}){
 const registry=new ResourceRegistry();
 function adapter(open,countKey,query){let db;const get=()=>db??=(Promise.resolve().then(open).catch(e=>{db=null;throw e}));return {status:async()=>{const s=await(await get()).status();return s?{digest:s.digest,count:s[countKey]}:null},query:async(locale,term)=>query(await get(),locale,term),install:async(...args)=>(await get()).install(...args),remove:async(consent)=>(await get()).remove(consent)}}
 registry.register({id:ENGLISH_ID,version:'2025-1',locales:['en'],digest:FULL_DIGEST,bytes:FULL_BYTES,count:185129,definitionLocale:'en',license:'CC-BY-4.0',attribution:'Open English WordNet Community; derived from Princeton WordNet',scope:'Open English WordNet · full English · CC BY 4.0'},adapter(openEnglish,'senses',(db,locale,term)=>db.query(term)));
 registry.register({id:CHINESE_ID,version:'2026-12-07',locales:['zh-Hans','zh-Hant'],digest:CHINESE_DIGEST,bytes:CHINESE_BYTES,count:125557,definitionLocale:'en',license:'CC-BY-SA-4.0',attribution:'CC-CEDICT contributors / MDBG',scope:'CC-CEDICT · English definitions · CC BY-SA 4.0'},adapter(openChinese,'records',(db,locale,term)=>db.query(locale,term)));
 return registry;
}
