/**
 * Reader V0.12 approximate text-edition continuation.
 * Fractions refer to the rendered chapter height, not EPUB CFI or exact character offsets.
 * Pure functions keep layout math testable without a real browser.
 */
export function clampFraction(value) {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

export function normalizeLocation(value, chapterCount) {
  const count = Number.isInteger(chapterCount) && chapterCount > 0 ? chapterCount : 1;
  const chapter = Number.isInteger(value?.chapter) ? Math.max(0, Math.min(count - 1, value.chapter)) : 0;
  return { chapter, fraction: clampFraction(value?.fraction) };
}

export function readingAnchor(viewportHeight) {
  // Keep the line being read near the upper third, above a bottom toolbar if present.
  const height = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 800;
  return Math.min(Math.max(56, height * 0.3), Math.max(56, height - 48));
}

export function fractionAtViewport(rect, viewportHeight) {
  if (!rect || !Number.isFinite(rect.top) || !Number.isFinite(rect.height) || rect.height <= 0) return 0;
  return clampFraction((readingAnchor(viewportHeight) - rect.top) / rect.height);
}

export function scrollYForLocation(rect, currentScrollY, viewportHeight, fraction) {
  if (!rect || !Number.isFinite(rect.top) || !Number.isFinite(rect.height) || rect.height <= 0) return 0;
  const y = Number.isFinite(currentScrollY) ? currentScrollY : 0;
  return Math.max(0, y + rect.top + rect.height * clampFraction(fraction) - readingAnchor(viewportHeight));
}

export function estimatedBookProgress(chapter, fraction, chapterCount) {
  const count = Number.isInteger(chapterCount) && chapterCount > 0 ? chapterCount : 1;
  const index = Number.isInteger(chapter) ? Math.max(0, Math.min(count - 1, chapter)) : 0;
  return Math.round(100 * (index + clampFraction(fraction)) / count);
}
