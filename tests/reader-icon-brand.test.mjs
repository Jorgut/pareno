import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

test('Reader V1.0 icon retains the approved flat-vector geometry and palette', () => {
  const master = read('brand/pareno-reader-icon.svg');
  const publicAsset = read('website/public/pareno-reader-icon.svg');
  assert.equal(publicAsset, master, 'website asset must match approved SVG master exactly');
  assert.match(master, /viewBox="0 0 1254 1254"/);
  for (const hex of ['#0F0E0C', '#F4EFE4', '#D8BC78']) {
    assert.ok(master.includes(hex), 'missing brand color ' + hex);
  }
  assert.match(master, /<rect x="420" y="359" width="89" height="528" fill="#F4EFE4"\s*\/>/);
  assert.match(master, /<circle cx="786" cy="820" r="59" fill="#D8BC78"\s*\/>/);
  assert.match(master, /<path d="M 531 359 .*?" fill="#D8BC78"\s*\/>/);
  const stemRight = 420 + 89;
  const bowlLeft = 531;
  const bowlRight = 845;
  const dotRight = 786 + 59;
  assert.equal(bowlLeft - stemRight, 22, 'approved gap must be preserved');
  assert.equal(dotRight, bowlRight, 'gold dot and bowl must share rightmost alignment');
  assert.doesNotMatch(master, /<(?:linearGradient|radialGradient|filter|image|text)\b/i);
});

test('Reader icon appears on both README homepages, website homepage and Reader lab', () => {
  const en = read('README.md');
  const zh = read('README.zh-CN.md');
  const home = read('website/src/pages/index.astro');
  const lab = read('website/public/lab/index.html');
  const reader = read('website/public/lab/reader/index.html');
  for (const source of [en, zh]) {
    assert.match(source, /src="brand\/pareno-reader-icon\.svg"/);
    assert.match(source, /brand\/pareno-app-icon\.svg/, 'family icon must remain intact');
    assert.match(source, /docs\/design\/reader-icon-v1\.0\.md/);
  }
  assert.match(home, /src="\/pareno-reader-icon\.svg"/);
  assert.match(lab, /src="\.\.\/pareno-reader-icon\.svg"/);
  assert.match(reader, /src="\.\.\/\.\.\/pareno-reader-icon\.svg"/);
  assert.doesNotMatch(reader, /src="\.\.\/pareno-app-icon\.svg"/);
  assert.match(home, /V0\.11 · DEVELOPMENT/);
});
