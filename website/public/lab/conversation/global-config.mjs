// Local composition only. Never edits account settings.
export const LIMITS=[1500,5000];
export const START='[PARENO Global V0.3c]',END='[/PARENO Global]';
export function composeGlobal(existing,addition,limit,reviewed=false){
 if(typeof existing!=='string'||typeof addition!=='string'||!LIMITS.includes(limit))throw Error('Invalid input or limit');
 if(!addition.startsWith(START)||!addition.endsWith(END))throw Error('Invalid PARENO block');
 if(existing.includes('[PARENO Global')||existing.includes(END))throw Error('Existing PARENO block: review and remove it manually before adding the new version.');
 const combined=existing+(existing?'\n\n':'')+addition;
 // UTF-16 length is conservative for non-BMP text. Host UI is authoritative.
 return {combined,length:combined.length,limit,overLimit:combined.length>limit,copyAllowed:reviewed===true&&combined.length<=limit};
}
