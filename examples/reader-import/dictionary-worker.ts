import {OfflineDictionary,parseWNDB,parseDictionaryCSV,suggestLocalSense,dictionarySenseId} from '../../.reader-core/src/dictionary.ts';
import {newLanguageProfile,setManualReading,recordWordFeedback} from '../../.reader-core/src/language-profile.ts';
import {buildLexicalIndex,selectAnnotations} from '../../.reader-core/src/lexical-levels.ts';
let dict=new OfflineDictionary(), profile={...newLanguageProfile(),enabled:true}, index=null, count=0;
const source=(id,name='Open English WordNet')=>({id,name,version:'2025',url:'https://en-word.net/downloads',license:'CC BY 4.0 + Princeton WordNet License',attribution:'Open English WordNet Team and Princeton WordNet',localOnly:true});
const wordPattern=/\b[A-Za-z]+(?:['’-][A-Za-z]+)*\b/g;
const short=s=>s.length<=42?s:null;
function exact(term,context){const hit=suggestLocalSense(dict,term,context);return {...hit,hits:hit.hits.map(r=>({...r,key:dictionarySenseId(r)})),selected:hit.selected?{...hit.selected,key:dictionarySenseId(hit.selected)}:null}}
async function run(msg){switch(msg.op){
case 'init': {const staged=new OfflineDictionary();let synsets=0;for(const name of ['data.noun','data.verb','data.adj','data.adv']){const r=await fetch('./dictionary/'+name);if(!r.ok)throw Error('Full local dictionary pack missing');const id='oewn2025:'+name;const rows=parseWNDB(await r.text(),id);synsets+=new Set(rows.map(r=>r.id)).size;staged.add(source(id),rows)}if(synsets!==107519||staged.size!==185081)throw Error('Unexpected OEWN 2025 core record count: '+synsets+'/'+staged.size);dict=staged;count=dict.size;return {synsets,count}}
case 'lookup': return exact(String(msg.term).toLowerCase(),String(msg.context).slice(0,3000));
case 'lexical': index=buildLexicalIndex(msg.csv,{version:msg.version,url:'https://www.cefr-j.org/download.html',retrievedAt:new Date().toISOString(),attribution:'CEFR-J Wordlist; user-supplied authorized CSV'});return {keys:index.entries.size};
case 'reset-feedback':profile={...newLanguageProfile(),enabled:true};return true;
case 'feedback':profile=recordWordFeedback(profile,{term:msg.term,sense:msg.key,state:msg.state,at:new Date().toISOString()});return true;
case 'annotate':{
 if(!count||msg.mode==='Off')return [];
 profile={...setManualReading(profile,msg.level),density:msg.mode==='Light'?'light':msg.mode==='Intensive'?'high':'adaptive'};
 const text=String(msg.text).slice(0,60000),candidates=[];const seen=new Set();
 for(const m of text.matchAll(wordPattern)){const term=m[0],lemma=term.toLowerCase();if(lemma.length<3||seen.has(lemma))continue;seen.add(lemma);if(seen.size>3000)break;const r=exact(lemma,text.slice(Math.max(0,m.index-120),m.index+term.length+120));const h=r.selected;if(!h)continue;const gloss=h.translation||short(h.definition)||'See definition';candidates.push({start:m.index,end:m.index+term.length,term,lemma,sense:h.key,gloss,hit:h})}
 return selectAnnotations(text,candidates,profile,index).map(c=>({...c,hit:candidates.find(x=>x.start===c.start)?.hit}));
}
default:throw Error('Unknown dictionary operation')}}
self.onmessage=async e=>{const m=e.data;try{const result=await run(m);self.postMessage({id:m.id,result})}catch(e){self.postMessage({id:m.id,error:String(e.message||e)})}};
