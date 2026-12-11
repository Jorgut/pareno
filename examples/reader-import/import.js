// Local files only. Foliate provides parsing; PARENO renders a safe text edition.
import { EPUB } from './vendor/foliate/epub.js';
import { MOBI, isMOBI } from './vendor/foliate/mobi.js';
import { makeFB2 } from './vendor/foliate/fb2.js';
import { unzlibSync } from './vendor/foliate/vendor/fflate.js';
import { configure, ZipReader, BlobReader, TextWriter, BlobWriter } from './vendor/foliate/vendor/zip.js';
configure({useWebWorkers:false});
const MAX_FILE=15_000_000, MAX_EXPANDED=60_000_000, MAX_TEXT=4_000_000;
const enc=new TextDecoder('utf-8',{fatal:true});
const stripSafeDoctype=s=>s.replace(/<!DOCTYPE\s+html\s*>/gi,'');
const xml=s=>{s=stripSafeDoctype(s);if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('XML DTD and entity declarations are not accepted.');const d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('Invalid XML');return d};
const label=v=>typeof v==='string'?v:Array.isArray(v)?v.map(label).filter(Boolean).join(', '):v&&typeof v==='object'?label(v.name??v.en??Object.values(v)[0]):'';
const skip=new Set(['script','style','head','noscript','template','iframe','object','embed','svg','math','audio','video','canvas','form','input','button','select','textarea','rt','rp']);
const block=new Set(['p','div','section','article','h1','h2','h3','h4','h5','h6','li','blockquote','pre','br','hr','tr','td','th','title','body','subtitle']);
function safeText(root){let result='';function walk(n){if(result.length>MAX_TEXT)throw Error('Extracted text exceeds limit.');if(n.nodeType===3){result+=n.nodeValue.replace(/[\t\r\n ]+/g,' ');return}if(n.nodeType!==1&&n.nodeType!==11)return;const tag=n.localName?.toLowerCase();if(skip.has(tag)||n.hasAttribute?.('hidden'))return;if(block.has(tag)&&result&&!result.endsWith('\n'))result+='\n';for(const c of n.childNodes)walk(c);if(block.has(tag)&&!result.endsWith('\n'))result+='\n'}walk(root);return result.replace(/[ \t]+\n/g,'\n').replace(/\n[ \t]+/g,'\n').replace(/\n{3,}/g,'\n\n').trim()}
function htmlText(s){const t=document.createElement('template');t.innerHTML=s;const title=t.content.querySelector('title')?.textContent||t.content.querySelector('h1')?.textContent;const author=t.content.querySelector('meta[name=author i]')?.getAttribute('content')||'';t.content.querySelectorAll('title,meta,link,base').forEach(n=>n.remove());return {title,author,text:safeText(t.content)}}
const chunks=s=>{const a=[];while(s.length>60000){let i=s.lastIndexOf('\n',60000);if(i<10000)i=s.lastIndexOf(' ',60000);if(i<10000)i=60000;if(/[\uD800-\uDBFF]/.test(s[i-1]))i--;a.push(s.slice(0,i));s=s.slice(i)}if(s.length)a.push(s);return a};
function markdown(s){ // text edition: recognize heading boundaries, preserve literal Markdown source in original file.
const lines=s.split('\n'),out=[];let name='Start',buf=[];for(const line of lines){const m=line.match(/^#{1,6}\s+(.+)$/);if(m){if(buf.join('\n').trim())out.push({title:name,text:buf.join('\n')});name=m[1];buf=[m[1]]}else buf.push(line)}if(buf.join('\n').trim())out.push({title:name,text:buf.join('\n')});return out}
function checkPath(path){return path&&!path.includes('\\')&&!path.startsWith('/')&&!/^[A-Za-z]:/.test(path)&&!path.split('/').includes('..')&&!path.includes('\0')}
async function epubBook(file){
 const reader=new ZipReader(new BlobReader(file));
 try{
 const rows=await reader.getEntries();if(!rows.length||rows.length>4000)throw Error('Invalid archive entry count');
 const map=new Map();let total=0;for(const e of rows){if(!checkPath(e.filename)||map.has(e.filename)||e.encrypted||!Number.isSafeInteger(e.uncompressedSize)||e.uncompressedSize<0)throw Error('Unsafe/encrypted ZIP entry');total+=e.uncompressedSize;if(total>MAX_EXPANDED||e.uncompressedSize>15_000_000)throw Error('Expanded archive exceeds limit');map.set(e.filename,e)}
 if(map.has('META-INF/encryption.xml')||map.has('META-INF/rights.xml'))throw Error('Encrypted EPUB (including font obfuscation) not supported.');
 const loadText=async n=>{const e=map.get(n);if(!e)return null;const raw=await e.getData(new TextWriter(),{checkSignature:true});const s=stripSafeDoctype(raw);if(/\.xml$|\.opf$|\.ncx$|\.xhtml$/i.test(n)&&/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('XML DTD/entity not supported');return s};
 const loadBlob=async n=>map.has(n)?map.get(n).getData(new BlobWriter(),{checkSignature:true}):null;
 if((await loadText('mimetype'))?.trim()!=='application/epub+zip')throw Error('Not an EPUB container');
 const container=xml(await loadText('META-INF/container.xml')||'');const opf=container.getElementsByTagNameNS('*','rootfile')[0]?.getAttribute('full-path');if(!opf||!checkPath(opf))throw Error('Missing package document');
 const pkg=xml(await loadText(opf)||'');const version=pkg.documentElement.getAttribute('version')||'';if(!/^[23](?:\.|$)/.test(version))throw Error('EPUB version not supported');
 const book=await new EPUB({loadText,loadBlob,getSize:n=>map.get(n)?.uncompressedSize??0}).init();return await extract(book,'EPUB '+version);
 }finally{await reader.close()}
}
async function mobiBook(file,ext){
 const bytes=new Uint8Array(await file.arrayBuffer()),d=new DataView(bytes.buffer);
 if(bytes.length<100||new TextDecoder().decode(bytes.slice(60,68))!=='BOOKMOBI'||!await isMOBI(file))throw Error('Invalid MOBI/KF8 signature');
 const records=d.getUint16(76),offset=d.getUint32(78);if(!records||records>20000||78+records*8>bytes.length||offset+40>bytes.length)throw Error('Invalid MOBI record table');
 if(d.getUint16(offset+12)!==0)throw Error('Encrypted MOBI/KF8 not supported');
 if(d.getUint32(offset+4)>MAX_TEXT*3)throw Error('MOBI text exceeds safety limit');
 const book=await new MOBI({unzlib:unzlibSync}).open(file);
 return await extract(book,ext.toUpperCase());
}
async function rasterCover(book){try{const b=await book.getCover?.();if(!b||b.size>2_000_000)return null;const x=new Uint8Array(await b.slice(0,12).arrayBuffer());let mime=x[0]===255&&x[1]===216?'image/jpeg':x[0]===137&&x[1]===80&&x[2]===78&&x[3]===71?'image/png':x[0]===71&&x[1]===73&&x[2]===70?'image/gif':null;return mime?new Blob([b],{type:mime}):null}catch{return null}}
async function extract(book,format){
 if(book.rendition?.layout==='pre-paginated')throw Error('Fixed-layout ebook is not supported by text edition.');
 if(!Array.isArray(book.sections)||book.sections.length>1500)throw Error('Invalid or oversized spine');
 const titles=new Map();const walk=async items=>{for(const item of items||[]){try{const target=await book.resolveHref?.(item.href);if(Number.isInteger(target?.index)&&!titles.has(target.index))titles.set(target.index,label(item.label))}catch{}await walk(item.subitems)}};await walk(book.toc);
 const chapters=[],chapterTitles=[];let total=0;
 for(let i=0;i<book.sections.length;i++){const sec=book.sections[i];if(sec.linear==='no'||!sec.createDocument)continue;const doc=await sec.createDocument();if(!doc||doc.querySelector?.('parsererror'))throw Error('Invalid chapter document');const text=safeText(doc.body||doc.documentElement);total+=text.length;if(total>MAX_TEXT)throw Error('Extracted text exceeds limit');const title=titles.get(i)||doc.querySelector?.('h1,h2,title')?.textContent?.trim()||'Section '+(i+1);for(const [j,part] of chunks(text).entries()){chapters.push(part);chapterTitles.push(title+(j?' · '+(j+1):''))}}
 if(!chapters.length||!chapters.some(t=>t.trim()))throw Error('No readable text in publication');
 const cover=await rasterCover(book);book.destroy?.();return {title:label(book.metadata?.title),author:label(book.metadata?.author),format,chapters,chapterTitles,cover}
}
export async function importPublication(file){
 if(!file||!file.size||file.size>MAX_FILE)throw Error('Choose a non-empty file up to 15 MB');
 const ext=file.name.split('.').pop().toLowerCase();let parsed;
 if(ext==='epub')parsed=await epubBook(file);
 else if(ext==='mobi'||ext==='azw3')parsed=await mobiBook(file,ext);
 else if(ext==='fb2'){const s=enc.decode(await file.arrayBuffer());if(xml(s).documentElement.localName!=='FictionBook')throw Error('Not FictionBook 2');parsed=await extract(await makeFB2(file),'FB2')}
 else if(['txt','md','markdown','html','htm'].includes(ext)){const raw=enc.decode(await file.arrayBuffer());if(!raw.trim()||raw.includes('\0'))throw Error('Invalid UTF-8 text');const h=ext==='html'||ext==='htm'?htmlText(raw):null;const sections=h?[{title:h.title||'Document',text:h.text}]:ext==='md'||ext==='markdown'?markdown(raw):[{title:'Text',text:raw}];const chapters=[],chapterTitles=[];for(const sec of sections)for(const [i,part] of chunks(sec.text).entries()){chapters.push(part);chapterTitles.push(sec.title+(i?' · '+(i+1):''))}if(!chapters.some(s=>s.trim()))throw Error('No readable text');parsed={title:h?.title||file.name.replace(/\.[^.]+$/,''),author:h?.author||'',format:ext.toUpperCase(),chapters,chapterTitles,cover:null}}
 else throw Error('Unsupported format. PDF, KFX and encrypted books are not included.');
 const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());const id=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
 return {...parsed,id,title:parsed.title||file.name,author:parsed.author||'',type:parsed.format+' · Local text edition',original:new Blob([file],{type:file.type||'application/octet-stream'}),filename:file.name,addedAt:new Date().toISOString(),position:0};
}
