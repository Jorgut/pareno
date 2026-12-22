// Review two manually observed trials. Never infer audio from visual evidence.
export function reviewNative(client, trials) {
  const fields = ['flow','conceptPanel','targetControl','wordAudio','glossDetails','definitionAudio','exampleAudio'];
  const valid = x => typeof x === 'string' && x.trim().length > 0;
  const match = t => ['host','device','build'].every(k => valid(client?.[k]) && t?.[k] === client[k])
    && ['chatgpt-chat','chatgpt-work'].includes(client.host)
    && valid(t.session) && valid(t.evidence) && t.reviewed === true;
  const rows = Array.isArray(trials) ? trials.filter(match) : [];
  const repeated = rows.length === 2 && rows[1].fresh === true &&
    ['session','evidence'].every(k => rows[0][k].trim() !== rows[1][k].trim());
  return Object.fromEntries(fields.map(k => {
    if (rows.some(t => t[k] === false)) return [k,'failed'];
    const pass = repeated && rows.every(t => t[k] === true &&
      (!k.endsWith('Audio') || t.heard?.[k] === true));
    return [k, pass ? 'verified' : 'unverified'];
  }));
}
