// Safe extracted-text anchors; not EPUB CFI, print pagination or native layout coordinates.
export function normalizeChapter(value, count) {
  if (!Number.isSafeInteger(count) || count < 1) return 0;
  return Number.isSafeInteger(value) ? Math.max(0, Math.min(count - 1, value)) : 0;
}
export function restorePositions(books, saved) {
  const positions = Object.create(null);
  for (const book of books) positions[book.id] = normalizeChapter(saved?.[book.id], book.chapters.length);
  return positions;
}
export function chapterLabel(index, count) {
  return 'Chapter ' + (normalizeChapter(index, count) + 1) + ' of ' + count;
}
export function matchesBook(book, query) {
  const needle = String(query).trim().toLowerCase();
  return [book.title, book.author, book.format, book.type].some(v => String(v ?? '').toLowerCase().includes(needle));
}


// V0.12 paragraph locators preserve original text and never save entire books in progress records.
// They are text-edition paragraph anchors, not EPUB CFI, original pagination or word-level locators.
export const paragraphMode = book => /^(?:EPUB|MOBI|AZW3|FB2|HTML|HTM)/i.test(String(book?.format ?? '')) ? 'line' : 'blank';
export function paragraphSegments(text, mode='blank') {
  const value = String(text ?? '');
  const segments = [];
  const separator = mode==='line' ? /(?:\r?\n)+/g : /\r?\n[ \t]*\r?\n+/g;
  let start = 0;
  for (const m of value.matchAll(separator)) {
    const end = m.index;
    segments.push({index: segments.length, start, end, text: value.slice(start, end), separator: m[0]});
    start = end + m[0].length;
  }
  segments.push({index: segments.length, start, end: value.length, text: value.slice(start), separator: ''});
  return segments;
}
const normalizeText = text => String(text ?? '').replace(/\s+/g, ' ').trim();
export function paragraphFingerprint(text) {
  // Stable, cheap non-cryptographic fingerprint, used only to locate text after layout changes.
  let hash = 2166136261;
  for (const character of normalizeText(text)) {
    const cp = character.codePointAt(0);
    hash = Math.imul(hash ^ cp, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}
export function makeReadingLocator(bookId, chapterIndex, paragraphIndex, text, mode='blank') {
  const parts = paragraphSegments(text,mode);
  const position = Number.isSafeInteger(paragraphIndex)
    ? Math.max(0, Math.min(parts.length - 1, paragraphIndex)) : 0;
  const part = parts[position];
  return {
    version: 1, bookId, chapterIndex, paragraphIndex: position, mode,
    start: part.start, fingerprint: paragraphFingerprint(part.text),
    quote: normalizeText(part.text).slice(0, 100)
  };
}
export function resolveReadingLocator(text, input, mode='blank') {
  const parts = paragraphSegments(text,mode);
  if (!input || typeof input !== 'object') return 0;
  const requested = Number.isSafeInteger(input.paragraphIndex) ? input.paragraphIndex : 0;
  const index = Math.max(0, Math.min(parts.length - 1, requested));
  const fingerprint = typeof input.fingerprint === 'string' ? input.fingerprint : '';
  if (fingerprint) {
    if (paragraphFingerprint(parts[index].text) === fingerprint) return index;
    const matches = parts.filter(part => paragraphFingerprint(part.text) === fingerprint);
    if (matches.length) return matches.sort((a,b)=>Math.abs(a.index-index)-Math.abs(b.index-index))[0].index;
  }
  const quote = typeof input.quote === 'string' ? input.quote.slice(0,100) : '';
  if (quote) {
    if (normalizeText(parts[index].text).startsWith(quote)) return index;
    const match = parts.find(part=>normalizeText(part.text).startsWith(quote));
    if (match) return match.index;
  }
  return index;
}

/** Selection anchors are UTF-16 offsets into the exact extracted paragraph, not DOM annotation text. */
export function makeTextLocator(bookId, chapterIndex, paragraphIndex, text, mode, charOffset, selectionQuote) {
  const base = makeReadingLocator(bookId, chapterIndex, paragraphIndex, text, mode);
  const part = paragraphSegments(text, mode)[base.paragraphIndex].text;
  const start = Number.isSafeInteger(charOffset) ? charOffset : -1;
  const quote = typeof selectionQuote === 'string' ? selectionQuote.slice(0, 80) : '';
  if (start < 0 || !quote || start + quote.length > part.length || part.slice(start, start + quote.length) !== quote) return base;
  return { ...base, version: 2, charOffset: start, selectionQuote: quote };
}

/** Exact match wins, then nearest same quote, then paragraph fallback. Never guess a different word. */
export function resolveTextOffset(text, locator) {
  if (!locator || typeof locator !== 'object') return null;
  const quote = typeof locator.selectionQuote === 'string' ? locator.selectionQuote.slice(0, 80) : '';
  if (!quote || quote.length > 80) return null;
  const offset = Number.isSafeInteger(locator.charOffset) ? locator.charOffset : -1;
  if (offset >= 0 && text.slice(offset, offset + quote.length) === quote) return offset;
  let at = text.indexOf(quote), best = null, distance = Infinity;
  while (at !== -1) {
    const d = Math.abs(at - Math.max(0, offset));
    if (d < distance) { distance = d; best = at; }
    at = text.indexOf(quote, at + 1);
  }
  return best;
}

/** Rebinds an old word anchor after paragraph reordering, without retaining stale offsets. */
export function repairTextLocator(bookId, chapterIndex, text, mode, locator) {
  const paragraphIndex = resolveReadingLocator(text, locator, mode);
  const part = paragraphSegments(text, mode)[paragraphIndex].text;
  const offset = resolveTextOffset(part, locator);
  return offset === null
    ? makeReadingLocator(bookId, chapterIndex, paragraphIndex, text, mode)
    : makeTextLocator(bookId, chapterIndex, paragraphIndex, text, mode, offset, locator.selectionQuote);
}

export function restoreReadingAnchors(books, saved) {
  const result = Object.create(null);
  for (const book of books) {
    const entry = saved?.[book.id];
    if (!entry || typeof entry !== 'object' || entry.bookId !== book.id) continue;
    const chapterIndex = normalizeChapter(entry.chapterIndex, book.chapters.length);
    const mode=paragraphMode(book);
    result[book.id] = repairTextLocator(book.id, chapterIndex, book.chapters[chapterIndex],mode,entry);
  }
  return result;
}
export function restoreBookmarks(books, saved) {
  if (!Array.isArray(saved)) return [];
  const found = new Map(books.map(book=>[book.id,book]));
  const result = [];
  const seen = new Set();
  for (const entry of saved.slice(0, 200)) {
    if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string' || entry.id.length > 120 || seen.has(entry.id)) continue;
    const book = found.get(entry.bookId);
    if (!book || !Number.isSafeInteger(entry.chapterIndex) || entry.chapterIndex < 0 || entry.chapterIndex >= book.chapters.length) continue;
    const mode=paragraphMode(book);
    const locator = repairTextLocator(book.id, entry.chapterIndex, book.chapters[entry.chapterIndex],mode,entry);
    result.push({...locator, id: entry.id, createdAt: typeof entry.createdAt === 'string' ? entry.createdAt.slice(0,32) : ''});
    seen.add(entry.id);
    if (result.length >= 100) break;
  }
  return result;
}
