import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {parseDailyPack} from '../browser-extension/daily-bilingual-pack.mjs';
import {installGradePack,GRADE_KEY} from '../browser-extension/daily-grade-pack.mjs';
const raw=await readFile('tests/fixtures/daily-quality-v052.json'),fixture=JSON.parse(raw);
const bundle=await readFile('browser-extension/daily-reader-bundle.js','utf8');
const pack=await parseDailyPack(new Uint8Array(await readFile(process.env.PARENO_ECDICT_CANDIDATE)));
const store={};await installGradePack({set:async v=>Object.assign(store,v)},new Uint8Array(await readFile(process.env.PARENO_CEFR_PACK)),true);
const profiles=[{id:'bundled-unset',level:'unset',bilingual:false,grade:false},{id:'candidate-unset',level:'unset',bilingual:true,grade:false},{id:'candidate-A1',level:'A1',bilingual:true,grade:true},{id:'candidate-B2',level:'B2',bilingual:true,grade:true}];
const server=createServer((_,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><main><article id="article"></article></main>')});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const report={schema:1,fixtureSHA256:createHash('sha256').update(raw).digest('hex'),bundleSHA256:createHash('sha256').update(bundle).digest('hex'),scope:fixture.scope,profiles:[]};
try{browser=await chromium.launch();for(const profile of profiles){const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
 const settings={parenoDailySites:[],languagePrefs:{target:'en',support:'zh-Hans'},readingPrefs:{level:profile.level,density:60,unknownGrades:true},...(profile.bilingual?{parenoDailyBilingualV1:pack}:{}),...(profile.grade?{parenoDailyGradesV1:store[GRADE_KEY]}:{})};
 await page.evaluate(settings=>{globalThis.chrome??={};Object.defineProperty(chrome,'storage',{configurable:true,value:{local:{get:async keys=>structuredClone(Array.isArray(keys)?Object.fromEntries(keys.filter(k=>k in settings).map(k=>[k,settings[k]])):settings)},onChanged:{addListener:()=>{}}}})},settings);
 await page.addScriptTag({content:bundle});await page.waitForFunction(()=>typeof globalThis.__parenoDailyControl==='function');
 const cases=[];
 for(const item of fixture.cases){const actual=await page.evaluate(async item=>{await globalThis.__parenoDailyControl('paused');const article=document.querySelector('#article');if(item.html)article.innerHTML=item.html;else{const p=document.createElement('p');p.textContent=item.text;article.replaceChildren(p)}
 const before=article.innerHTML,status=await globalThis.__parenoDailyControl('once'),marks=[...article.querySelectorAll('[data-pareno-daily-v051]')].map(e=>({term:e.getAttribute('data-pareno-daily-v051'),gloss:e.textContent,context:e.title.includes('suggested by local context cue')}));
 await globalThis.__parenoDailyControl('paused');return {status:status.state,marks,restored:article.innerHTML===before}},item);
 assert.ok(['annotated','no-matches','no-readable-root','no-readable-text'].includes(actual.status),'Reader failure '+item.id+': '+actual.status);assert.ok(actual.restored,'Original markup not restored '+item.id);
 const targets=item.targets.map(t=>{const found=actual.marks.find(m=>t.ids.includes(m.term));const glossOK=!!found&&t.gloss.some(g=>found.gloss.includes(g))&&!(t.avoid||[]).some(g=>found.gloss.includes(g));return {term:t.term,matched:!!found,glossProxy:glossOK,contextRequired:!!t.context,contextPass:!!t.context&&glossOK&&found.context,abstentionRequired:!!t.abstain,abstentionPass:!!t.abstain&&!!found&&!found.context,actual:found?{term:found.term,context:found.context}:null}});
 const forbidden=actual.marks.filter(m=>item.forbiddenAll||(item.forbidden||[]).includes(m.term));
 const unjudged=actual.marks.filter(m=>!item.targets.some(t=>t.ids.includes(m.term))&&!forbidden.includes(m));cases.push({id:item.id,group:item.group,targets,forbidden:forbidden.map(m=>m.term),unjudged:unjudged.map(m=>m.term),annotationCount:actual.marks.length});
 }
 const all=cases.flatMap(c=>c.targets),summarize=rows=>({targets:rows.length,matched:rows.filter(t=>t.matched).length,glossProxy:rows.filter(t=>t.glossProxy).length,contextRequired:rows.filter(t=>t.contextRequired).length,contextPass:rows.filter(t=>t.contextPass).length,abstentionRequired:rows.filter(t=>t.abstentionRequired).length,abstentionPass:rows.filter(t=>t.abstentionPass).length});
 const summary={...summarize(all),forbidden:cases.reduce((n,c)=>n+c.forbidden.length,0),unjudged:cases.reduce((n,c)=>n+c.unjudged.length,0),annotations:cases.reduce((n,c)=>n+c.annotationCount,0),byGroup:Object.fromEntries([...new Set(cases.map(c=>c.group))].map(g=>[g,summarize(cases.filter(c=>c.group===g).flatMap(c=>c.targets))]))};
 report.profiles.push({profile,summary,cases});console.log(JSON.stringify({profile:profile.id,...summary}));for(const c of cases)if(c.forbidden.length||c.targets.some(t=>t.matched&&!t.glossProxy))console.log(JSON.stringify({profile:profile.id,case:c.id,forbidden:c.forbidden,glossProxyFailures:c.targets.filter(t=>t.matched&&!t.glossProxy).map(t=>({term:t.term,actual:t.actual}))}));await page.close();
 }
 await mkdir('artifacts/browser-quality-v052',{recursive:true});await writeFile('artifacts/browser-quality-v052/report.json',JSON.stringify(report,null,2)+'\n');
 // Quality failures recorded, not tuned away or hidden. No release gate based on unreviewed proxy labels.
 console.log('Frozen challenge evaluation finished. Human review required; unjudged annotations are not false positives.');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
