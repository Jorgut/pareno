// Trusted observations only. Never interpret missing evidence as a pass.
import {HOSTS} from './protocol.mjs';

export function reviewOutput({languageMatches, correctionOK, requestedFormatOK,
  unsolicitedTranslation, duplicateGloss, unsolicitedList, unsolicitedQuiz} = {}) {
  const required = [languageMatches, correctionOK, requestedFormatOK];
  const defects = [unsolicitedTranslation, duplicateGloss, unsolicitedList, unsolicitedQuiz];
  if (required.includes(false) || defects.includes(true)) return false;
  if (required.every(x => x === true) && defects.every(x => x === false)) return true;
}

export function activationStatus({host, revision, scope, installed, enabled,
  preferencesReadBack, conflict, current, fresh} = {}) {
  const account = HOSTS.includes(host) && scope === 'account' &&
    typeof revision === 'string' && revision.trim().length > 0;
  const valid = probe => account && probe?.host === host && probe.revision === revision &&
    typeof probe.session === 'string' && probe.session.trim().length > 0;
  const status = x => x === true ? 'verified' : x === false ? 'failed' : 'unverified';
  const checks = {
    installation: status(account ? installed : undefined),
    activation: status(account ? enabled : undefined),
    preferences: status(conflict === true ? false :
      account && conflict === false ? preferencesReadBack : undefined),
    output: status(valid(current) ? reviewOutput(current) : undefined),
    continuity: status(valid(current) && valid(fresh) && fresh.session.trim() !== current.session.trim()
      && fresh.withoutSetup === true && fresh.preferencesReadBack === true
      ? reviewOutput(fresh) : undefined)
  };
  return {checks, globalVerified: Object.values(checks).every(x => x === 'verified')};
}
