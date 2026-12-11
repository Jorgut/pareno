import {performance} from 'node:perf_hooks';
import {readFileSync} from 'node:fs';
import {parseCMUdict,pronunciation,analyzeReadability} from '../src/readability.ts';
import {OfflineDictionary,resolveSense} from '../src/dictionary.ts';
const data=readFileSync(new URL('../datasets/dictionary/cmudict/cmudict.dict',import.meta.url),'utf8');
const start=performance.now(),cmu=parseCMUdict(data),loadMs=performance.now()-start;
const words=['evaluate','bank','read','architect','comfortable','unknownzz'];
const timings=[];for(let i=0;i<6000;i++){const t=performance.now();pronunciation(cmu,words[i%words.length]);timings.push(performance.now()-t)}
timings.sort((a,b)=>a-b);
const dict=new OfflineDictionary();const source={id:'synthetic',name:'Synthetic',version:'1',url:'https://example.invalid',license:'test only',attribution:'original test records',localOnly:true};
dict.add(source,[{id:'1',sourceId:'synthetic',lemma:'bank',pos:'noun',definition:'land beside river water'},{id:'2',sourceId:'synthetic',lemma:'bank',pos:'noun',definition:'financial institution holding money'}]);
const examples=['river water','financial institution','unclear'];let calls=0;
for(const context of examples)await resolveSense(dict,'bank',context,undefined,{consent:false,matcher:async()=>{calls++;return null}});
console.log(JSON.stringify({runtime:process.version,source:'pinned CMUdict',lookupKeys:cmu.size,loadMs:Math.round(loadMs*100)/100,p50LookupMs:timings[Math.floor(timings.length*.5)],p95LookupMs:timings[Math.floor(timings.length*.95)],lookups:timings.length,coverage:analyzeReadability('We read a book. We evaluate the results.',cmu).pronunciationCoverage,syntheticContexts:examples.length,externalCalls:calls,tokenUsage:'not measured; no provider invoked'},null,2));
