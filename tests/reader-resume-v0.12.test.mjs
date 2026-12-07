import test from 'node:test';
import assert from 'node:assert/strict';
import { clampFraction, normalizeLocation, readingAnchor, fractionAtViewport, scrollYForLocation, estimatedBookProgress } from '../examples/reader-import/resume.mjs';

test('reader position sanitizes persisted values and legacy state', () => {
  assert.deepEqual(normalizeLocation({chapter:2, fraction:0.45}, 4), {chapter:2, fraction:0.45});
  assert.deepEqual(normalizeLocation({chapter:300, fraction:3}, 4), {chapter:3, fraction:1});
  assert.deepEqual(normalizeLocation({chapter:-4, fraction:-3}, 4), {chapter:0, fraction:0});
  assert.deepEqual(normalizeLocation(null, 0), {chapter:0, fraction:0});
  assert.equal(clampFraction(Number.NaN), 0);
  assert.equal(clampFraction(Infinity), 0);
});

test('reading viewport capture restores to equivalent fractional scroll position', () => {
  const top=readingAnchor(900), rect={top:top-525,height:1500};
  const fraction=fractionAtViewport(rect,900);
  assert.equal(fraction,0.35);
  const y=scrollYForLocation({top:100,height:1500},0,900,fraction);
  assert.equal(y,355);
  assert.equal(scrollYForLocation({top:150,height:400},700,900,1),980);
  assert.equal(scrollYForLocation({top:150,height:400},700,900,-1),580);
});

test('progress is estimated across chapters, not falsely marked complete at chapter start', () => {
  assert.equal(estimatedBookProgress(0,0,2),0);
  assert.equal(estimatedBookProgress(0,0.5,2),25);
  assert.equal(estimatedBookProgress(1,0,2),50);
  assert.equal(estimatedBookProgress(1,1,2),100);
  assert.equal(estimatedBookProgress(999,1,2),100);
});
