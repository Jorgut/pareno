const ready=new Promise((resolve,reject)=>{const r=indexedDB.open('pareno-reader-v011',1);r.onupgradeneeded=()=>{r.result.createObjectStore('books',{keyPath:'id'});r.result.createObjectStore('state')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Close other Reader tabs to upgrade storage'))});
async function tx(store,mode,action){const db=await ready;return new Promise((resolve,reject)=>{const t=db.transaction(store,mode);let result;const r=action(t.objectStore(store));r.onsuccess=()=>result=r.result;t.oncomplete=()=>resolve(result);t.onerror=()=>reject(t.error||Error('Local storage failed'));t.onabort=()=>reject(t.error||Error('Local storage aborted'))})}
export const listBooks=()=>tx('books','readonly',s=>s.getAll());
export const saveBook=b=>tx('books','readwrite',s=>s.add(b));
export const removeBook=id=>tx('books','readwrite',s=>s.delete(id));
export const loadState=()=>tx('state','readonly',s=>s.get('reading'));
export const saveState=s=>tx('state','readwrite',store=>store.put(s,'reading'));

export const loadPrefs=()=>tx('state','readonly',s=>s.get('prefs'));
export const savePrefs=s=>tx('state','readwrite',store=>store.put(s,'prefs'));
export const loadVocabulary=()=>tx('state','readonly',s=>s.get('vocabulary'));
export const saveVocabulary=s=>tx('state','readwrite',store=>store.put(s,'vocabulary'));
