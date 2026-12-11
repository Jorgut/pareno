import {App,Modal,Platform} from 'obsidian';
import {LEXICAL_LOCALES,LexicalLocale,localLexical} from './local-lexical';

export class LocalLexicalModal extends Modal {
  private generation=0;
  constructor(app:App,private readonly selection:string){super(app);}
  onOpen(){
    const el=this.contentEl;el.empty();
    el.createEl('h2',{text:'PARENO · Local dictionary (research)'});
    el.createEl('p',{text:'Only the word or short phrase below is sent to the explicitly running localhost service. No note content, remote provider or learning profile changes.'});
    if(!Platform.isDesktopApp){el.createEl('p',{text:'Local research service is supported on desktop only.'});return;}
    const term=el.createEl('input',{type:'text',value:this.selection.length<=256?this.selection:''});term.maxLength=256;term.setAttribute('aria-label','Term');term.dir='auto';term.style.width='100%';
    const label=el.createEl('label',{text:'Source language '});const locale=label.createEl('select');for(const l of LEXICAL_LOCALES){const o=locale.createEl('option',{text:l});o.value=l;}
    const expandLabel=el.createEl('label',{text:' Expand word forms '});const expand=expandLabel.createEl('input',{type:'checkbox'});
    const advancedLabel=el.createEl('label',{text:' Korean / Arabic model '});const advanced=advancedLabel.createEl('input',{type:'checkbox'});
    const sync=()=>{advanced.disabled=!['ko','ar'].includes(locale.value);if(advanced.disabled)advanced.checked=false;};
    locale.onchange=sync;sync();
    const button=el.createEl('button',{text:'Look up locally'});
    const status=el.createEl('p');status.setAttribute('role','status');
    const results=el.createDiv();results.style.maxHeight='380px';results.style.overflowY='auto';
    button.onclick=async()=>{
      const g=++this.generation;results.empty();button.disabled=true;status.setText('Looking up local research resources...');
      try{
        const data=await localLexical(term.value,locale.value as LexicalLocale,expand.checked,advanced.checked);
        if(g!==this.generation)return;
        status.setText(`Sources: ${data.resources.join(', ')||'none'}. Unavailable: ${data.unavailable.join(', ')||'none'}. ${data.advancedStatus||''}`);
        for(const s of data.senses){
          const card=results.createEl('article');const h=card.createEl('h3',{text:s.term});h.dir='auto';
          card.createEl('small',{text:[s.source,s.license,s.kind==='translation'?'Translation equivalents, not definitions':s.kind==='definition'?'Learner definition':'Dictionary candidate',s.match?.method==='expanded'?'Expanded form: '+s.match.form:''].filter(Boolean).join(' · ')});
          for(const d of s.definitions)card.createEl('p',{text:d});
          card.createEl('small',{text:s.attribution});
        }
        if(data.grades.length){results.createEl('h3',{text:'CEFR-J headword/POS grades, not learner proficiency'});for(const v of data.grades)results.createEl('p',{text:`${v.term} · ${v.pos} · ${v.level} · ${v.attribution}`});}
      }catch(e){if(g===this.generation)status.setText((e as Error).message);}
      finally{if(g===this.generation)button.disabled=false;}
    };
  }
  onClose(){this.generation++;this.contentEl.empty();}
}
