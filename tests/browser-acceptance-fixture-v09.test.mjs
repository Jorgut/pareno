import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Private Beta controlled article uses actual bundled headwords',()=>{
 const html=read('website/public/lab/browser-acceptance.html'),glossary=JSON.parse(read('browser-extension/daily-glossary.json'));
 const article=html.match(/<article[^>]*>([\s\S]*?)<\/article>/)[1];
 const words=new Set(article.toLowerCase().match(/[a-z]+/g)),terms=new Set(glossary.entries.map(x=>x.term));
 for(const t of ['coherent','rationale','empirical','hypothesis','methodology','assumption','ambiguous','premise','inference','concise','counterargument','nuance']){assert.ok(words.has(t));assert.ok(terms.has(t),t+' must remain bundled')}
 assert.doesNotMatch(html,/<(?:script|iframe|form)\b/i);assert.doesNotMatch(html,/(?:src|href)\s*=\s*["']https?:/i);
});
