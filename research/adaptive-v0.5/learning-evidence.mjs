// Experimental pure module. No storage, telemetry or implicit enrollment.
const fields = ['locale','source','version','digest','id'];
function exactKeys(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length
    && keys.every(k => Object.hasOwn(value,k));
}
export function senseKey(sense) {
  if (!exactKeys(sense,fields) || !fields.every(k => typeof sense[k] === 'string' && sense[k].length > 0 && sense[k].length <= 512 && sense[k] === sense[k].trim()))
    throw new TypeError('Invalid exact sense reference');
  return JSON.stringify(fields.map(k => sense[k]));
}
export function reviewEvent(event) {
  if (!exactKeys(event,['eventId','sense','rating','reviewedAt','product']) ||
      typeof event.eventId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(event.eventId) ||
      !['again','hard','good','easy'].includes(event.rating) ||
      !['reader','writer','conversation'].includes(event.product) ||
      !Number.isSafeInteger(event.reviewedAt) || event.reviewedAt < 0 || event.reviewedAt > 8640000000000000)
    throw new TypeError('Invalid explicit review event');
  senseKey(event.sense);
  return Object.freeze({eventId:event.eventId,sense:Object.freeze(Object.fromEntries(fields.map(k=>[k,event.sense[k]]))),rating:event.rating,reviewedAt:event.reviewedAt,product:event.product});
}
export function appendReview(history, candidate) {
  if (!Array.isArray(history) || history.length >= 10000) throw new RangeError('History limit');
  const event = reviewEvent(candidate);
  const validated = history.map(reviewEvent);
  const ids = new Set();
  const latest = new Map();
  for (const item of [...validated,event]) {
    const key = senseKey(item.sense);
    if (ids.has(item.eventId) || (latest.has(key) && item.reviewedAt <= latest.get(key))) throw new Error('Duplicate or nonmonotonic review');
    ids.add(item.eventId);
    latest.set(key,item.reviewedAt);
  }
  return Object.freeze([...validated,event]);
}
