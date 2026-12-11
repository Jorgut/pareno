// Desktop-only, explicit loopback query. No remote endpoint, redirect or document upload.
export const LEXICAL_LOCALES=['en','zh-Hans','zh-Hant','ja','ko','ru','es','fr','de','ar','he'] as const;
export type LexicalLocale=typeof LEXICAL_LOCALES[number];
export interface LexicalSense {
  term:string; source:string; version:string; digest:string; id:string; locale:string;
  definitions:string[]; attribution:string; license:string; kind?:string;
  match?:{form:string;method:string};
}
export interface LexicalResponse {
  senses:LexicalSense[]; grades:{term:string;pos:string;level:string;scheme:string;attribution:string}[];
  resources:string[]; unavailable:string[]; advancedStatus?:string;
}
export async function localLexical(term:string,locale:LexicalLocale,expand=false,advanced=false):Promise<LexicalResponse>{
  if(!term.trim()||[...term].length>256||!LEXICAL_LOCALES.includes(locale))throw Error('Select a word or short phrase.');
  const {request}=await import('node:http');
  const body=JSON.stringify({term,locale,expand,...(advanced&&['ko','ar'].includes(locale)?{advanced:true}:{})});
  return new Promise((resolve,reject)=>{
    const req=request({hostname:'127.0.0.1',port:8765,path:'/api/lexical',method:'POST',
      headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body),'Origin':'http://127.0.0.1:8765'}},res=>{
      if(res.statusCode!==200){res.resume();reject(Error('Local dictionary unavailable or rejected.'));return;}
      const chunks:Buffer[]=[];let bytes=0;
      res.on('data',(chunk:Buffer)=>{bytes+=chunk.length;if(bytes>2_000_000){req.destroy(Error('Local response too large'));return;}chunks.push(chunk)});
      res.on('error',reject);
      res.on('end',()=>{try{
        const data=JSON.parse(Buffer.concat(chunks).toString('utf8')) as LexicalResponse;
        if(!Array.isArray(data.senses)||!Array.isArray(data.grades)||!Array.isArray(data.resources)||!Array.isArray(data.unavailable)||
          data.senses.some(s=>typeof s.term!=='string'||typeof s.source!=='string'||typeof s.license!=='string'||typeof s.attribution!=='string'||!Array.isArray(s.definitions)||!s.definitions.every(x=>typeof x==='string')))throw Error('Invalid local dictionary response');
        resolve(data);
      }catch(e){reject(e);}});
    });
    req.setTimeout(30000,()=>req.destroy(Error('Local dictionary timed out')));
    req.on('error',reject);req.end(body);
  });
}
