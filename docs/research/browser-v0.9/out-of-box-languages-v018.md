# Browser V0.18 follow-up — all supported languages work out of the box

Date: 2026-12-22 (Asia/Almaty). Branch: `feat/dictionary-v0.10-unified`.
This follows the four-level in-place manual-feedback change. "All supported
languages" means the five languages the reader already supports: English,
Japanese, Korean, Russian and Spanish.

Status: r2 remains the hydration-flicker evidence snapshot. r3 is the current
package; it also adds the selection-based four-state marker documented in
[`selection-marker-v020.md`](selection-marker-v020.md).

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

### r2 follow-up — hydration flicker and stored-preview recovery

The first all-language package worked on `interior.ru` after a true page reload
but its marks flashed between unannotated and annotated while the page was
still hydrating. A 10 ms in-page probe on the exact article (21 hints) measured
10 windows where all marks were absent during the first ~6.4 s (22 count
transitions; 33 of 3005 samples at zero). Root cause: the scanner removed all
old marks at the start of every re-scan, then awaited the local lookup, and
the leading-edge 250 ms mutation timer fired repeatedly as the site added
article nodes (38 to 154 text nodes).

r2 makes the mutation rescan quiet-window based: 800 ms after the last change,
capped at 3 s after the burst began. A burst of hydration changes now produces
one rescan rather than a chain. On the same article, the probe after r2 saw
two brief zero windows instead of ten (6 transitions; 8 of 2972 samples at
zero; an earlier identical run saw one). The page then stayed annotated with
21 hints. A single short redraw while content is still being added remains a
known limitation; the continuous flash is gone. The 250 ms schedule was the
only behavior changed; the no-rescan four-level click path is unchanged.

A second gap was fixed: an existing saved `Candidate glosses` preference
(`parenoMultiInlineV012:<locale> = preview`) with no dictionary used to skip
`ensure-bundled` and show `multi-missing`. r2 auto-ensures the bundled
dictionary for any non-off candidate mode, not only an unset preference. The
out-of-box test now deletes the Russian dictionary, stores `preview`, reloads,
and verifies automatic reinstall plus 3 hints (`storedPreviewAutoInstalled`).
An explicitly stored `Off` still remains an opt-out.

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

Final CI on the final r2 commit `4458c30` passed all ten triggered
pull-request and push workflows: CI, D01, D02.2, Multilingual V0.4 local,
Multilingual V0.4b benchmark, Browser V0.7 interaction QA, Browser HUD V1.2
QA, Browser Beta package smoke, Browser V0.11 multilingual audit, and
D02.2 push. The earlier all-language runtime `aae4c6b` also passed all ten;
a mid-fix docs commit hit an unrelated Desktop runner-queue cancellation but
was superseded by this final push.

Local evidence (not committed): `.cache/evidence/out-of-box/artifacts/out-of-box-languages-v019/report.json`. No external site text was
saved; the out-of-box test uses controlled local articles.

## Package

The r2 flicker-fix snapshot is in `dist/browser-v018-out-of-box-beta-r2/`:

- `PARENO-Browser-v0.18-All-Languages-Chrome-Beta-r2.zip` — 46,143,853 bytes,
  SHA-256 `ccd4519c3b49da44e118fe52b238adfe7fcf1c5bb236f992a0a7c15d806e8095`.
- `PARENO-Browser-v0.18-All-Languages-Full-Extension-r2.zip` — 44,861,118 bytes,
  SHA-256 `a0f66c82e88a416a679b223a07c4d7a1df5cf3952a58bd40fb9c67435aaa6c2c`
  (same complete WXT extension with manifest at archive root).
- Source revision `4458c30d9dd7c18be91517817f16952eb7ac16dd`; complete kit has
  114 entries (105 extension files, 7 resources, README/NOTICES/inventory).
- r2 supersedes the first `dist/browser-v018-out-of-box-beta/` kit
  (46,143,618 bytes, SHA-256 `33a467e0…`) whose hydration rescan flashed.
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
memory and low-end devices have not been profiled. A brief redraw still
occurs while new content is finishing loading because marks are rebuilt; rapid
hydration updates are coalesced. Native site permission, real OS
voice/accessibility and rights/public-release approval remain unverified. No
main merge or public distribution is authorized.
