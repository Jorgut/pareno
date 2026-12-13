import {convertCefrArchive} from './daily-grade-archive.mjs';
export const GRADE_KEY='parenoDailyGradesV1',GRADE_BYTES=362610,GRADE_DIGEST='500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9';
export async function installGradePack(storage,bytes,consent){
 if(consent!==true)throw Error('Explicit installation required.');
 if(!(bytes instanceof Uint8Array)||bytes.length!==GRADE_BYTES)throw Error('Select the audited CEFR-J JSON export.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==GRADE_DIGEST)throw Error('CEFR-J resource digest mismatch.');
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(p.schema!==1||p.scheme!=='CEFR-J 1.6'||p.sourceSHA256!=='c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a'||p.entries?.length!==7801)throw Error('Invalid CEFR-J resource.');
 await storage.set({[GRADE_KEY]:{schema:1,digest:hash,entries:p.entries}});return p.entries.length;
}
export function bindGradePack(root,storage,serial){const el=id=>root.querySelector('#'+id),status=el('grade-status');
 const refresh=async()=>{const p=(await storage.get(GRADE_KEY))[GRADE_KEY];status.textContent=p?.digest===GRADE_DIGEST&&p.entries?.length===7801?'CEFR-J active · 7,801 headword/POS records.':'No grade resource installed. Level selection has no verified filtering effect.'};
 const run=fn=>serial(async()=>{el('grade-file').disabled=el('grade-install').disabled=el('grade-remove').disabled=true;try{await fn();await refresh()}catch(e){status.textContent=e.message}finally{el('grade-file').disabled=el('grade-install').disabled=el('grade-remove').disabled=false}});
 el('grade-install').onclick=()=>run(async()=>{const f=el('grade-file').files?.[0];if(!f||f.size>65_000_000)throw Error('Select the audited CEFR-J ZIP or JSON export.');let bytes=new Uint8Array(await f.arrayBuffer());if(f.name.toLowerCase().endsWith('.zip'))bytes=await convertCefrArchive(bytes,msg=>{status.textContent=msg});await installGradePack(storage,bytes,true);el('grade-file').value=''});
 el('grade-remove').onclick=()=>run(()=>storage.remove(GRADE_KEY));refresh().catch(e=>{status.textContent=e.message})
}
