// Chapter-level navigation only; no claim of exact text-position restoration.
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
