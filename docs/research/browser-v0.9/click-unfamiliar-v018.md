# Browser V0.18 follow-up — four-level manual feedback, updated in place

> Superseded for non-English coverage by [`out-of-box-languages-v018.md`](out-of-box-languages-v018.md): the final package bundles ja/ko/ru/es dictionaries and supports the same four-level click flow in all five supported languages.

Date: 2026-12-22 (Asia/Almaty). Branch: `feat/dictionary-v0.10-unified`.
This revision replaces the earlier two-state prompt that re-scanned the whole
page after every choice. The browser side is implemented locally in
`browser-extension/daily-reader.js` and its generated `daily-reader-bundle.js`;
there are no new permissions, network requests, telemetry, or storage prefixes.

## Interaction

With reading enabled (or in one-time mode), a primary click on **any dictionary
word** in the active readable root is handled, whether it is already annotated
or was skipped (for example by grade or the density budget).

- An unannotated word opens the local `PARENO word check` shadow dialog with
  the word and four choices: **不认识**, **比较模糊**, **感觉熟悉**, **认识**.
  The gloss is not shown in the prompt before the choice.
- An already annotated word opens the existing `PARENO vocabulary actions`
  dialog with meaning, source/context evidence, the same four choices, Speak,
  Reset and Close.
- The saved values are `unfamiliar`, `unsure`, `familiar` and `known`.
  `familiar` is a new explicit local state. The shared reading policy accepts
  it but does not treat it as known or as an unfamiliar override; it follows
  the same grade-based path as `unsure`. It is not a proficiency or exam grade.
- Choosing **不认识**, **比较模糊**, or **感觉熟悉** writes the existing
  feedback key and **updates only the clicked word's inline gloss in place**.
  Choosing **认识** removes only that word's inline gloss; if the word was not
  annotated, it does not add a hint. No other annotation is recreated.
- The inline explanation is text appended after the word. It may naturally make
  that line wrap or move following content down. That is normal flow layout, not
  a full-page re-scan: the other marks remain the same DOM nodes, the HUD and
  scroll position are left alone, and no page reload occurs.
- Clicking the mark again lets the user move it between the four states. This
  is a replacement of one local state, not a copy; **认识** moves a word out of
  the previous group. Repeated manual marking does not consume the automatic
  density budget. An explicit settings/control refresh still re-applies the
  normal density policy using the latest feedback.
- Links, forms, code, contenteditable regions, off-root words, non-empty text
  selections and modified or repeated clicks are not intercepted. Hover
  lookup remains available and keeps its prior behavior.
- Escape closes the dialog; focus is restored to the prior active element for
  the initial prompt or to the annotated word as before. The prompt keeps a
  Range anchor for safe repositioning while open.

## No page-wide re-scan for a feedback choice

`applyInlineFeedback` stores the chosen value and keeps a short-lived
`pendingLocalFeedback` marker. The storage `onChanged` listener consumes its own
feedback write and returns without calling `configure()`; external/settings
changes still follow the existing configuration path. It then updates the
clicked mark while the MutationObserver is disconnected. Finally it calls
`updateHUD()` to refresh only the local status counts.

The observer also ignores style-only mutations on existing marks
(`observeChange`), because focusing an annotated word for the dialog used to set
an outline style and schedule a now-unnecessary 250 ms scan. Clicking a marked
word no longer causes that scan. `Reset` and other external feedback edits
still take the normal re-scan path. The in-page test asserts both that the live
status object's identity stays unchanged and that every pre-existing mark stays
connected; an explicit `once` control is used separately for the full refresh.

## Side panel — My words

`daily-feedback-backup-v07.mjs` now accepts `familiar` in its validated
export/import format and exposes `dailyWordGroups(storageValues)`. The side
panel's Learning section shows **My words · 我的单词**, grouped as 不认识 /
比较模糊 / 感觉熟悉 / 认识 with counts. The data comes from the existing
`parenoDailyFeedbackV1:` / `parenoMultiFeedbackV012:` storage values; selecting
another state moves the word. The list is local, includes no page text or site
addresses, and refreshes on `chrome.storage.onChanged`. `README.md` and the
side-panel backup text were updated to include the fourth state.

## Evidence

- `scripts/test-browser-click-unfamiliar-v018.mjs` loads the real reader bundle
  into a controlled 15-candidate article at density 10 (ten marks). It makes
  trusted mouse clicks on unannotated `strategy`, `perspective`, `framework`,
  `rationale`: respectively `unfamiliar`, `unsure`, `familiar`, `known`. The
  first three insert only their own glosses (mark count 10 → 13); `known` adds
  none. The same script then moves `strategy` through all four states by
  reopening its mark: `known` removes only that mark (13 → 12), other marks stay
  the same nodes, and the status object is never replaced. Choosing `known` on
  an original auto mark removes only it (12 → 11) without refilling the freed
  slot; an explicit `once` refresh then uses the latest feedback and yields 10.
  Chromium 159.0.8154.112.
- `scripts/test-daily-extension-registration-v051.mjs` drives the actual
  installed MV3 extension with real `chrome.storage.local`: after the V0.18
  density fixture `perspective` becomes `unfamiliar`, inserts `（视角）` without
  a rescan, appears in the Side-panel My words unknown group, then moving it to
  `认识` removes its inline gloss, moves it to the known group and leaves the
  other 10 marks stable (status checks are executed in the isolated world).
  Existing `known`/`Reset` flows were updated to the new labels and still pass.
- `scripts/test-browser-manual-feedback-full-v018.mjs` loads the rebuilt WXT
  full build (80,969 embedded forms, `unknownGrades:false` → deliberately zero
  initial annotations) and exercises the user's exact examples with real
  storage: `now → 认识`, `hand → 认识`, `magnificent → 不认识` (inline `（壯麗）`)
  then `认识` (its gloss removed). Status identity remains unchanged and no
  other marks are created.
- `npm test`: 300 total, 299 passed, 1 skipped. Existing reader/daily-reading,
  page-language, multilingual real-resource, general coverage, X/publishing and
  unified-reading browser regressions were re-run against the final bundle and
  passed. WXT check and the extracted embedded-dictionary acceptance passed.
- Local evidence (not committed):
  `.cache/evidence/click-unfamiliar/artifacts/browser-click-unfamiliar/`
  after archiving; the next package is recorded below.

Final CI on commit `8a0edf6` (PR #38): all six pull-request workflows passed
(CI, D01, D02.2, Multilingual V0.4 local, Multilingual V0.4b benchmark,
Browser V0.7 interaction QA) and all four push workflows passed (Browser HUD
V1.2 QA including the four-level regression, Browser Beta package smoke,
Browser V0.11 multilingual audit, D02.2). `npm test` was 300 total / 299
passed / 1 skipped on the same source.

## Chrome Beta packages

Use the newly rebuilt package in `dist/browser-v018-manual-beta/`:

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `PARENO-Browser-v0.18-Four-Level-Chrome-Beta.zip` | 46,140,992 | `319b1f442f7d60f1946310755cc4250078a046d6ac71c1dfa33d1618e017d0dd` |
| `PARENO-Browser-v0.18-Four-Level-Full-Extension.zip` | 7,348,162 | `c444f4f2274d9f9256f3d7f147cc9225f95d6c770abc4f5be6c212ff1e14a034` |
| `PARENO-Browser-v0.18-Four-Level-Lite-Extension.zip` | 215,862 | `b0870018df88e1cfc337df72b1b054a70825c6d7a7b875945d9e5b1062ef4d47` |

The complete kit has 114 entries (100 extension files, 11 resources, README,
notices, inventory); `inventory.json` covers 113 files. Runtime code revision
is `81b6c5432b18f9f1cd5737aa0cf400732085304c`, with the 80,969-form embedded index
(27 shards, manifest `b9c8d003…b32`). The extracted final ZIP is byte-identical
to the tested reader bundle; its extracted embedded-dictionary acceptance and
the `now` / `hand` / `magnificent` full-dictionary click flow both passed.
The earlier `dist/browser-v018-beta/` and `dist/browser-v018-click-beta/`
packages are retained only as pre-follow-up snapshots.

## Scope and limits

The regression pages are controlled local articles, not live-site or
independent language-quality evidence. Only dictionary-covered words can open
the prompt; an unlisted word is never guessed or sent elsewhere. Non-English
click-to-check is not part of this change. The inline addition is intentionally
flow-participating and can change line wrapping; it is different from the
whole-page re-scan the fix removes. Native site permission UAT, real OS
accessibility/voice, long-run performance and content-rights approval remain
outside this follow-up. Reading feedback is local self-report, not a graded
proficiency assessment.
