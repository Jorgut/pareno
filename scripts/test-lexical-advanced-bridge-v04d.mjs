import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const locale=process.argv[2];if(!['ko','ar'].includes(locale))throw Error('locale required');
const term=locale==='ko'?'먹었습니다':'الكتاب',lemma=locale==='ko'?'먹다':'كتاب',source=locale==='ko'?'kiwi':'camel-tools';
const port=8768,origin='http://127.0.0.1:'+port;
const server=spawn('python3',['scripts/lexical-v04d-local-bridge.py','--port',String(port)],{stdio:['ignore','pipe','inherit'],env:{...process.env,PARENO_ADVANCED_MORPHOLOGY:'1'}});
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server startup timeout')),15000);server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));server.stdout.once('data',()=>{clearTimeout(t);resolve()})});
 async function lookup(flags){const r=await fetch(origin+'/api/lexical',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({term,locale,...flags})});assert.equal(r.status,200);return r.json()}
 const exact=await lookup({});assert.equal(exact.advancedAnalysis,undefined);
 const analysis=await lookup({advanced:true});assert.equal(analysis.advancedStatus,'candidate-only');assert.ok(analysis.advancedAnalysis.some(a=>a.source===source&&a.lemmaCandidate));assert.equal(analysis.morphology,undefined);
 const expanded=await lookup({advanced:true,expand:true});assert.equal(expanded.queryTerm,term);assert.ok(expanded.morphology.some(a=>a.form===lemma&&a.source===source));assert.ok(expanded.senses.some(s=>s.term===lemma&&s.match?.method==='expanded'));
 const key=s=>JSON.stringify([s.source,s.version,s.digest,s.id]);
 assert.ok(exact.senses.every(s=>expanded.senses.some(t=>key(s)===key(t))));
 assert.equal(new Set(expanded.senses.map(key)).size,expanded.senses.length);
 assert.equal(expanded.semanticOrder,undefined);
 console.log(JSON.stringify({scope:'actual model and supplemental dictionary loopback integration',locale,term,lemma,exactRecords:exact.senses.length,expandedRecords:expanded.senses.length,modelRecords:expanded.advancedAnalysis.length}));
}finally{server.kill()}
