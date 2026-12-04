import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {HOSTS,negotiate,segments,reconstruct,basicText,buildTransfer,validateTransfer} from '../examples/conversation-adapters/protocol.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const cases=read('../docs/research/conversation-v0.2/cases.json');
const matrix=read('../docs/research/conversation-v0.2/platforms.json').platforms;
test('documented hosts have guides and no live certification',()=>{
 assert.deepEqual(matrix.map(x=>x.id),HOSTS);
 for(const host of matrix){assert.equal(host.liveStatus,'not-run');assert.ok(existsSync(new URL(host.guide,new URL('../docs/research/conversation-v0.2/platforms.json',import.meta.url))))}
});
for(const host of HOSTS)test(host+': ten identical local cases, fail-closed Basic',()=>{
 assert.deepEqual(negotiate(host),{tier:'Basic',ruby:false,details:false,audio:false});
 for(const c of cases){
  const candidates=c.terms.map(([exact,gloss])=>({exact,gloss,lemma:exact.toLowerCase(),senseId:'synthetic:'+exact.toLowerCase(),start:c.text.indexOf(exact),end:c.text.indexOf(exact)+exact.length}));
  const r=segments({text:c.text,enabled:!c.disabled,clean:!!c.clean,protectedRanges:c.protected??[],candidates});
  assert.equal(reconstruct(r),c.text);
  const output=basicText(r);
  assert.equal(output.split('\n').length,c.text.split('\n').length);
  if(c.clean||c.disabled||c.id==='C04'||c.id==='C06')assert.equal(output,c.text);
  else if(c.terms.length)assert.ok(r.some(s=>s.kind==='hint'),c.id);
 }
});
test('evidence must match actual host; Native and audio independent',()=>{
 const e={host:'chatgpt-chat',reviewed:true,current:true,evidenceId:'synthetic-test-only',clientVersion:'test',device:'test',inlineFlow:true,details:true};
 assert.equal(negotiate('claude',e).tier,'Basic');assert.equal(negotiate('chatgpt-chat',{...e,current:false}).tier,'Basic');
 assert.equal(negotiate('chatgpt-chat',e).tier,'Enhanced');
 assert.deepEqual(negotiate('chatgpt-chat',{...e,ruby:true,ownedOrPermitted:true}),{tier:'Native',ruby:true,details:true,audio:false});
 assert.equal(negotiate('chatgpt-chat',{...e,localAudioVerified:true}).audio,true);
});
test('protected and malformed spans never modify source, unknown protection fails closed',()=>{
 const text='A😀 word\ncode',candidates=[{start:1,end:2,exact:text.slice(1,2),gloss:'bad'},{start:4,end:8,exact:'word',gloss:'词',lemma:'word',senseId:'fixture:word'},{start:9,end:13,exact:'code',gloss:'注释',lemma:'code',senseId:'fixture:code'}];
 assert.equal(basicText(segments({text,enabled:true,candidates})),text);
 const r=segments({text,enabled:true,protectedRanges:[[9,13]],candidates});
 assert.equal(reconstruct(r),text);assert.equal(basicText(r),'A😀 word (词)\ncode');
 assert.equal(basicText(segments({text,enabled:true,protectedRanges:[],candidates:[{...candidates[1],gloss:'bad\nhint'}]})),text);
 assert.equal(basicText(segments({text,enabled:true,protectedRanges:[],candidates:[{...candidates[1],known:true}]})),text);
});
const settings={manualReading:'B1',correction:'all',density:'adaptive'};
const sense={term:'bank',sourceId:'test-dictionary',sourceVersion:'1',senseId:'river-edge',state:'known',at:'2026-12-05T00:00:00.000Z'};
test('portable envelope requires consent, rejects data leakage and preserves versioned sense identity',()=>{
 assert.throws(()=>buildTransfer({consent:false,settings,words:[sense]}));
 const env=buildTransfer({consent:true,settings,words:[sense,{...sense,senseId:'finance',state:'unfamiliar'},{...sense,sourceVersion:'2'}]});
 assert.equal(env.words.length,3);assert.deepEqual(validateTransfer(env),env);
 assert.throws(()=>validateTransfer({...env,rawChat:'private'}));
 assert.throws(()=>buildTransfer({consent:true,settings,words:[{...sense,definition:'private text'}]}));
 assert.throws(()=>buildTransfer({consent:true,settings,words:[sense,{...sense,state:'unfamiliar'}]}));
 assert.throws(()=>buildTransfer({consent:true,settings,words:[{...sense,senseId:'unspecified'}]}));
});

test('research index links and missing semantic identity are checked',()=>{
 const page=new URL('../docs/research/conversation-v0.2/README.md',import.meta.url);
 const md=readFileSync(page,'utf8');
 for(const m of md.matchAll(/\]\(([^)]+)\)/g)){if(!/^https?:/.test(m[1]))assert.ok(existsSync(new URL(m[1],page)),m[1]);}
 const text='Read words.';assert.equal(basicText(segments({text,enabled:true,protectedRanges:[],candidates:[{start:5,end:10,exact:'words',gloss:'单词'}]})),text);
});
