// Local, dependency-free, bounded heuristic detector. Not a calibrated classifier.
// No account inference, geolocation, remote calls or automatic profile mutations.
export const LOCALES=['en','zh-Hans','zh-Hant','ru','ja','ko','es','fr','de','ar','he'];
export const LEVELS=['A1','A2','B1','B2','C1','C2'];
export function locale(tag){
 if(typeof tag!=='string'||tag.length>64||!/^[A-Za-z0-9-]+$/.test(tag))throw Error('Invalid locale');
 const l=new Intl.Locale(Intl.getCanonicalLocales(tag)[0]);
 if(l.baseName!==l.toString()||l.language==='und')throw Error('Use a specific base language tag');
 return l.toString();
}
export const language=tag=>new Intl.Locale(locale(tag)).language;
export function script(tag){return new Intl.Locale(locale(tag)).maximize().script??null}
export function direction(tag){return ['Arab','Hebr','Syrc','Thaa','Nkoo','Adlm','Rohg','Mand','Samr','Mend'].includes(script(tag))?'rtl':'ltr'}
export function compatible(a,b){return language(a)===language(b)&&script(a)===script(b)}
const LATIN={
 en:'the and is are was were with this that from have how what which should would want learn english help please design interface improve user people language',
 es:'el la los las una uno que con para por del quiero aprender español lengua cómo mejorar diseño usuarios',
 fr:'le les une des dans avec pour est sont cette je veux apprendre français langue comment améliorer interface utilisateurs',
 de:'der die das den dem ein eine und ist sind mit für ich möchte lernen deutsch sprache wie verbessern benutzer',
};
const WORDS=Object.fromEntries(Object.entries(LATIN).map(([k,v])=>[k,new Set(v.split(' '))]));
const latinRE=/\p{Script=Latin}/u,hanRE=/\p{Script=Han}/u,kanaRE=/[\p{Script=Hiragana}\p{Script=Katakana}]/u,hangulRE=/\p{Script=Hangul}/u,cyrRE=/\p{Script=Cyrillic}/u,arabRE=/\p{Script=Arabic}/u,hebrRE=/\p{Script=Hebrew}/u;
// Shared Japanese shinjitai such as 学 and 体 do not distinguish Chinese.
const simplified=/[这们语简现设认过习识]/gu,traditional=/[這們語設認過習識灣與]/gu;
const markers=(text,re)=>new Set(text.match(re)||[]).size;
const result=(code,confidence,reason)=>({code,confidence,reason});
export function detectText(input){
 if(typeof input!=='string'||input.length>20000)throw Error('Text limit: 20000 UTF-16 units');
 // Ignore fenced/inline code and URLs; quotation contents do not confer learning intent.
 const s=input.replace(/\x60{3}[\s\S]*?\x60{3}/g,' ').replace(/\x60[^\x60]*\x60/g,' ').replace(/https?:\/\/\S+/g,' ');
 const letters=[...s].filter(c=>/\p{L}/u.test(c));
 if(letters.length<4)return {status:'unknown',language:null,candidates:[],reason:'short input'};
 const groups={latin:'',east:'',ko:'',cyr:'',arab:'',hebr:'',other:''};
 for(const c of s){let k=latinRE.test(c)?'latin':hanRE.test(c)||kanaRE.test(c)?'east':hangulRE.test(c)?'ko':cyrRE.test(c)?'cyr':arabRE.test(c)?'arab':hebrRE.test(c)?'hebr':/\p{L}/u.test(c)?'other':null;for(const key of Object.keys(groups))groups[key]+=k===key?c:' ';}
 const out=[];
 const count=x=>[...x].filter(c=>/\p{L}/u.test(c)).length;
 if(count(groups.latin)>=4){const tokens=new Set(groups.latin.toLowerCase().match(/\p{L}+/gu)||[]);const scores=Object.entries(WORDS).map(([code,words])=>[code,[...tokens].filter(t=>words.has(t)).length]).sort((a,b)=>b[1]-a[1]);if(scores[0][1]>=2&&scores[0][1]-scores[1][1]>=2)out.push(result(scores[0][0],scores[0][1]>=4?'strong':'tentative','distinct lexical markers'));else out.push(result(null,'unknown','ambiguous Latin text'));}
 if(count(groups.east)>=3){const t=groups.east;if(kanaRE.test(t))out.push(result('ja','strong','kana evidence'));else if(markers(t,simplified)>=2&&markers(t,traditional)===0)out.push(result('zh-Hans','tentative','Han with simplified markers'));else if(markers(t,traditional)>=2&&markers(t,simplified)===0)out.push(result('zh-Hant','tentative','Han with traditional markers'));else out.push(result(null,'unknown','Han-only or mixed script ambiguity'));}
 if(count(groups.ko)>=3)out.push(result('ko','strong','Hangul evidence'));
 if(count(groups.cyr)>=4){const t=groups.cyr.toLowerCase();if(/[іїєґў]/u.test(t))out.push(result(null,'unknown','unsupported or ambiguous Cyrillic'));else if(/(?:^|\s)(?:я|это|что|как|для|хочу|учить|русский|можно|привет|архитектура)(?:\s|$)/u.test(t))out.push(result('ru','tentative','Russian lexical markers'));else out.push(result(null,'unknown','ambiguous Cyrillic'));}
 if(count(groups.arab)>=4){const t=groups.arab;if(/[پچژگ]/u.test(t))out.push(result(null,'unknown','unsupported or ambiguous Arabic script'));else if(/(?:^|\s)(?:أنا|أريد|تعلم|اللغة|هذا|هذه|كيف|من|في|العمارة)(?:\s|$)/u.test(t))out.push(result('ar','tentative','Arabic lexical markers'));else out.push(result(null,'unknown','ambiguous Arabic script'));}
 if(count(groups.hebr)>=4){const t=groups.hebr;if(/(?:^|\s)(?:אני|רוצה|ללמוד|עברית|איך|זה|של|עם|אדריכלות)(?:\s|$)/u.test(t))out.push(result('he','tentative','Hebrew lexical markers'));else out.push(result(null,'unknown','ambiguous Hebrew script'));}
 if(count(groups.other)>=3)out.push(result(null,'unknown','unsupported script'));
 const known=[...new Set(out.map(x=>x.code).filter(Boolean))];
 if(out.length>1)return {status:'mixed',language:null,candidates:out,reason:'multiple script/lexical groups; do not select a dominant language'};
 if(known.length===1)return {status:out[0].confidence,language:known[0],candidates:out,reason:out[0].reason};
 return {status:'unknown',language:null,candidates:out,reason:out[0]?.reason??'insufficient evidence'};
}
const names={
 english:'en',英语:'en',英語:'en',中文:'zh-Hans',汉语:'zh-Hans',漢語:'zh-Hant',简体中文:'zh-Hans',繁體中文:'zh-Hant',chinese:'zh-Hans',russian:'ru',俄语:'ru',俄語:'ru',русский:'ru',japanese:'ja',日语:'ja',日本語:'ja',korean:'ko',韩语:'ko',한국어:'ko',spanish:'es',西班牙语:'es',español:'es',french:'fr',法语:'fr',français:'fr',german:'de',德语:'de',deutsch:'de',arabic:'ar',阿拉伯语:'ar',العربية:'ar',hebrew:'he',希伯来语:'he',עברית:'he',inglés:'en',anglais:'en',englisch:'en',английский:'en',영어:'en',الإنجليزية:'en',אנגלית:'en',francés:'fr',französisch:'fr',французский:'fr',フランス語:'fr',프랑스어:'fr',الفرنسية:'fr',צרפתית:'fr',alemán:'de',allemand:'de',немецкий:'de',ドイツ語:'de',독일어:'de',الألمانية:'de',גרמנית:'de',espagnol:'es',spanisch:'es',испанский:'es',スペイン語:'es',스페인어:'es',الإسبانية:'es',ספרדית:'es',japonés:'ja',japonais:'ja',japanisch:'ja',японский:'ja',일본어:'ja',اليابانية:'ja',יפנית:'ja',ruso:'ru',russe:'ru',russisch:'ru',ロシア語:'ru',러시아어:'ru',الروسية:'ru',רוסית:'ru',coréen:'ko',coreano:'ko',koreanisch:'ko',корейский:'ko',韓国語:'ko',الكورية:'ko',קוריאנית:'ko',chino:'zh-Hans',chinois:'zh-Hans',chinesisch:'zh-Hans',китайский:'zh-Hans',中国語:'zh-Hans',중국어:'zh-Hans',الصينية:'zh-Hans',סינית:'zh-Hans',árabe:'ar',arabe:'ar',arabisch:'ar',арабский:'ar',アラビア語:'ar',아랍어:'ar',ערבית:'ar',hebreo:'he',hébreu:'he',hebräisch:'he',иврит:'he',ヘブライ語:'he',히브리어:'he',العبرية:'he'};
const escapedNames=Object.keys(names).sort((a,b)=>b.length-a.length).join('|');
const explicitPatterns=[
 new RegExp('^I (?:want|would like) to (?:learn|study|practice) ('+escapedNames+')[.!。]?$','iu'),
 new RegExp('^我(?:想|希望|正在)(?:学习|练习|學習|練習)('+escapedNames+')[。！.!]?$','u'),
 new RegExp('^Quiero aprender ('+escapedNames+')[.!]?$','iu'),
 new RegExp('^Je veux apprendre (?:le |la |l[’\\x27])?('+escapedNames+')[.!]?$','iu'),
 new RegExp('^Ich möchte ('+escapedNames+') lernen[.!]?$','iu'),
 new RegExp('^Я хочу (?:учить|изучать) ('+escapedNames+')[.!]?$','iu'),
 new RegExp('^('+escapedNames+')を勉強したいです[。]?$','u'),
 new RegExp('^('+escapedNames+')를 배우고 싶어요[.]?$','u'),
 new RegExp('^أريد تعلم ('+escapedNames+')[.!]?$','u'),
 new RegExp('^אני רוצה ללמוד ('+escapedNames+')[.!]?$','u')
];
export function learningIntent(input){
 const s=input.trim();
 // Exact commands are language-neutral. Natural language is a deliberately limited whole-utterance recognizer.
 const cmd=s.match(/^PARENO learn ([A-Za-z0-9-]+)(?: support ([A-Za-z0-9-]+))?$/i);
 if(cmd){try{return {target:locale(cmd[1]),support:cmd[2]?locale(cmd[2]):null,basis:'explicit command'}}catch{return null}}
 for(const re of explicitPatterns){const m=s.match(re);if(m)return {target:names[m[1].toLowerCase()]??names[m[1]],support:null,basis:'explicit learning utterance'}}
 return null;
}
export function recommend({text,mode='Auto',active=null,primary=null,manualTarget=null,manualSupport=null}){
 if(!['Auto','Manual'].includes(mode))throw Error('Invalid mode');
 const detected=detectText(text);const intent=learningIntent(text);
 const configured=active?{target:locale(active.target),support:locale(active.support)}:null;
 if(mode==='Manual'){return {detected,intent,target:manualTarget?locale(manualTarget):null,support:manualSupport?locale(manualSupport):null,requiresConfirmation:true,reason:'manual selection; explicit confirmation required'};}
 if(intent){
  const target=locale(intent.target);
  const current=detected.status!=='mixed'?detected.language:null;
  const support=intent.support??(configured&&compatible(configured.target,target)?configured.support:null)??(primary?locale(primary):null)??(current&&!compatible(current,target)?current:null);
  return {detected,intent,target,support,requiresConfirmation:true,reason:'explicit learning request; inferred support is only a suggestion'};
 }
 return {detected,intent:null,target:configured?.target??null,support:configured?.support??null,requiresConfirmation:!configured,reason:configured?'retain confirmed profile; conversation language does not change learning goal':'no explicit learning intent; ordinary conversation'};
}
