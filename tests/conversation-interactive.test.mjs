import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const template=readFileSync(new URL('../skills/pareno-conversation/references/interactive.html',import.meta.url),'utf8');
function fixture(local=true){
 const elements={}, calls=[], actions=['word','def','ex','close','known','study','undo'];
 class Element {
  children=[];dataset={};hidden=false;
  append(...x){this.children.push(...x)}
  replaceChildren(){this.children=[]}
  focus(){} setAttribute(){} addEventListener(){}
  style={};classList={add(){}};
 }
 const q=k=>elements[k]??=new Element();
 const button=a=>q('[data-act='+a+']');
 const root=new Element();root.querySelector=q;
 root.querySelectorAll=()=>actions.map(a=>{const b=button(a);b.dataset.act=a;b.textContent=a;return b});
 const document={getElementById:()=>root,createElement:()=>new Element()};
 const window={addEventListener(){},speechSynthesis:{cancel(){},getVoices:()=>[{lang:'en-US',localService:local}],speak:u=>calls.push(u)}};
 class SpeechSynthesisUtterance{constructor(t){this.text=t}}
 runInNewContext(template.split('<script>')[1].split('</script>')[0],{window,document,SpeechSynthesisUtterance,setTimeout(){}},{timeout:500});
 return {calls,click:a=>button(a).onclick(),q,pairs:()=>q('.answer').children.filter(c=>c.className==='pair'),status:()=>q('[role=status]').textContent};
}
test('word playback and dictionary playback target separate strings',()=>{
 const t=fixture(); t.q('aside').hidden=true;
 const [word,gloss]=t.pairs()[0].children;
 word.onclick();assert.equal(t.calls[0].text,'concentrate');assert.ok(t.q('aside').hidden);
 gloss.onclick();assert.equal(t.q('aside').hidden,false);
 t.click('def');t.click('ex');assert.equal(t.calls[1].text,t.q('.def').textContent);
 assert.equal(t.q('.ex').textContent,'“'+t.calls[2].text+'”');
 t.click('close');t.calls[2].onend();assert.doesNotMatch(t.status(),/朗读结束/);
});
test('remote-only voice never receives text, dictionary remains usable',()=>{
 const t=fixture(false);t.pairs()[0].children[0].onclick();assert.equal(t.calls.length,0);assert.match(t.status(),/无法发音/);
 t.pairs()[0].children[1].onclick();assert.equal(t.q('.headword').textContent,'concentrate');
});
test('review, hide, restore, isolated next reply',()=>{
 const t=fixture();const open=()=>t.pairs()[0].children[1].onclick();
 open();t.click('study');open();assert.match(t.status(),/待复习/);
 t.click('known');assert.equal(t.pairs().length,2);assert.equal(fixture().pairs().length,3);
 t.click('undo');assert.equal(t.pairs().length,3);open();assert.doesNotMatch(t.status(),/待复习/);
});
