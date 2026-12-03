import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {OfflineDictionary,parseWNDB} from '../src/dictionary.ts';
const dir=process.argv[2];if(!dir)throw Error('Pass extracted WNDB directory');
const names=['data.noun','data.verb','data.adj','data.adv'];
const dict=new OfflineDictionary();let synsets=0;const start=performance.now();
for(const name of names){const id='oewn2025:'+name;const text=readFileSync(join(dir,name),'utf8');const rows=parseWNDB(text,id);const count=new Set(rows.map(r=>r.id)).size;assert.ok(count>0);synsets+=count;dict.add({id,name:'Open English WordNet',version:'2025',url:'https://en-word.net/downloads',license:'CC BY 4.0 + Princeton WordNet License',attribution:'Open English WordNet Team and Princeton WordNet',localOnly:true},rows);console.log(name,JSON.stringify({synsets:count,lemmaSenses:rows.length}))}
assert.ok(synsets>=100000&&synsets<=112000,'Unexpected core synset count');
assert.ok(dict.lookup('bank','noun').length>1);
assert.ok(dict.lookup('evaluate','verb').length>0);
const loadMs=performance.now()-start,lookupStart=performance.now();
for(let i=0;i<10000;i++)dict.lookup(i%2?'evaluate':'bank','noun');
console.log(JSON.stringify({source:'OEWN 2025 official WNDB archive',synsets,lemmaSenses:dict.size,loadMs,lookup10000Ms:performance.now()-lookupStart,heapUsedBytes:process.memoryUsage().heapUsed}));
