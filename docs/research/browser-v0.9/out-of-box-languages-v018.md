# Browser V0.18 follow-up — all supported languages work out of the box

Date: 2026-12-22 (Asia/Almaty). Branch: `feat/dictionary-v0.10-unified`.
This follows the four-level in-place manual-feedback change. "All supported
languages" means the five languages the reader already supports: English,
Japanese, Korean, Russian and Spanish.

## What changed

The complete WXT research build now contains both dictionary families:

- English: the existing 80,969-form, 27-shard Chinese-gloss index.
- Japanese 102,999 headwords (27,549,266 bytes, `2f63ba3f…`), Korean 226,068
  (53,398,152 bytes, `1890f39a…`), Russian 97,422 (32,108,282 bytes,
  `3140d8be…`) and Spanish 28,744 (18,306,729 bytes, `b7e33303…`).
- A `bundled-multilingual/manifest.json` records the same four pinned
  digests/sizes/headword counts that `MULTILINGUAL_PINS` enforces at build,
  install and lookup time.

The user no longer chooses `ru.json`, installs it from a file picker or sets
`Multilingual inline` for the language. After a site is enabled (the existing
per-origin permission flow), on the first page detected as one of ja/ko/ru/es:

1. `daily-reader.js` calls the background `ensure-bundled` action.
2. `ensureBundledMultilingual(locale)` reads the extension-local manifest, and
   if that language is not yet in IndexedDB, reads
   `bundled-multilingual/<locale>.json`, verifies the pinned bytes and
   SHA-256 through `installMultilingual`, and stores it locally.
3. On success, the in-memory candidate mode for that language becomes
   `preview`; the normal multilingual scan then shows Chinese candidate glosses.
   No file selection, no dropdown change and no network download is required.
   The first detection may pause while the local JSON is verified/indexed
   (the largest bundled file is 53 MB).
4. An explicitly stored `Off` for a language's inline control is respected and
   prevents the auto-enable; explicit manual import and removal still work.
   The manual import UI remains available for other builds/resources.

The bundled dictionaries remain research candidates: they are ungraded
(`gradeEvidence: none`) and are not a JLPT/TOPIK/TORFL/DELE result. English
still has its optional CEFR-J/Octanove evidence, and Korean can separately use
KRDict native bands; those optional grade resources are unchanged.

Also, manual four-level marking now works for non-Latin and accented words too.
When the page language is ja/ko/ru/es, a click on an unannotated word uses
`Intl.Segmenter` to find the word under the pointer, asks the local background
worker for that word (no network), and opens the same `PARENO word check`
four-state prompt. The first three states insert a mark tagged
`data-pareno-multi-inline="<locale>"` with the candidate gloss; `认识` removes
that mark only. It uses the existing multilingual feedback key
(`parenoMultiFeedbackV012:<locale>:<digest>:<term>`), the same pending-own-write
suppression and no-rescan DOM update path as the English four-level flow.
Known/unknown/familiar states survive later explicit rescans and feed the
normal multilingual candidate selection.

The language detection trust for candidate glosses now includes
`detected`, `manual`, `tentative` and `declared` for these four languages.
Candidate mode is explicitly research/ungraded, so a reliable local
script/HTML language declaration is enough; grade inference is never made.
Unknown/unsupported languages and other routes are unchanged.

The popup hint, setup guide and side-bar resource notes no longer say that only
English is supported or that the four dictionaries require manual import. They
describe the bundled auto-installed candidate-gloss path alongside English
graded hints. No permission or network contract changed.

## Evidence

`scripts/test-browser-out-of-box-languages-v019.mjs` launches a fresh WXT
profile with only the built extension, verifies all four dictionaries are
absent, enables the local test origin once, and visits one article per
language. It does **not** supply a dictionary file or inline preference.
Results from the extracted final ZIP (Chromium 159, 2026-12-22):

| Language | Automatic dictionary | Auto state | Initial hints | Clicked word → inline |
| --- | ---: | --- | ---: | --- |
| ja | 102,999 | multi-annotated / preview | 5 | `日本語 →（日語）` |
| ko | 226,068 | multi-annotated / preview | 2 | `도서관 →（圖書館）` |
| ru | 97,422 | multi-annotated / preview | 3 | `обучение →（課程；學習；教育）` |
| es | 28,744 | multi-annotated / preview | 11 | `artículo →（章節，詞條，…；冠詞）` |

For every language the test opens an annotated word, sees the four-state
dialog, selects `认识`, verifies only that mark disappears, then clicks the now
unannotated word: the manual four-state prompt appears and selecting
`不认识` inserts its inline gloss again. In both transitions the status object
is the same (no rescan) and all other marks remain. The English full-index
regression (`80,969` forms), four-level in-place fixture, installed-extension
regression and `npm test` (300 total / 299 passed / 1 skipped) also pass.
The existing page-language, multilingual real-resource/context, installed
extension, WXT check and privacy tests pass with the extended local fetch
allow-list (the service worker now reads only extension-local
`bundled-multilingual` files).

Final CI on runtime commit `aae4c6b` (PR #38): all six pull-request workflows
and all four push workflows passed, including Browser HUD V1.2 QA and Browser
Beta package smoke. After the copy-only UI-text fix (`4398a67`), all eight
triggered browser/audit workflows passed again on `7978834`; the generic
`CI` pull-request run `51006371084` had Website build and Plugin typecheck
pass but its `Pareno Desktop build` job was cancelled while queued after
15 minutes, before any step ran. One rerun was queued and cancelled the same
way. This is a GitHub runner-availability cancellation, not a test failure.
The local out-of-box test (which builds the full embedded kit) was run
separately above.

Local evidence (not committed): `.cache/evidence/out-of-box/artifacts/out-of-box-languages-v019/report.json`. No external site text was
saved; the out-of-box test uses controlled local articles.

## Package

The final package is in `dist/browser-v018-out-of-box-beta/`:

- `PARENO-Browser-v0.18-All-Languages-Chrome-Beta.zip` — 46,143,618 bytes,
  SHA-256 `33a467e0ec928c830a98c1cd3d44b4578af5785702de90fa89c7311584712301`.
- `PARENO-Browser-v0.18-All-Languages-Full-Extension.zip` — 44,860,878 bytes,
  SHA-256 `c72c7cd28d02c55232ea9280a49f403c26f38b8ddd8985adc9b663a44c202402`
  (same complete WXT extension with manifest at archive root).
- Source revision `4398a67f1bdab1f8effa7899d0b0dae3ebc4e26a`; complete kit has
  114 entries (105 extension files, 7 resources, README/NOTICES/inventory).
- Complete WXT extension: 27-shard English index + four bundled multilingual
  dictionaries; 7 optional grade/research resources instead of duplicating the
  now-embedded four language files.
- Extracted ZIP passed both the out-of-box language test and English embedded
  dictionary acceptance; the extracted reader bundle equals the tested source.
- The earlier `dist/browser-v018-beta/`, `...-click-beta/` and `...-manual-beta/`
  folders are kept as superseded snapshots.

## Known limits

Only the five languages above are claimed. Words not covered by the loaded
dictionaries still have no invented gloss; the manual prompt only opens when a
local lookup returns candidate meaning. Candidate glosses may be mixed-script
and are not graded/context-certified. First-use auto-indexing cost, long-run
memory and low-end devices have not been profiled. Native site permission,
real OS voice/accessibility and rights/public-release approval remain
unverified. No main merge or public distribution is authorized.
