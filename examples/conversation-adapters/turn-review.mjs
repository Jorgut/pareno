// Human-reviewed target and word senses, never infer playback from text.
export function reviewTurn({text,correction,previous=[],glosses=[],extrasRequested=false,interactiveObserved=null}){
 const flags=[];
 const plain=text.replace(/[*_#]/g,'').trim();
 if(correction&&!plain.startsWith(correction))flags.push('correction-first');
 if(!extrasRequested){
  if(/^(?:English )?(?:vocabulary|glossary|词汇表)\s*[:：]?\s*$/im.test(plain))flags.push('word-list');
  if(/^中文(?:翻译)?[:：].{8}/m.test(plain))flags.push('translation');
  if(glosses.some(k=>previous.includes(k)))flags.push('repeat-sense');
 }
 return {flags,interaction:interactiveObserved===true?'observed':interactiveObserved===false?'absent':'unverified'};
}
