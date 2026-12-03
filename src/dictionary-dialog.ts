import {App,Modal,Notice} from 'obsidian';
import {OfflineDictionary,parseWNDB,parseDictionaryCSV,parseDictionaryJSON,resolveSense,dictionarySenseId,type DictionarySense,type SenseMatcher} from './dictionary';
import {parseCMUdict,analyzeReadability,pronunciation,type PronunciationIndex} from './readability';
import {newLanguageProfile,recordWordFeedback,wordKey,type WordState} from './language-profile';
import {makeDictionaryLearningMarkdown} from './learning-log';

export class DictionarySession{
  dictionary=new OfflineDictionary();
  pronunciation:PronunciationIndex|null=null;
  profile={...newLanguageProfile(),enabled:true};
  clear(){this.dictionary=new OfflineDictionary();this.pronunciation=null;this.profile={...newLanguageProfile(),enabled:true}}
}
type Save=(entry:string)=>Promise<void>;
export class DictionaryDialog extends Modal{
  private revision=0;
  private closed=false;
  constructor(app:App,private session:DictionarySession,private selection:string,private save:Save,private matcher:SenseMatcher){super(app)}
  onOpen(){
    this.closed=false;const root=this.contentEl;root.empty();root.createEl('h2',{text:'PARENO · Dictionary & Readability'});
    root.createEl('p',{text:'Local data and session profile only. Choose a licensed file. Nothing is sent to the model unless you explicitly request AI matching.'});
    const importArea=root.createDiv();
    const field=(parent:HTMLElement,label:string,tag:'input'|'textarea'='input')=>{const l=parent.createEl('label',{text:label+' '});const input=document.createElement(tag);l.append(input);parent.createEl('div');return input};
    const file=field(importArea,'Dictionary file') as HTMLInputElement;file.type='file';
    const fmt=importArea.createEl('select');for(const [value,label] of [['wndb','WordNet WNDB'],['csv','CSV'],['json','JSON'],['cmu','CMUdict']])fmt.createEl('option',{value,text:label});
    const version=field(importArea,'Source and version') as HTMLInputElement;
    const url=field(importArea,'HTTPS source URL') as HTMLInputElement;
    const license=field(importArea,'License and attribution') as HTMLInputElement;
    const permission=field(importArea,'I have permission to use this file locally') as HTMLInputElement;permission.type='checkbox';
    const status=root.createEl('p',{attr:{role:'status'}});
    const load=importArea.createEl('button',{text:'Import locally'});
    load.onclick=async()=>{load.disabled=true;try{
      const selected=file.files?.[0];if(!selected||!version.value.trim()||!url.value.startsWith('https://')||!license.value.trim()||!permission.checked)throw Error('File, source/version, license and permission are required.');
      if(selected.size>80_000_000)throw Error('File too large.');
      const text=await selected.text();if(this.closed)return;
      if(fmt.value==='cmu'){this.session.pronunciation=parseCMUdict(text);status.setText('Loaded '+this.session.pronunciation.size+' pronunciation keys.')}
      else{const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));if(this.closed)return;const id=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');const rows=fmt.value==='wndb'?parseWNDB(text,id):fmt.value==='csv'?parseDictionaryCSV(text,id):parseDictionaryJSON(text,id);this.session.dictionary.add({id,name:version.value,version:version.value,url:url.value,license:license.value,attribution:license.value+' · '+url.value,localOnly:true},rows);status.setText('Local senses: '+this.session.dictionary.size)}
    }catch(e){status.setText(e instanceof Error?e.message:String(e))}finally{load.disabled=false}};
    const clear=root.createEl('button',{text:'Clear session dictionary and profile'});
    clear.onclick=()=>{this.revision++;this.session.clear();results.empty();status.setText('Session cleared. Saved Learning Log entries are unchanged.')};
    const lemma=field(root,'Word or phrase') as HTMLInputElement;
    if(this.selection.trim().length<=100)lemma.value=this.selection.trim();
    const context=field(root,'English prose / context','textarea') as HTMLTextAreaElement;context.value=this.selection;
    const metrics=root.createEl('button',{text:'Calculate local readability'});
    metrics.onclick=()=>{try{const r=analyzeReadability(context.value,this.session.pronunciation);status.setText(r?'Approximate FK grade '+r.fkGrade.toFixed(1)+' | Reading Ease '+r.readingEase.toFixed(1)+' | CMU coverage '+Math.round(r.pronunciationCoverage*100)+'% | '+r.warnings.join(', '):'No English prose detected.')}catch(e){status.setText(String(e))}};
    const find=root.createEl('button',{text:'Find offline'});
    const allow=field(root,'Allow sending this context and candidate definitions to my configured model for this request') as HTMLInputElement;allow.type='checkbox';
    const ai=root.createEl('button',{text:'Ask model only if ambiguous'});
    const results=root.createDiv();
    const render=async(useAI:boolean)=>{
      const token=++this.revision;
      if(useAI&&!allow.checked){status.setText('Explicit permission is required for model matching.');return}
      allow.checked=false;results.empty();find.disabled=true;ai.disabled=true;
      try{
        const term=lemma.value.trim();if(!term)throw Error('Enter a word or phrase.');
        const r=await resolveSense(this.session.dictionary,term,context.value,undefined,{matcher:this.matcher,consent:useAI});
        if(this.closed||token!==this.revision)return;
        status.setText(r.status+' · model requests: '+r.aiCalls);
        const ph=pronunciation(this.session.pronunciation,term);if(ph.length)results.createEl('p',{text:'US ARPAbet: '+ph.map(p=>p.join(' ')).join(' / ')});
        if(r.selected)results.createEl('p',{text:'Suggested sense (review): '+r.selected.definition});
        for(const s of r.hits.slice(0,30)){
          const card=results.createDiv();card.createEl('h4',{text:s.lemma+' · '+s.pos});
          card.createEl('p',{text:s.definition+(s.translation?' · '+s.translation:'')});
          if(s.example)card.createEl('p',{text:s.example});
          card.createEl('small',{text:s.source.name+' · '+s.source.version+' · '+s.source.attribution});
          const say=(text:string,label:string)=>{const voice=typeof window.speechSynthesis!=='undefined'?window.speechSynthesis.getVoices().find(v=>v.localService&&/^en(?:[-_]|$)/i.test(v.lang)):undefined;if(!voice)return;const b=card.createEl('button',{text:label});b.onclick=()=>{const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.onerror=()=>new Notice('Local speech failed.');window.speechSynthesis.cancel();window.speechSynthesis.speak(u)}};
          say(s.lemma,'Play word');say(s.definition,'Play definition');if(s.example)say(s.example,'Play example');
          const sense=dictionarySenseId(s);const known=this.session.profile.words[wordKey(s.lemma,sense)];const note=card.createEl('p',{text:known?'Session: '+known.state:'Not marked'});
          for(const state of ['known','unfamiliar'] as const){const b=card.createEl('button',{text:'Save '+state});b.onclick=async()=>{b.disabled=true;try{await this.save(makeDictionaryLearningMarkdown(s.lemma,sense,state));this.session.profile=recordWordFeedback(this.session.profile,{term:s.lemma,sense,state,at:new Date().toISOString()});note.setText('Saved to Learning Log: '+state)}catch(e){new Notice(String(e))}finally{b.disabled=false}}}
        }
        if(!r.hits.length)results.createEl('p',{text:'No local dictionary entry. No definition invented.'});
        if(r.hits.length>30)results.createEl('p',{text:'Showing first 30 senses.'});
      }catch(e){if(!this.closed)status.setText(String(e))}finally{if(!this.closed){find.disabled=false;ai.disabled=false}}
    };
    find.onclick=()=>{void render(false)};ai.onclick=()=>{void render(true)};
  }
  onClose(){this.closed=true;this.revision++;if(typeof window.speechSynthesis!=='undefined')window.speechSynthesis.cancel();this.contentEl.empty()}
}
