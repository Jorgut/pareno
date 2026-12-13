// User-selected pinned CEFR-J archive only. No network, extracted files, or remote code.
// Read-only ZIP/XLSX subset; exact canonical export digest is verified by installGradePack.
export const CEFR_ARCHIVE_DIGEST='c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a';
const decoder=new TextDecoder('utf-8'),trim=s=>s.replace(/^[\p{White_Space}\u001c-\u001f]+|[\p{White_Space}\u001c-\u001f]+$/gu,'');
const levels=['A1','A2','B1','B2'],MAX=65_000_000;
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
function zip(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>d.getUint16(p,true),u32=p=>d.getUint32(p,true);
 let e=bytes.length-22;while(e>=Math.max(0,bytes.length-65557)){if(u32(e)===0x06054b50&&e+22+u16(e+20)===bytes.length)break;e--}
 if(e<Math.max(0,bytes.length-65557)||u16(e+4)||u16(e+6)||u16(e+8)!==u16(e+10))throw Error('Unsupported ZIP end record');
 const count=u16(e+10),size=u32(e+12),start=u32(e+16);if(count>2048||start+size>e)throw Error('ZIP directory bounds');
 let p=start,total=0;const entries=new Map();
 for(let i=0;i<count;i++){
  if(p+46>start+size||u32(p)!==0x02014b50)throw Error('ZIP directory invalid');
  const flag=u16(p+8),method=u16(p+10),packed=u32(p+20),length=u32(p+24),nl=u16(p+28),xl=u16(p+30),cl=u16(p+32),off=u32(p+42);
  if(p+46+nl+xl+cl>start+size||off+30>start||length>40_000_000||flag&1||![0,8].includes(method))throw Error('ZIP entry rejected');
  const name=decoder.decode(bytes.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
  if(name.startsWith('/')||name.includes('\\')||name.split('/').includes('..')||entries.has(name))throw Error('ZIP path rejected');
  if(u32(off)!==0x04034b50||u16(off+8)!==method)throw Error('ZIP local header mismatch');
  const data=off+30+u16(off+26)+u16(off+28);if(data+packed>start)throw Error('ZIP data bounds');
  total+=length;if(total>100_000_000)throw Error('ZIP expansion limit');
  entries.set(name,{name,method,length,data,packed});
 }
 if(p!==start+size)throw Error('ZIP directory length mismatch');
 async function read(name){const entry=entries.get(name);if(!entry)throw Error('Workbook member absent: '+name);const input=bytes.subarray(entry.data,entry.data+entry.packed);
  if(entry.method===0){if(input.length!==entry.length)throw Error('ZIP size mismatch');return input}
  const out=new Uint8Array(entry.length),reader=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let n=0;
  try{while(true){const {value,done}=await reader.read();if(done)break;if(n+value.length>out.length)throw Error('ZIP expansion exceeded');out.set(value,n);n+=value.length}}finally{await reader.cancel().catch(()=>{})}
  if(n!==out.length)throw Error('ZIP output length mismatch');return out
 }
 return {entries,read}
}
function xml(bytes){const source=decoder.decode(bytes);if(/<!DOCTYPE|<!ENTITY/i.test(source))throw Error('XML declarations rejected');const doc=new DOMParser().parseFromString(source,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('Workbook XML invalid');return doc}
const nodes=(e,name)=>[...e.getElementsByTagNameNS('*',name)];
function textItem(item){return [...item.children].flatMap(c=>c.localName==='t'?[c.textContent]:c.localName==='r'?nodes(c,'t').map(t=>t.textContent):[]).join('')}
function targetPath(target){const path=target.startsWith('/')?target.slice(1):'xl/'+target;if(path.includes('\\')||path.split('/').some(p=>p==='..'||p==='.')||!path.startsWith('xl/'))throw Error('Unsupported workbook relationship');return path}
function column(ref){const s=/^[A-Z]+/.exec(ref||'')?.[0];if(!s)throw Error('Missing cell reference');let n=0;for(const c of s)n=n*26+c.charCodeAt(0)-64;return n-1}
const compare=(a,b)=>{const aa=Array.from(a),bb=Array.from(b);for(let i=0;i<Math.min(aa.length,bb.length);i++){const d=aa[i].codePointAt(0)-bb[i].codePointAt(0);if(d)return d}return aa.length-bb.length};
export async function convertCefrArchive(bytes,progress=()=>{}){
 if(!(bytes instanceof Uint8Array)||bytes.length>MAX||bytes.length<22||await digest(bytes)!==CEFR_ARCHIVE_DIGEST)throw Error('Select the exact audited CEFR-J V1.6 ZIP archive. Source digest mismatch.');
 progress('Reading verified CEFR-J workbook…');
 const outer=zip(bytes),members=[...outer.entries.keys()].filter(n=>n.toLowerCase().endsWith('.xlsx')&&!n.startsWith('__MACOSX')&&!n.split('/').at(-1).startsWith('~'));
 if(!members.length||members.length>10||members.reduce((n,m)=>n+outer.entries.get(m).length,0)>40_000_000)throw Error('Unexpected workbook archive');
 const records=new Map();
 for(const member of members){
  const book=zip(await outer.read(member)),wb=xml(await book.read('xl/workbook.xml')),rels=xml(await book.read('xl/_rels/workbook.xml.rels'));
  const relationships=new Map(nodes(rels,'Relationship').filter(r=>r.getAttribute('TargetMode')!=='External').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
  const shared=book.entries.has('xl/sharedStrings.xml')?nodes(xml(await book.read('xl/sharedStrings.xml')),'si').map(textItem):[];
  for(const sheet of nodes(wb,'sheet')){
   const level=trim(sheet.getAttribute('name')||'').toUpperCase();if(!levels.includes(level))continue;
   const id=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sheet.getAttribute('r:id'),target=relationships.get(id);if(!target)throw Error('Sheet relationship absent');
   const doc=xml(await book.read(targetPath(target)));let h=-1,p=-1;
   for(const row of nodes(doc,'row')){
    const values=new Map();for(const c of [...row.children].filter(c=>c.localName==='c')){
     const type=c.getAttribute('t'),v=nodes(c,'v')[0]?.textContent;let value=null;
     if(type==='s'){if(!/^\d+$/.test(v||'')||Number(v)>=shared.length)throw Error('Shared string index invalid');value=shared[Number(v)]}
     else if(type==='inlineStr'){const item=nodes(c,'is')[0];value=item?textItem(item):''}
     else if(type==='str')value=v??'';
     if(typeof value==='string')values.set(column(c.getAttribute('r')),value);
    }
    if(h<0||p<0){for(const [i,v] of values){const key=trim(v).toLowerCase();if(key==='headword')h=i;if(key==='pos')p=i}if(h<0||p<0){h=-1;p=-1}continue}
    const term=trim(values.get(h)||''),pos=trim(values.get(p)||'');if(!term||!pos)continue;
    records.set(JSON.stringify([term,pos,level]),{level,pos,term});
   }
   progress('Processed '+level+' evidence…');
  }
 }
 const entries=[...records.values()].sort((a,b)=>compare(a.term,b.term)||compare(a.pos,b.pos)||compare(a.level,b.level)),counts=Object.fromEntries(levels.map(l=>[l,entries.filter(r=>r.level===l).length]));
 if(JSON.stringify(counts)!==JSON.stringify({A1:1166,A2:1411,B1:2445,B2:2779}))throw Error('CEFR-J grade counts mismatch');
 const result={attribution:'The CEFR-J Wordlist Version 1.6. Compiled by Yukio Tono, Tokyo University of Foreign Studies.',entries,schema:1,scheme:'CEFR-J 1.6',scope:'research only; headword/POS level is not sense-specific',sourceSHA256:CEFR_ARCHIVE_DIGEST};
 const raw=new TextEncoder().encode(JSON.stringify(result));if(await digest(raw)!=='500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9')throw Error('Converted CEFR-J export differs from audited canonical bytes');
 return raw;
}
