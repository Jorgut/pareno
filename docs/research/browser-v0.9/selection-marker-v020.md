# Browser V0.20 — selection fallback for four-level vocabulary marking

Date: 2026-12-22 (Asia/Almaty). Branch: `feat/dictionary-v0.10-unified`.
Builds on [out-of-box-languages-v018.md](out-of-box-languages-v018.md) and the
four-level in-place feedback work in [click-unfamiliar-v018.md](click-unfamiliar-v018.md).

## Why the click seemed unavailable

On the r2 build we loaded the exact `interior.ru` article from the user's
screenshot in a clean Chrome profile, enabled the origin and saw
`multi-annotated / preview` with 21 Russian hints. Clicking an annotated word
(`арт`) opened the full `PARENO vocabulary actions` dialog with 不认识 /
比较模糊 / 感觉熟悉 / 认识. Choosing 认识 removed only its mark. Clicking the
same now-unannotated word at its exact word boundary opened
`PARENO word check` with the four choices again. So click-based four-level
feedback was not gone.

The silent case is dictionary coverage. The click path deliberately opens a
prompt only when local lookup finds a candidate meaning. The pinned Russian
pack has 97,422 headwords and 64,233 form records, but many inflected forms in
this article were absent (`начинается`, `интимности`, `архитектуры` were tested
and not present, while `арт` was). Clicking those words cannot invent a gloss,
so it produced no visible result. This also explains why "click didn't work"
can differ from word to word. The Chinese-gloss path remains dictionary-only.

## Selection flow

The new fallback is selection-based and deliberately opt-in through a small
floating button:

1. Drag-select one word in the readable article. `selectionchange` waits 120 ms
   for the selection to settle, then `selectedWordCandidate()` validates a
   single word-like `Intl.Segmenter` segment inside one connected text node of
   the active readable root (English or ja/ko/ru/es).
2. A small shadow-DOM pill labelled **标记** appears below the word (above if
   there is no room). It carries `data-pareno-selection-marker-v020`, uses the
   same light/dark palette as the four-state dialog, has a 36 px hit target,
   and has an accessible label including the selected word. It is not a
   translation popup and does not store the selection text.
3. Clicking the pill (after `preventDefault` on pointer-down so the selection
   is not lost) opens the existing `PARENO word check` four-state prompt for
   that selection. Selecting collapses the pill and does not trigger the
   ordinary click-word path.
4. If local lookup has a candidate meaning (exact/form lookup, same gloss
   selection and feedback identity as click), all four states behave exactly
   like the existing flow. If no meaning exists, the prompt says that the
   local dictionary has no gloss; the first three states still save
   `unfamiliar`/`unsure`/`familiar` and insert `（未收录）` after the selected
   word, while 认识 removes the mark. It never invents a translation. The
   fallback row keeps `glossUnavailable:true`, the locale digest and a normal
   feedback key, so English or multilingual state is stored in the same local
   feedback maps.
5. If the selection lies immediately before an existing annotation, the pill
   opens that mark's existing `PARENO vocabulary actions` dialog instead of
   inserting a duplicate. Already annotated words accessed by ordinary click
   are unchanged.

Hide/cleanup: selection collapse, pointer-down elsewhere, scroll, Escape,
reconfigure and clearing the reader all remove the pill. The pill is not
created when the extension is off, outside a readable root, for a multi-word
selection, or for unsupported sources. It does not intercept links/forms/code/
contenteditable regions because the candidate validation uses the reader's
existing excluded regions.

The prior four-level click path and in-place no-rescan behavior are unchanged.
The visible fallback marker text is intentionally **未收录**, not a guessed
meaning; this is a familiarity record only. A full rescan after reload may
not reinsert that no-gloss inline mark because the automatic scanner still
only annotates dictionary candidates. The saved state remains in local
storage, and selecting the same word again reads that state for the prompt.

## Verification

`scripts/test-browser-selection-marker-v020.mjs` uses a fresh Chromium 159
profile, the WXT build with all bundled dictionaries, a local Russian article
and a local English article, then:

- selects the absent Russian word `неизвестнослово`: **标记** appears, four
  buttons appear, choosing 不认识 inserts `（未收录）`, and state is stored at
  `parenoMultiFeedbackV012:ru:3140d8be…:неизвестнослово`;
- selects the absent English word `quizzaciousword`: the same flow stores the
  feedback and inserts `（未收录）` through the English path;
- selects already annotated Russian `обучение`: the existing actions dialog
  opens and the mark count stays 1 (no duplicate).

The same test passed from the extracted r3 ZIP; the English 80,969-form
embedded acceptance and five-language out-of-box test also passed from that
ZIP. The earlier click four-level fixture, page-language, multilingual real-
resource/context, installed-extension, out-of-box and privacy suites still
pass; `npm test` remains 300 total / 299 passed / 1 skipped. The real
`interior.ru` click flow was also retested before packaging.

## Package

Current package directory: `dist/browser-v018-out-of-box-beta-r3/`.

- `PARENO-Browser-v0.18-All-Languages-Chrome-Beta-r3.zip` — 46,145,534 bytes,
  SHA-256 `77ef27ae56e6d515683fc54403c7ea19e8070d19ce9ea05923ac59745485cd59`.
- `PARENO-Browser-v0.18-All-Languages-Full-Extension-r3.zip` — 44,862,794
  bytes, SHA-256
  `bcae7f7b43994296b9c33c39e3c4adec34a7be2b4c9fdb18c95c584ce8513a46`.
- Source revision `20eb85cefe7030949e37bc1025adc06862db7ae2`; complete kit
  has 114 entries (105 extension files, 7 optional resources, docs).

r3 includes the r2 hydration quiet-window fix and r2's stored-preview
auto-install fix. The earlier r2 and r1 folders remain snapshots.

Final CI on commit `c089681` passed all six pull-request workflows and all
four push workflows, including Browser HUD V1.2 QA and Browser Beta package
smoke. No Chrome
Web Store upload, main merge or rights/public-release approval was performed.
