#!/usr/bin/env node
// D06.4: natural-text coverage baseline, not CEFR or semantic accuracy.
// Only aggregate metrics and publication metadata leave this process.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {createGradeEvidenceRegistry} from '../browser-extension/shared/grade-evidence-v010.mjs';
const sources=[
 {doi:'10.1371/journal.pone.0348150',title:'Improving restoration heuristics to support anadromous fish passage',attribution:'Jardine et al. (2026), PLOS One',license:'CC0-1.0'},
 {doi:'10.1371/journal.pone.0339212',title:'From fragmentation to resilience: Connectivity and habitat diversity as drivers of fish persistence in California watersheds',attribution:'Howard et al. (2025), PLOS One',license:'CC-BY-4.0'}
];
const sha=b=>createHash('sha256').update(b).digest('hex');
const [recordsPath,indexPath]=process.argv.slice(2);
assert.ok(recordsPath&&indexPath,'Supply local grade evidence and pinned dictionary index');
const grades=createGradeEvidenceRegistry(JSON.parse(await readFile(recordsPath,'utf8')));
const manifestBytes=await readFile(join(indexPath,'manifest.json'));
assert.equal(sha(manifestBytes),'b9c8d003d59fbd4afb1f54499539e2c7006cb523cf35c59f5cf708e26dfc3b32');
const manifest=JSON.parse(manifestBytes),forms=new Set();
for(const sh of manifest.shards){const b=await readFile(join(indexPath,sh.file));assert.equal(sha(b),sh.sha256);for(const term of Object.keys(JSON.parse(b)))forms.add(term)}
assert.equal(forms.size,80969);
const levels=['A1','A2','B1','B2','C1','C2'];
function measure(words){
 const counts={A1:0,A2:0,B1:0,B2:0,C1:0,C2:0,conflict:0,ungraded:0},coverage={tokens:words.length,dictionaryExact:0,dictionaryAndConsistentGrade:0,gradeEvidence:0};
 for(const w of words){const g=grades.lookup(w),known=forms.has(w);counts[g.grade??(g.status==='conflict'?'conflict':'ungraded')]++;coverage.dictionaryExact+=Number(known);coverage.dictionaryAndConsistentGrade+=Number(known&&g.grade!==null);coverage.gradeEvidence+=Number(g.evidence.length>0)}
 return {...coverage,counts,exactCoverage:coverage.dictionaryExact/words.length,consistentGradeCoverage:coverage.dictionaryAndConsistentGrade/words.length,abovePreference:Object.fromEntries(levels.map((l,i)=>[l,levels.slice(i+1).reduce((n,k)=>n+counts[k],0)]))};
}
const results=[];
for(const source of sources){
 const url=new URL('https://api.plos.org/search');
 url.search=new URLSearchParams({q:'id:"'+source.doi+'"',fq:'doc_type:full',fl:'id,title_display,abstract',rows:'1',wt:'json'}).toString();
 const response=await fetch(url,{signal:AbortSignal.timeout(45000),redirect:'error',headers:{'User-Agent':'PARENO research coverage audit'}});
 assert.ok(response.ok,'PLOS API HTTP '+response.status);
 const raw=await response.text();assert.ok(raw.length<200000);
 const doc=JSON.parse(raw).response;
 assert.equal(doc.numFound,1);assert.equal(doc.docs[0].id,source.doi);
 const d=doc.docs[0];assert.equal(d.title_display,source.title);
 const text=Array.isArray(d.abstract)?d.abstract.join(' '):d.abstract;
 assert.ok(typeof text==='string'&&text.length>=300&&text.length<10000,'Invalid abstract');
 // Ignore markup rather than count HTML tags as terms. ASCII exact-form scope only.
 const plain=text.replace(/<[^>]*>/g,' ').replace(/&[a-zA-Z0-9#]+;/g,' ').normalize('NFC');
 const words=plain.toLowerCase().match(/[a-z]+(?:['-][a-z]+)*/g)||[];
 assert.ok(words.length>=80);
 results.push({...source,url:'https://doi.org/'+source.doi,contentSHA256:sha(Buffer.from(text)),tokenOccurrences:measure(words),uniqueForms:measure([...new Set(words)])});
}
const report={schema:1,scope:'Two real English scientific abstracts; exact ASCII token coverage, not actual annotation recall, CEFR accuracy, independent human evaluation or website compatibility',sourceProvider:'PLOS Search API',rightsStatus:'article-level publisher notices reviewed; no raw passages redistributed',documents:results,independentHumanLabels:0,releaseApproved:false};
await mkdir('artifacts/dictionary-v010/d06',{recursive:true});
await writeFile('artifacts/dictionary-v010/d06/natural-reading-coverage.json',JSON.stringify(report,null,2));
console.log('Natural reading coverage baseline',JSON.stringify(report));
