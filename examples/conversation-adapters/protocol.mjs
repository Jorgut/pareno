// Reference contract only: caller must supply trusted, verified spans and QA evidence.
export const HOSTS=Object.freeze(['chatgpt-chat','chatgpt-work','codex','claude','claude-code','gemini','grok','deepseek','qwen','qwenwork','cursor','opencode','workbuddy']);
export function negotiate(host,evidence=null){
 const basic={tier:'Basic',ruby:false,details:false,audio:false};
 if(!evidence||evidence.host!==host||evidence.reviewed!==true||!evidence.evidenceId||!evidence.clientVersion||!evidence.device||evidence.current!==true||evidence.inlineFlow!==true||evidence.details!==true)return basic;
 const native=evidence.ownedOrPermitted===true&&evidence.ruby===true;
 return {tier:native?'Native':'Enhanced',ruby:native,details:true,audio:evidence.localAudioVerified===true};
}
const integer=(n)=>Number.isSafeInteger(n);
const bounds=(s,e,n)=>integer(s)&&integer(e)&&s>=0&&s<e&&e<=n;
const splitSurrogate=(text,i)=>i>0&&i<text.length&&/[\uD800-\uDBFF]/.test(text[i-1])&&/[\uDC00-\uDFFF]/.test(text[i]);
export function segments({text,enabled=false,clean=false,protectedRanges=null,candidates=[]}){
 if(typeof text!=='string')throw Error('Invalid text');
 const plain=()=>[{text,kind:'text'}];
 if(!enabled||clean||!Array.isArray(protectedRanges)||!Array.isArray(candidates))return plain();
 if(protectedRanges.some(r=>!Array.isArray(r)||r.length!==2||!bounds(r[0],r[1],text.length)))return plain();
 const out=[];let at=0;
 for(const m of [...candidates].filter(m=>m&&bounds(m.start,m.end,text.length)).sort((a,b)=>a.start-b.start||a.end-b.end)){
  if(m.start<at||splitSurrogate(text,m.start)||splitSurrogate(text,m.end)||text.slice(m.start,m.end)!==m.exact||typeof m.gloss!=='string'||!m.gloss.trim()||m.gloss.length>80||/[\r\n<>{}\[\]()*_\x00-\x1f]/.test(m.gloss)||/[\r\n]/.test(m.exact)||typeof m.lemma!=='string'||!m.lemma.trim()||typeof m.senseId!=='string'||!m.senseId.trim()||m.senseId==='unspecified'||m.known===true||protectedRanges.some(([s,e])=>m.start<e&&m.end>s))continue;
  if(m.start>at)out.push({kind:'text',text:text.slice(at,m.start)});
  out.push({kind:'hint',text:m.exact,gloss:m.gloss,lemma:m.lemma,senseId:m.senseId});at=m.end;
 }
 if(at<text.length)out.push({kind:'text',text:text.slice(at)});
 return out.length?out:plain();
}
export const reconstruct=s=>s.map(x=>x.text).join('');
export const basicText=s=>s.map(x=>x.kind==='hint'?x.text+' ('+x.gloss+')':x.text).join('');
const exactKeys=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const string=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\r\n\x00-\x1f]/.test(v);
const validAt=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const settingsKeys=['manualReading','correction','density'];
const rowKeys=['term','sourceId','sourceVersion','senseId','state','at'];
export function validateTransfer(x){
 if(!exactKeys(x,['schemaVersion','settings','words'])||x.schemaVersion!==1||!exactKeys(x.settings,settingsKeys)||!Array.isArray(x.words)||x.words.length>5000)throw Error('Invalid or unsupported portable envelope');
 const {manualReading,correction,density}=x.settings;
 if(![null,'A1','A2','B1','B2','C1','C2'].includes(manualReading)||!['all','major','off'].includes(correction)||!['light','adaptive','high'].includes(density))throw Error('Invalid settings');
 const seen=new Set();
 for(const r of x.words){
  if(!exactKeys(r,rowKeys)||!string(r.term,100)||!string(r.sourceId,160)||!string(r.sourceVersion,80)||!string(r.senseId,320)||r.senseId==='unspecified'||!['known','unfamiliar'].includes(r.state)||!validAt(r.at))throw Error('Invalid sense row');
  const k=JSON.stringify([r.term.normalize('NFKC').trim().toLowerCase(),r.sourceId,r.sourceVersion,r.senseId]);
  if(!r.term.trim()||!r.sourceId.trim()||!r.sourceVersion.trim()||!r.senseId.trim()||seen.has(k))throw Error('Duplicate or empty sense');seen.add(k);
 }
 return JSON.parse(JSON.stringify(x)); // validation/preview only, no persistence.
}
export function buildTransfer({consent,settings,words}){
 if(consent!==true)throw Error('Explicit export consent required');
 return validateTransfer({schemaVersion:1,settings,words});
}
