// Explicit scoped deletion. Include malformed/orphan records; never clear unrelated storage.
const prefixes=['parenoDailyFeedbackV1:','parenoDailyReviewV1:'];
export const DATA_SCOPES=Object.freeze(['daily','senses','selections']);
export function deletionPlan(data,scopes){
 if(!Array.isArray(scopes)||!scopes.length||new Set(scopes).size!==scopes.length||scopes.some(s=>!DATA_SCOPES.includes(s)))throw Error('Choose valid data categories.');
 const keys=Object.keys(data).filter(k=>(scopes.includes('daily')&&prefixes.some(p=>k.startsWith(p)))||(scopes.includes('senses')&&k==='parenoLearningV1')||(scopes.includes('selections')&&k==='selections')).sort();
 const counts={dailyKeys:keys.filter(k=>prefixes.some(p=>k.startsWith(p))).length,senseStore:keys.includes('parenoLearningV1')?1:0,selectionStore:keys.includes('selections')?1:0};
 return {keys,counts}
}
export async function deletionSnapshot(data,scopes){
 const plan=deletionPlan(data,scopes),payload=JSON.stringify([scopes.slice().sort(),plan.keys.map(k=>[k,data[k]])]);
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload));
 return {...plan,token:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')}
}
export async function deleteReviewedData(storage,scopes,token,consent){
 if(consent!==true||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw Error('Explicit reviewed deletion required.');
 const current=await deletionSnapshot(await storage.get(null),scopes);
 if(current.token!==token)throw Error('Local data changed. Preview deletion again.');
 if(current.keys.length)await storage.remove(current.keys);
 const remaining=deletionPlan(await storage.get(null),scopes);
 if(remaining.keys.length)throw Error('Some selected data remains or was recreated. Preview and check again.');
 return current.counts
}
