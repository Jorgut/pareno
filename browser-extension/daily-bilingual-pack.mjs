// Independently observed candidate, not a redistribution license.
export const PACK_DIGEST='5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed';
export const PACK_BYTES=1043871;
export const PACK_KEY='parenoDailyBilingualV1';
export async function parseDailyPack(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length!==PACK_BYTES)throw Error('Select the exact audited candidate.json.');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==PACK_DIGEST)throw Error('Bilingual resource digest mismatch.');
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(p.schema!==1||p.source!=='ECDICT'||p.commit!=='39cfb9672c0906b63569e0453c2e6abfb9ab182a'||p.sourceSHA256!=='d1ecbdf9ee2b920afb6f430ca6b6bb9f559588cf0dff86e04bd255f9390843cc'||!Array.isArray(p.entries)||p.entries.length!==10000)throw Error('Unexpected candidate schema.');
 const seen=new Set();for(const e of p.entries){if(!/^[a-z][a-z'-]{1,39}$/.test(e.term)||seen.has(e.term)||typeof e.gloss!=='string'||!/[\u3400-\u9fff]/u.test(e.gloss)||e.gloss.length>320||!Number.isInteger(e.frequencyRank)||e.frequencyRank<1500||e.frequencyRank>30000)throw Error('Invalid candidate row.');seen.add(e.term)}
 return {schema:1,digest,entries:p.entries.map(({term,gloss,frequencyRank})=>({term,gloss,frequencyRank}))};
}
export async function installDailyPack(storage,bytes,consent){if(consent!==true)throw Error('Explicit installation required.');const p=await parseDailyPack(bytes);await storage.set({[PACK_KEY]:p});return p.entries.length}
export async function removeDailyPack(storage,consent){if(consent!==true)throw Error('Explicit removal required.');await storage.remove(PACK_KEY)}
export async function dailyPackStatus(storage){const p=(await storage.get(PACK_KEY))[PACK_KEY];return p?.schema===1&&p.digest===PACK_DIGEST&&p.entries?.length===10000?10000:0}
