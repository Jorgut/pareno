import {segments} from './protocol.mjs';

const levels = ['A1','A2','B1','B2','C1','C2'];

// Create one renderer per learner, language pair and session. No persistent data.
export function createImmersion() {
  const seen = new Set();
  return function render(input, {reading, table=false, heading=false, repeat=false}={}) {
    const level = levels.indexOf(reading);
    const candidates = (input.candidates ?? []);
    if (heading || !Array.isArray(candidates)) return input.text;
    const eligible = candidates.filter(c => c && c.state !== 'known' &&
      (c.state === 'unfamiliar' || level < 0 || levels.indexOf(c.level) < 0 ||
       levels.indexOf(c.level) > level));
    return segments({...input,candidates:eligible}).map(part => {
      if (part.kind !== 'hint') return part.text;
      const key = JSON.stringify([part.lemma.toLowerCase(),part.senseId]);
      const gloss = part.gloss.trim();
      if ((!repeat && seen.has(key)) || gloss.length > (table ? 6 : 12) ||
          /[|（）]/.test(gloss)) return part.text;
      seen.add(key);
      if (seen.size > 512) seen.delete(seen.values().next().value);
      return part.text + '（' + gloss + '）';
    }).join('');
  };
}
