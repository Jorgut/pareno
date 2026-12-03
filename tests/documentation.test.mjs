import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8');
const paths=['README.md','README.zh-CN.md','docs/design/visual-identity-v0.10.md'];
const images=['hero','reading-concept','conversation-concept','dictionary-concept','architecture','data-flow'].map(n=>'assets/v0.10/'+n+'.svg');
function localRefs(text){
 const withoutCode=text.replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm,'');
 return [...withoutCode.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)].map(m=>m[1]??m[2]).filter(p=>!(/^(?:[a-z]+:|#|\/\/)/i.test(p)));
}
test('both READMEs and visual provenance resolve every relative link and image',()=>{
 for(const p of paths){
  const refs=localRefs(read(p));
  assert.ok(refs.length>=10,p);
  for(const ref of refs){const target=resolve(root,dirname(p),decodeURIComponent(ref.split('#')[0]));assert.ok(target.startsWith(root),p+': unsafe link '+ref);assert.ok(existsSync(target),p+': missing '+ref)}
 }
 for(const p of paths.slice(0,2))for(const image of images)assert.ok(read(p).includes(image),p+': missing '+image);
 assert.ok(read('README.md').includes('README.zh-CN.md'));assert.ok(read('README.zh-CN.md').includes('README.md'));
});
test('new visuals are nonempty self-contained accessible SVG files',()=>{
 for(const p of images){const s=read(p);assert.ok(statSync(resolve(root,p)).size>500);assert.match(s,/^<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]*viewBox="0 0 1200 \d+"/);assert.match(s,/<title id="title">[^<]+<\/title>/);assert.match(s,/<desc id="desc">[^<]+<\/desc>/);assert.ok(s.trim().endsWith('</svg>'));assert.doesNotMatch(s,/<script\b|<foreignObject\b|(?:href|src)="(?:https?:|\/\/)/i);assert.equal(new Set([...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])).size,[...s.matchAll(/\bid="([^"]+)"/g)].length)}
});
test('both languages disclose development status and commercial rating boundaries',()=>{
 const en=read('README.md'),cn=read('README.zh-CN.md');
 for(const s of [en,cn])for(const marker of ['0.9.0','0.9.23','V0.10','Lexile','ATOS','ACTFL','ECDICT','CMUdict','WordNet','Learning Log','PR #12'])assert.ok(s.includes(marker),marker);
 assert.match(en,/not a native ChatGPT screenshot/i);assert.match(cn,/非 ChatGPT 原生界面截图/);
});
