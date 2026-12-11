// User-supplied parallel text, no translation provider or persistence.
export const MAX_PARALLEL_CHARS=30000;
export const MAX_PARALLEL_PARAGRAPHS=100;
function paragraphs(text){
 if(typeof text!=='string'||text.length>MAX_PARALLEL_CHARS)throw Error('Text exceeds 30,000 characters.');
 const rows=text.replace(/\r\n?/g,'\n').trim().split(/\n[\t ]*\n(?:[\t ]*\n)*/).map(x=>x.trim()).filter(Boolean);
 if(!rows.length||rows.length>MAX_PARALLEL_PARAGRAPHS)throw Error('Enter 1–100 paragraphs.');
 return rows;
}
export function alignParallelText({original,translation,sourceLocale,targetLocale,confirmed}){
 if(confirmed!==true)throw Error('Confirm paragraph correspondence.');
 const locale=/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
 if(!locale.test(sourceLocale)||!locale.test(targetLocale)||sourceLocale===targetLocale)throw Error('Choose two different languages.');
 const a=paragraphs(original),b=paragraphs(translation);
 if(a.length!==b.length)throw Error('Paragraph counts differ. Review the alignment before displaying.');
 return {sourceLocale,targetLocale,provenance:'user-supplied-unverified',pairs:a.map((text,i)=>({id:i+1,original:text,translation:b[i]}))};
}
export function parallelRows(document,mode){
 if(!document||!['parallel','original','translation'].includes(mode))throw Error('Invalid reading view.');
 return document.pairs.map(p=>({id:p.id,parts:[...(mode!=='translation'?[{text:p.original,locale:document.sourceLocale,kind:'original'}]:[]),...(mode!=='original'?[{text:p.translation,locale:document.targetLocale,kind:'translation'}]:[])]}));
}
