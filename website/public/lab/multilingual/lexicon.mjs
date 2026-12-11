// Data import only. Preserve separate source attribution and digest; no automatic sense selection.
export const SOURCES={
 cedict:{id:'cc-cedict',license:'CC-BY-SA-4.0',url:'https://www.mdbg.net/chinese/dictionary?page=cc-cedict',attribution:'CC-CEDICT community / MDBG'},
 jmdict:{id:'jmdict-eng',license:'CC-BY-SA-4.0 / EDRDG conditions',url:'https://www.edrdg.org/edrdg/licence.html',attribution:'James William Breen and the Electronic Dictionary Research and Development Group; JSON conversion scriptin/jmdict-simplified'}
};
const validateDigest=d=>{if(typeof d!=='string'||!/^[a-f0-9]{64}$/.test(d))throw Error('SHA-256 source digest required');return d};
export function parseCedict(text,digest){
 if(typeof text!=='string'||text.length>45_000_000)throw Error('CC-CEDICT size limit');validateDigest(digest);
 const rows=[];let malformed=0;for(const line of text.split(/\r?\n/)){if(!line.trim()||line.startsWith('#'))continue;
  const m=line.match(/^(\S+) (\S+) \[([^\]]+)\] \/(.+)\/$/);
  if(!m){malformed++;continue}
  const [,traditional,simplified,pinyin,gloss]=m;
  rows.push({id:JSON.stringify([traditional,simplified,pinyin,gloss]),forms:[traditional,simplified],reading:pinyin,definitions:gloss.split('/').filter(Boolean)});
 }if(!rows.length)throw Error('No CC-CEDICT entries');
 return {...SOURCES.cedict,version:digest,sourceLanguage:'zh',supportLanguage:'en',rows,malformed};
}
export function parseJmdict(data,digest){
 validateDigest(digest);if(!data||!Array.isArray(data.words)||data.words.length>400000)throw Error('Invalid JMdict JSON');
 const rows=[];for(const w of data.words){if(typeof w.id!=='string'||!Array.isArray(w.kanji)||!Array.isArray(w.kana)||!Array.isArray(w.sense))continue;
  for(const [i,s] of w.sense.entries()){if(!Array.isArray(s.gloss))continue;const definitions=s.gloss.filter(g=>g.lang==='eng'&&typeof g.text==='string').map(g=>g.text);
   if(!definitions.length)continue;
   // Keep sense-level restrictions. No general unrestricted kana/kanji mapping if missing restrictions.
   const allowed=(a,key)=>Array.isArray(s[key])?a.filter(x=>s[key].includes('*')||s[key].includes(x.text)):[];
   const kana=allowed(w.kana,'appliesToKana'),kanji=allowed(w.kanji,'appliesToKanji');
   const forms=[...new Set([...kanji,...kana].map(x=>x.text).filter(x=>typeof x==='string'&&x))];
   if(!forms.length)continue;
   rows.push({id:w.id+':'+i,forms,reading:kana.map(k=>k.text).join(' / '),definitions,restrictions:{kanji:s.appliesToKanji,kana:s.appliesToKana}});
  }
 }if(!rows.length)throw Error('No eligible JMdict senses');
 return {...SOURCES.jmdict,version:digest,sourceLanguage:'ja',supportLanguage:'en',rows};
}
export function buildIndex(pack){const idx=new Map();for(const row of pack.rows)for(const form of new Set(row.forms)){const key=form.normalize('NFC');const entries=idx.get(key)??[];entries.push(row);idx.set(key,entries)}return idx}
export function lookup(index,term){return [...(index.get(term.normalize('NFC'))??[])]}
