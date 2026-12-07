// Only explicitly selected local system voices. No remote fallback.
export function localVoices(synth,locale){
 if(!synth||typeof synth.getVoices!=='function')return [];
 const wanted=new Intl.Locale(locale).maximize();
 return synth.getVoices().filter(v=>{if(v.localService!==true)return false;try{const tag=new Intl.Locale(v.lang).maximize();return tag.language===wanted.language&&tag.script===wanted.script}catch{return false}});
}
export function speakLocal(text,locale,voiceURI,synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance){
 if(typeof text!=='string'||!text.trim()||text.length>256||!synth||!Utterance)throw Error('Local speech unavailable.');
 const voice=localVoices(synth,locale).find(v=>v.voiceURI===voiceURI);if(!voice)throw Error('Select an available local voice.');
 const u=new Utterance(text);u.voice=voice;u.lang=voice.lang;synth.cancel();synth.speak(u);return u;
}
