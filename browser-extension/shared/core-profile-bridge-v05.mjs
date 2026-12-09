// Portable settings projection; does not replace either host's complete profile.
import {readingPreference} from './reading-policy-v05.mjs';
const locales=['en','zh-Hans','zh-Hant','es','fr','de','ru','ja','ko','ar','he'];
export const CORE_CHANNELS=Object.freeze(['reader','writer','conversation','browser']);
function language(x){if(!locales.includes(x))throw Error('Unsupported language');return x}
export function createCoreSettings({target,support,reading},consent){
 if(consent!==true)throw Error('Explicit settings transfer required');
 return {schema:1,target:language(target),support:language(support),reading:readingPreference(reading)};
}
export function projectBrowserSettings(core,consent){
 if(core?.schema!==1)throw Error('Unsupported settings schema');
 const s=createCoreSettings(core,consent);
 return {languagePrefs:{target:s.target,support:s.support},readingPrefs:s.reading};
}
export function projectWebProfileSettings(profile,consent){
 if(consent!==true||profile?.schemaVersion!==2||!Array.isArray(profile.targets))throw Error('Confirmed profile required');
 const e=profile.targets.find(x=>x.target===profile.activeTarget);if(!e)throw Error('No active language target');
 const level=e.envelope?.settings?.manualReading??'unset';
 // Legacy density categories differ; do not guess equivalence to browser page limits.
 return createCoreSettings({target:e.target,support:e.support,reading:{schema:1,level,density:30,unknownGrades:true}},true);
}
export function applyCoreToWebProfile(profile,core,consent,{confirmTarget,setLevel}){
 if(consent!==true||core?.schema!==1)throw Error('Explicit settings import required');
 const s=createCoreSettings(core,true),next=confirmTarget(profile,{target:s.target,support:s.support,consent:true});
 return setLevel(next,s.target,s.reading.level==='unset'?null:s.reading.level);
}
