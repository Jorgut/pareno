// Shared UTF-8 range and manifest validation contract, extracted from V0.4e.
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const parse=b=>JSON.parse(decoder.decode(b));
const digest=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const locales=new Set(['en','zh-Hans','zh-Hant','ja','es','fr','de','ru','ko','ar','he']);
// SQLite BINARY collation on UTF-8 is byte ordering, not JavaScript UTF-16 ordering.
export function compareUTF8(a,b){const x=encoder.encode(a),y=encoder.encode(b);for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]-y[i];return x.length-y.length}
export function findShard(shards,term){
 let low=0,high=shards.length-1;
 while(low<=high){const mid=(low+high)>>1,s=shards[mid];if(compareUTF8(term,s.first)<0)high=mid-1;else if(compareUTF8(term,s.last)>0)low=mid+1;else return s}
 return null;
}
export async function verifyManifest(bytes,pin){
 if(!pin||!digest(pin.manifestSHA256)||bytes.byteLength>2_000_000||await hash(bytes)!==pin.manifestSHA256)throw Error('Manifest checksum mismatch');
 const m=parse(bytes);
 if(m.schemaVersion!==2||m.locale!==pin.locale||!locales.has(m.locale)||m.source!=='pareno-full-'+m.locale||m.version!==(pin.version||'v04e-1')||m.algorithm!=='nfc-utf8-ordered-ranges'||!Array.isArray(m.shards)||!m.shards.length||m.shards.length>2500||!Array.isArray(m.sources)||!m.sources.length||m.sources.length>8)throw Error('Invalid full pack manifest');
 if(m.sources.some(s=>!digest(s.digest)||!['id','version','license','attribution'].every(k=>typeof s[k]==='string'&&s[k].trim())))throw Error('Invalid source identity');
 let forms=0,links=0,total=0,last=null;
 for(const [i,s] of m.shards.entries()){
  if(s.file!=='shard-'+String(i).padStart(5,'0')+'.json'||!digest(s.sha256)||!Number.isInteger(s.bytes)||s.bytes<1||s.bytes>4_000_000||!Number.isInteger(s.forms)||s.forms<1||!Number.isInteger(s.senseLinks)||s.senseLinks<s.forms||typeof s.first!=='string'||typeof s.last!=='string'||compareUTF8(s.first,s.last)>0||(last!==null&&compareUTF8(last,s.first)>=0))throw Error('Invalid shard range');
  last=s.last;forms+=s.forms;links+=s.senseLinks;total+=s.bytes;
 }
 if(forms!==m.forms||forms!==pin.forms||links!==m.senseLinks||links!==pin.senseLinks||total!==pin.totalShardBytes||total>1_500_000_000)throw Error('Invalid inventory totals');
 return m;
}
