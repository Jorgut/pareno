// Host-independent resource contract; adapters own storage and installation.
export class ResourceRegistry{
 #resources=new Map();#queues=new Map();
 register(manifest,adapter){
  if(!manifest||typeof manifest.id!=='string'||!manifest.id||this.#resources.has(manifest.id)||!Array.isArray(manifest.locales)||!manifest.locales.length||!manifest.locales.every(x=>typeof x==='string')||!Number.isSafeInteger(manifest.bytes)||manifest.bytes<=0||!Number.isSafeInteger(manifest.count)||manifest.count<=0||!/^[a-f0-9]{64}$/.test(manifest.digest)||!manifest.version||!manifest.license||!manifest.attribution||!['status','query','install','remove'].every(k=>typeof adapter?.[k]==='function'))throw Error('Invalid or duplicate resource');
  this.#resources.set(manifest.id,{manifest:structuredClone(manifest),adapter});
 }
 #get(id){const r=this.#resources.get(id);if(!r)throw Error('Unknown resource');return r}
 #serial(id,fn){const p=(this.#queues.get(id)||Promise.resolve()).then(fn);this.#queues.set(id,p.catch(()=>{}));return p}
 catalog(){return [...this.#resources.values()].map(r=>structuredClone(r.manifest))}
 async status(id){const {manifest:m,adapter:a}=this.#get(id),s=await a.status();if(!s)return null;if(s.digest!==m.digest||s.count!==m.count)throw Error('Installed resource identity mismatch');return {...structuredClone(m),installed:true}}
 install(id,bytes,consent,progress=()=>{}){const {manifest:m,adapter:a}=this.#get(id);if(consent!==true||!(bytes instanceof Uint8Array)||bytes.length!==m.bytes)throw Error('Explicit approved resource required');return this.#serial(id,async()=>{const result=await a.install(bytes,m.digest,true,progress);if(result!==m.count||!(await this.status(id)))throw Error('Installation not confirmed');return result})}
 remove(id,consent){const {adapter:a}=this.#get(id);if(consent!==true)throw Error('Explicit removal required');return this.#serial(id,async()=>{await a.remove(true);if(await this.status(id))throw Error('Removal not confirmed')})}
 async lookup({locale,term}){if(typeof locale!=='string'||typeof term!=='string'||!term.trim()||term.length>256)throw Error('Invalid query');const rows=[];for(const {manifest:m,adapter:a} of this.#resources.values()){if(!m.locales.includes(locale)||!(await this.status(m.id)))continue;for(const r of await a.query(locale,term.normalize('NFC'))){if(typeof r.id!=='string'||!Array.isArray(r.definitions)||!r.definitions.length)throw Error('Invalid adapter result');rows.push({...r,scope:m.scope,definitionLocale:m.definitionLocale,attribution:m.attribution,license:m.license,ref:{locale,source:m.id,version:m.version,digest:m.digest,id:r.id}})}}return rows}
}
