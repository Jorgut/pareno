import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {localLexical} from '../src/local-lexical.ts';
test('explicit desktop lookup sends only term/options and rejects redirects',async()=>{
 let calls=[];let redirect=false;
 const server=createServer((req,res)=>{
  let raw='';req.on('data',c=>raw+=c);req.on('end',()=>{
   calls.push({url:req.url,origin:req.headers.origin,body:JSON.parse(raw)});
   if(redirect){res.writeHead(307,{Location:'http://127.0.0.1:8765/forbidden'});res.end();return}
   res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({senses:[],grades:[],resources:['fixture'],unavailable:[]}));
  });
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(8765,'127.0.0.1',resolve)});
 try{
  await assert.rejects(()=>localLexical('','en'),/word or short phrase/);assert.equal(calls.length,0);
  const result=await localLexical('bank','en',true,true);assert.deepEqual(result.resources,['fixture']);
  assert.deepEqual(calls[0],{url:'/api/lexical',origin:'http://127.0.0.1:8765',body:{term:'bank',locale:'en',expand:true}});
  redirect=true;await assert.rejects(()=>localLexical('bank','en'),/unavailable or rejected/);
  assert.equal(calls.length,2);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
