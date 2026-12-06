// External resource bytes must be verified by the caller before parsing.
// No embedded third-party data; candidates are not automatic corrections.
const approved={
 'wordnet-exceptions':{language:'en',license:'WordNet',url:'https://wordnet.princeton.edu/license-and-commercial-use'},
 'unimorph-spa':{language:'es',license:'CC-BY-SA-3.0',url:'https://github.com/unimorph/spa'}
};
export async function importMorphology(bytes,manifest){
 const spec=approved[manifest?.source];
 if(!spec||manifest.license!==spec.license||manifest.language!==spec.language||manifest.reviewed!==true||!manifest.version||!manifest.attribution||!/^[a-f0-9]{64}$/.test(manifest.sha256))throw Error('Resource approval and provenance required');
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>40_000_000)throw Error('Invalid resource bytes');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==manifest.sha256)throw Error('Digest mismatch');
 const index=new Map();
 const add=(form,lemma,features)=>{const key=form.normalize('NFC').toLowerCase();const a=index.get(key)??[];a.push({lemma,features,source:manifest.source,version:manifest.version,license:spec.license});index.set(key,a)};
 for(const line of new TextDecoder('utf-8',{fatal:true}).decode(bytes).split(/\r?\n/)){
  if(!line.trim())continue;
  if(manifest.source==='wordnet-exceptions'){
   const [form,...lemmas]=line.trim().split(/\s+/);if(!lemmas.length)throw Error('Malformed WordNet exception');
   for(const lemma of lemmas)add(form,lemma,[]);
  }else{
   const [lemma,form,features,...extra]=line.split('\t');if(!lemma||!form||!features||extra.length)throw Error('Malformed UniMorph row');
   add(form,lemma,features.split(';'));
  }
 }
 if(!index.size)throw Error('Empty resource');
 return {size:index.size,manifest:{...manifest},analyze:(term,language)=>language===spec.language?[...(index.get(term.normalize('NFC').toLowerCase())??[])]:[]};
}
