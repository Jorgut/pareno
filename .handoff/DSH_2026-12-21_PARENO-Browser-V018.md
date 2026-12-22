# PARENO Browser V0.18 | DSH handoff | 2026-12-21

Task `pareno-browser-v018`, author DSH. This is the current implementation and
verification record, supplementing the Codex handoff
[`Codex_2026-12-21_PARENO-Browser-DSH.md`](Codex_2026-12-21_PARENO-Browser-DSH.md).
The Codex file remains historical baseline evidence and is not overwritten.

## Git and workspace

- Repository: `Jorgut/pareno`. Branch: `feat/dictionary-v0.10-unified`.
- Dedicated clean worktree: `/Users/aj/Jorgut-Independent Developer/PARENO.worktrees/feat-dictionary-v0.10-unified`.
- Checked remote handoff head: `c3373eb8c2511c374dee176fe926b0ee05c2ca39`.
- The original checkout remains on `main`; its four untracked iOS design files were not touched. No main merge, release, publication, force push or other-agent branch change was performed.
- Skill Atlas machine state: task `pareno-browser-v018`, written under
  `.agent-state/` by the bundled `skill_atlas.py checkpoint` command. The
  handwritten record below is updated at each stage; checkpoints include commit,
  worktree fingerprint, tests, remaining work and one next action.

## Guardrails

Preserve the PARENO brand and HUD interaction model, exact source restoration,
pause/resume, icon toggle, drag, reduced motion, independent drawer, language
preferences, provenance labels and uncertainty. Keep synthetic tests distinct
from independently reviewed linguistic or site evidence. Never infer grades
from language preference, script or frequency. No automatic downloads or data
uploads. Do not ship an unapproved corpus or package.

## Stage status

| Stage | State | Evidence |
| --- | --- | --- |
| 1. Long-article annotation coverage | verified | [`reading-v018.md`](../docs/research/browser-v0.9/reading-v018.md), [`reading-v018.json`](../docs/research/browser-v0.9/reading-v018.json) |
| 2. Full dictionary source audit and offline install | verified | [`dictionary-audit-v018.md`](../docs/research/browser-v0.9/dictionary-audit-v018.md), [`dictionary-audit-v018.json`](../docs/research/browser-v0.9/dictionary-audit-v018.json) |
| 3. Independent per-language grading | verified where licensed evidence exists; JA/RU/ES unavailable | [`grade-evidence-v018.md`](../docs/research/browser-v0.9/grade-evidence-v018.md), [`grade-evidence-v018.json`](../docs/research/browser-v0.9/grade-evidence-v018.json) |
| 4. Inflection and contextual disambiguation | verified with explicit bounds | [`morphology-context-v018.md`](../docs/research/browser-v0.9/morphology-context-v018.md), [`morphology-context-v018.json`](../docs/research/browser-v0.9/morphology-context-v018.json) |
| 5. Real website compatibility | verified on 8 public pages; scope-limited | [`real-sites-v018.md`](../docs/research/browser-v0.9/real-sites-v018.md), [`real-sites-v018.json`](../docs/research/browser-v0.9/real-sites-v018.json) |
| 6. Physical macOS Chrome verification | verified (system Chrome, headful, fresh profile) | [`macos-chrome-v018.md`](../docs/research/browser-v0.9/macos-chrome-v018.md), [`macos-chrome-v018.json`](../docs/research/browser-v0.9/macos-chrome-v018.json) |
| 7. Performance and privacy audit | verified; DOM-node leak fixed; long-run heap not claimed | [`performance-privacy-v018.md`](../docs/research/browser-v0.9/performance-privacy-v018.md), [`performance-privacy-v018.json`](../docs/research/browser-v0.9/performance-privacy-v018.json) |
| 8. Complete Chrome Beta test package | verified; local research-only kit delivered in ignored `dist/` | [`beta-package-v018.md`](../docs/research/browser-v0.9/beta-package-v018.md), [`beta-package-v018.json`](../docs/research/browser-v0.9/beta-package-v018.json) |
| 9. Follow-up: four-level manual feedback updated in place | verified; new Chrome Beta kit rebuilt | [`click-unfamiliar-v018.md`](../docs/research/browser-v0.9/click-unfamiliar-v018.md), [`click-unfamiliar-v018.json`](../docs/research/browser-v0.9/click-unfamiliar-v018.json) |
| 10. Follow-up: all five supported languages out of the box | verified; final all-language Chrome Beta kit | [`out-of-box-languages-v018.md`](../docs/research/browser-v0.9/out-of-box-languages-v018.md), [`out-of-box-languages-v018.json`](../docs/research/browser-v0.9/out-of-box-languages-v018.json) |
| 11. Follow-up: selection marker and unlisted-word four-state feedback | verified; r3 Chrome Beta kit | [`selection-marker-v020.md`](../docs/research/browser-v0.9/selection-marker-v020.md), [`selection-marker-v020.json`](../docs/research/browser-v0.9/selection-marker-v020.json) |

## Stage 1 — long-article coverage

The new installed-MV3 gate in
`scripts/test-daily-extension-registration-v051.mjs` runs against the unchanged
handoff reader. It seeds six distinct editorial headwords across paragraphs
0/180/359 of a 360-paragraph, 38,009-character English fixture (default
density 30). All six exact mark locations stayed equal at 25/50/95% scroll,
the last mark was visible at the bottom, late append produced two new unique
marks (total eight), a 60-paragraph replacement cleared old marks and covered
its first/last words without manual rescan, and pause restored exact article
text and textarea value. Six excluded element types had no marks. At Low · 10
density, 15 candidates produced ten marks with `budgetReached`; repeat stayed
at ten, and marking one term known excluded it while keeping ten marks.

No `daily-reader.js` or bundle change was required for that result. The test
now supports `PARENO_CHROME_EXECUTABLE` / `PARENO_HEADLESS`; on macOS the Theme
test uses trusted `i` typeahead instead of `End`, which does not change that
collapsed select in every macOS Chrome build. Chrome for Testing
141.0.7390.37 passed the installed test. This is a synthetic fixture, not broad
vocabulary recall, semantic accuracy or live-site evidence.

Test evidence: `npm test` passed 294 tests total (293 passed, 1 skipped, 0
failed) after correcting the stale file-input inventory assertion in
`tests/browser-sidepanel-v07.test.mjs`; the installed extension script passed.
The initial baseline had failed only that stale 12-vs-15 count assertion.

Commits: `d5a6284` (coverage gate and note), `44f25a3` (stale sidepanel
inventory). Follow-up commits record the tracked JSON and this handoff.

## Stage 2 — source audit and offline install

The live Kaikki catalog was observed on 2026-12-21: dump 2026-12-01,
extracted 2026-12-18, extractors 859b685/76598f8. Its archive was
230,375,114 bytes, SHA-256 `037edd53828056d99459b1a0c627acf7136607ca04bf48e1655fa2477e777b93`.
The existing V0.15 observer reproduced that digest and all five payloads matched
their previous pinned hashes when only the archive label was replaced
(`allPayloadsEqualExceptArchiveLabel: true`). This was treated as a deliberate
research-level pin roll-forward, not a rights approval. All payloads retain
`distributionApproved: false`.

The English, four-language, FreeDict (original and OpenCC normalized) and
ECDICT audits ran against current sources. Counts remained 69,656 English,
102,999 Japanese, 226,068 Korean, 97,422 Russian and 28,744 Spanish headwords.
The rebuilt 80,969-form index has 27 shards and manifest SHA-256
`b9c8d003d59fbd4afb1f54499539e2c7006cb523cf35c59f5cf708e26dfc3b32`.
The single-file research pack is 26,458,776 bytes,
SHA-256 `c48ba5d68291cb8020027efa44d63154c52176d4ca65f30e981b778f8d7188a3`.
Rights references, full counters and per-language digests are in the linked
audit record. Old Kaikki feedback digest keys remain readable as fallback (and
are removed by explicit reset), so the label-only roll-forward does not orphan
existing local decisions; backup allowlists keep both families.

Real installed-extension runs (Chrome for Testing 159.0.8154.112, macOS 26.7.1
arm64, local headless harness) passed: 27-shard unified install, single-file
pack install, offline lookup, offline panel reload with persisted inventory,
corrupt reimport preservation, worker/side-panel removal, ECDICT real install /
use / removal, FreeDict original + normalized script variants, and all four
multilingual packs with independent removal. The offline reload assertions
were added to the tests. `npm test` passed 293 with 1 skipped; the V0.18
installed coverage regression and unified-reading/legacy-feedback fixture also
passed. KRdict/CEFR-J/Octanove grade packs are stage 3 and were not installed
in this stage. No public distribution, human accuracy sign-off or live-site
result is claimed. Full dictionary payloads remain in ignored local artifacts,
not in Git.

## Stage 3 — independent per-language grade evidence

Re-audited the explicit, optional grade sources instead of treating exam
preferences as grades. English uses CEFR-J 1.6 A1–B2 (7,801 rows / 6,864
headwords, 362,610 bytes, `500c7f5b…`) plus Octanove C1/C2 1.0 (2,136 source
rows, 2 quarantined, 2,095 valid rows, 1,954 headwords); combined coverage on
80,969 forms is 5,348 consistent, 669 conflicting and 74,952 ungraded. Korean
KRDict native bands re-audited to 54,827 entries, 10,022 headwords, 9,739
consistent, 283 conflict and 40,921 ungraded; candidate `af4c9ac9…` (1,052,283
bytes), never TOPIK. Real installed tests passed CEFR-J/Octanove import, strict
A1/B1 and C1 selection, corrupt rejection, independent removal, KRDict
threshold and unknown/conflict abstention, TOPIK independence, and the four
separate JLPT/TOPIK/TORFL/CEFR-DELE preferences.

No source-backed lexical-grade corpus was found for Japanese, Russian or
Spanish. JLPT publishes no official post-2010 vocabulary list; OpenJLPT is a
CC BY-SA 4.0 community approximation not audited/integrated here. ELELex is
CC BY-NC-SA and no licensed TORFL/DELE lexical minimum was acquired. Those
languages remain **preference-only with grades unavailable**, explicitly
recorded in the linked evidence; no grade was inferred from script, frequency,
translation or another language. `npm test` passed 293 with 1 skipped, the
page-language preference test passed (made cross-platform with trusted
typeahead), and the real CEFR-J reading-support test passed. No new grade pack
was claimed for the three unavailable languages.

## Stage 4 — inflections and contextual disambiguation

The curated English editorial inflection inventory remains 56 explicit
surface→lemma pairs, synchronized into the bundle; exact headwords take
precedence and there is no suffix guessing. The new-archive explicit `form_of`
audit produced 9,359 surfaces / 10,906 usable relations (1,052 exact-headword
surfaces, 80 ambiguous surfaces, 8,255 unique lemma without an exact headword;
2,126 invalid and 3,455 missing targets were excluded). The real installed
bilingual test ran 60 probes (20 exact / 20 unique / 20 ambiguous, offline,
p95 7.3 ms in this run) and kept automatic annotation and independent accuracy
claims false.

The opt-in context inventory has 14 terms, eight backed by actual V0.18
candidate arrays (ja 2, ko 3, ru 3, es 0). Re-running the real candidate-array
fixture gave 16 positive cue groups and 10 abstentions (conflict/unavailable).
The installed MV3 test now drives the actual worker and content script with
real imported packs for all eight terms, gets tentative `≈` marks (two or more
cues, unique matching gloss, no rival), and gets no mark when rival cue groups
are combined. Spanish has synthetic UI evidence only. English P07.4 sentence
boundary, ambiguity abstention and text-restoration tests also pass. The same
900-character/same-sentence/same-text-run/opt-in/no-target-sent-to-worker
limits apply; this is not general WSD or independent linguistic accuracy.

## Stage 5 — real public-site compatibility

The new real-site script ran the actual unpacked MV3 build in an isolated Chrome
for Testing profile with a temporary manifest copy granting only the tested
origins, after installing the full local bilingual pack and four multilingual
packs. The repository manifest was unchanged, no logged-in content was used,
and no page text was saved. Eight live public pages passed: English Wikipedia,
MDN anchor reference, a GitHub README and a Substack post; plus Japanese,
Korean, Russian and Spanish Wikipedia with the opt-in candidate preview.

Each page reported marks (`30` on seven, `24` on Russian; 30 is the density
ceiling), no duplicate headwords, zero annotations in nav/aside/header/footer/
link/button/textarea/contenteditable elements, a reachable HUD at 25% and 75%
scroll, exact root text restoration on pause, and automatic re-annotation after
a real reload with the same counts. Four non-English pages used their own
pinned multilingual pack and `multiInline: preview`; Korean was detected by
script evidence and GitHub used the lexical fallback. This is site-layout
evidence, not native permission-prompt, X/Medium, SPA, signed-in, paywall or
physical-device acceptance. No universal compatibility claim is made.

## Stage 6 — physical macOS Chrome check

The installed `/Applications/Google Chrome.app` binary (channel `chrome`,
`Chrome/159.0.8154.113`), headful on macOS 26.7.1 arm64 in a fresh temporary
profile, passed the real Wikipedia article check after loading the test copy
through Chrome's test-only `Extensions.loadUnpacked` CDP command (native
permission prompt not exercised). Harness Computer Use approval timed out and
Accessibility/Screen Recording were unavailable, so this was driven through the
CDP pipe; it is distinct from headless Chrome for Testing and was not an
OS-level screenshot or accessibility claim.

With 80,969 local entries the real page produced 30 marks (20,592 chars
scanned), pause restored exact text, resume re-annotated, trusted input changed
the skin to ink, Low · 10 reduced the visible marks to 10, minimizing gave the
38 px icon state, dragging moved the HUD exactly -160/-110 px, the HUD stayed
in the viewport after half-page scroll, and a real reload restored 30 marks,
the ink skin and the free position. Theme/density/resize no longer had to rely
on Chrome for Testing. Native prompt, real OS voice, screen reader, low-end
device profile and store review remain out of scope.

## Stage 7 — performance and privacy audit

The audit found and fixed a real DOM-node leak on repeated Pause→Resume:
removing gloss spans with `mark.remove()` left a new split text node per mark
(nodes rose 1292→1420 over eight pauses). A shared `removeMarks()` helper now
collects direct parents, removes the marks and calls `normalize()`; it is used
by clear/pause, stale/blocked-root cleanup and multilingual cleanup. The
regenerated bundle passed all review tests. On a 360-paragraph synthetic
article (46,440 scanned chars) with the 80,969-entry full pack in headful
installed Chrome 159.0.8154.113, DOM nodes were exactly 729 before enable,
1324 after each of nine scans and 1276 after each pause — no growth — and 729
after site-off. Heap did not return to baseline (0.99 MiB before; 2.36–2.53
MiB after repeated scans), so no long-run heap-reclamation claim is made.

Content-script scan time was 10.8–16.4 ms across nine scans (p50 11.3 ms,
p95/max 16.4 ms); warm Pause→Resume CDP round trips were 142–159 ms (p50
146.7 ms). The report explicitly separates scanMs from IPC wall time and says
this is one local sample, not a device guarantee.

Static privacy regression now asserts only `activeTab/scripting/storage/sidePanel`
permissions, no mandatory host permission, local CSP and only four
extension-bundled `fetch` calls; reader uses only `chrome.i18n.detectLanguage`
and `chrome.runtime.sendMessage`. During nine scan cycles the real browser
recorded zero network requests; an article sentinel was absent from request
data and serialized `chrome.storage.local`, whose only keys were the reading
settings and bilingual generation. No telemetry, remote code, page-body
persistence or new permission was added. `npm test` passed 296 with 1 skipped
(297 total), plus post-fix installed coverage, bilingual real packs/grades,
multilingual grades/context, page-language, English context, unified reading
and system Chrome HUD checks. A post-fix public-site rerun passed the four
English pages; Wikimedia then returned 400 Too many requests before extension
work on the four multilingual pages, recorded as an external limitation.

## Stage 8 — complete Chrome Beta test package

The WXT build was rebuilt with the audited 80,969-form index embedded, then
checked with `check-browser-wxt.mjs`. The complete local research kit is in
the ignored `dist/browser-v018-beta/` folder:

- `PARENO-Browser-v0.18-Chrome-Beta.zip` — 46,138,035 bytes, SHA-256
  `c4f31349caac0164f27d56fc75ec3fcf326cccd9bb7e5e7bf6186546e93017e8`;
  114 entries: 100-file `extension/`, 11 optional resource files, README,
  notices, inventory. This is the complete test kit.
- `PARENO-Browser-v0.18-Full-Extension.zip` — 7,345,712 bytes, SHA-256
  `f73f434f77faaa26c485ede270102adcc9c29c49081384d16f15b3b8f8182f5f`;
  same full WXT extension at archive root for quick Load unpacked.
- `PARENO-Browser-v0.18-Lite-Extension.zip` — legacy UI-smoke Lite (73 files,
  211,029 bytes, SHA-256 `76f1c261…581f9`), not the full dictionary deliverable.

Runtime code revision is `ace8654e42079fc5473676bb48f85b06bafb1b87`; later
commits add packaging/tests/docs only and leave browser-extension and WXT config
byte-identical. `scripts/package-browser-v018-beta.py` builds the kit offline
and validates all resource and embedded-shard pins, package inventory and zip.
The extracted final ZIP passed the real embedded full-build test in a fresh
profile (80,969 forms, offline, no import, initial shard reads 0, first lookup
1, 14.6 ms lookup, 145.9 ms native page). CRCs and the 113-file inventory
matched; no unlisted package file exists. `npm test` passed 296 with 1 skipped.

CI-fix commits also repaired stale `browser-package-inventory-v09.json` (64 →
73 tracked files), the general-coverage HUD expand step, the resource test's
direct CEFR-J file path, and the macOS/Linux page-language select helper. These
are test/packaging repairs, not new product features. No release, main merge,
store submission or public distribution occurred. Residual limits: native
permission prompt, OS voice/screen-reader, low-end/multi-hour profiling and
full Japanese/Russian/Spanish grade coverage remain unverified; site evidence
is page-specific; corpus redistribution approval remains pending.

Final CI on code commit `856c008` (PR #38): all six pull-request workflows
completed successfully — CI, Multilingual V0.4 local browser, Multilingual
V0.4b external resource benchmark, Dictionary D01 source audit, Dictionary
D02.2 bilingual corpus audit and Browser V0.7 interaction QA (all four jobs,
including pinned-resource acceptance, package preflight and native extension
smoke). The final code push's Browser HUD V1.2 QA also passed; Browser Beta
package smoke (Lite) passed at runtime revision `ace8654`. The previous CI
failures were fixed test/packaging drift: platform-specific select helper,
stale 64→73-file package inventory, missing CEFR-J export step, resource path
for the direct 6,864-headword pack and restoring the legacy 50k study pack for
the frozen R04 baseline comparison; general coverage now expands the HUD
before selecting Read selection. No product behavior was changed for those
CI repairs except the previously recorded DOM node cleanup.

## Follow-up — four-level manual feedback, updated in place (2026-12-22)

The first click-flow follow-up (two states, normal re-scan) was superseded
after user feedback about the whole page flashing. `daily-reader.js` now
handles a primary click on any dictionary word in the active readable root,
annotated or not. The local `PARENO word check` prompt offers four choices:
**不认识 / 比较模糊 / 感觉熟悉 / 认识**, stored as `unfamiliar / unsure / familiar /
known`. An annotated word opens the same choices in the full vocabulary
dialog. The first three choices insert or update only the clicked word's
inline Chinese gloss in place; `认识` removes only that word's gloss. Because
the inserted words enter normal text flow, a paragraph may naturally wrap or
move down; the rest of the page is not cleared or rescanned. `familiar` is a
new accepted local state (same grade-based policy path as `unsure`, not known
or unfamiliar override); no proficiency claim is made.

`applyInlineFeedback` marks its own storage write in `pendingLocalFeedback`.
The `onChanged` listener consumes only that matching self-write and returns
before `configure()`. It disconnects the MutationObserver around the mark
edit and reconnects after. `observeChange` ignores focus-outline-only style
mutations on marks, since clicking an annotated word used to schedule a 250 ms
scan via that style change. External feedback edits, Reset, settings changes
and an explicit `__parenoDailyControl('once')` still run the normal
reconfiguration/scan. The result is one-word DOM changes without re-rendering
other mark nodes; evidence asserts status-object identity and original mark
node identity remain unchanged.

The side panel Learning section now includes **My words · 我的单词** grouped by
the four local states (counts and word lists), refreshed by
`chrome.storage.onChanged`; choosing another state moves the word between
groups. `daily-feedback-backup-v07.mjs` accepts the fourth `familiar` state and
exposes `dailyWordGroups` from the same stored feedback. The backup UI text and
README were updated; no new permissions, network or storage prefixes.

Evidence (final code):
- `test-browser-click-unfamiliar-v018.mjs`: 15 candidates/density 10. Trusted
  clicks on unannotated `strategy/perspective/framework/rationale` store
  unfamiliar/unsure/familiar/known. First three add only their glosses (10→13);
  known adds none. Moving `strategy` through all four states later removes only
  its mark (13→12), original mark nodes stay connected, the status object is
  never replaced. Choosing known on an auto mark (12→11) does not refill the
  slot until an explicit `once` scan (returns to 10).
- `test-daily-extension-registration-v051.mjs` with real installed MV3 and
  `chrome.storage.local`: `perspective` unfamiliar inserts `（视角）`, appears in
  My words unknown; then known removes the mark and moves it to the known group
  while other marks stay stable and no scan occurs (isolation-world checks).
- New `test-browser-manual-feedback-full-v018.mjs` with rebuilt WXT build and
  embedded 80,969 forms (`unknownGrades:false`, zero initial marks): real
  `now → 认识`, `hand → 认识`, `magnificent → 不认识` (inline `（壯麗）`) then
  `认识`; no re-scan and no other marks.
- `npm test`: 300 total / 299 passed / 1 skipped. Daily-reading, page-language,
  multilingual real resource/context, general coverage, X/publishing, unified
  reading bridge, installed extension registration, WXT full embedded
  acceptance all passed locally against the final bundle.
- Latest test evidence: `docs/research/browser-v0.9/click-unfamiliar-v018.md`
  and `.json`; local screenshots under
  `.cache/evidence/click-unfamiliar/artifacts/browser-click-unfamiliar/` after
  archiving.

The final rebuilt packages are in `dist/browser-v018-manual-beta/`:
`PARENO-Browser-v0.18-Four-Level-Chrome-Beta.zip` (46,140,992 bytes, SHA-256
`319b1f442f7d60f1946310755cc4250078a046d6ac71c1dfa33d1618e017d0dd`), flat full
extension (7,348,162 bytes, SHA-256
`c444f4f2274d9f9256f3d7f147cc9225f95d6c770abc4f5be6c212ff1e14a034`) and Lite
smoke (215,862 bytes, SHA-256
`b0870018df88e1cfc337df72b1b054a70825c6d7a7b875945d9e5b1062ef4d47`). Source
revision is `81b6c5432b18f9f1cd5737aa0cf400732085304c`; kit has 114 entries and
113-file inventory. Extracted ZIP bundle equals the tested bundle, embedded
acceptance passed, and the extracted full-dictionary click flow passed. The
pre-follow-up packages in `dist/browser-v018-beta/` and
`dist/browser-v018-click-beta/` are retained only as snapshots.

Final CI on `8a0edf6` passed all six PR and four push workflows, including
Browser HUD V1.2 QA with the new four-level click test and the Browser Beta
package smoke. `npm test`: 300 total / 299 passed / 1 skipped.

## Follow-up — all supported languages are out of the box (2026-12-22)

After the user's Russian-site report, the complete full build now bundles the
audited Chinese-gloss dictionaries for all supported languages: English
80,969 forms, Japanese 102,999, Korean 226,068, Russian 97,422, Spanish 28,744.
The extension includes `bundled-multilingual/manifest.json` plus the four
pinned files (158 MB unpacked; 105 extension files). The once-manual workflow
(file picker + Resources install + HUD `Multilingual inline` selection) is
gone for the complete build.

On the first enabled page detected as ja/ko/ru/es, the content script sends
`ensure-bundled` to the background worker. It reads the extension-local
manifest, verifies pinned size/SHA-256 (and shape), installs the matching
dictionary into IndexedDB through `installMultilingual`, then sets the
in-memory candidate mode to `preview` for that language. No remote origin is
contacted; the only new fetches are `chrome.runtime.getURL` reads of
`bundled-multilingual/*`. A stored explicit Off is respected; manually
installed packs and removal still work. Candidate-gloss language evidence now
trusts detected/manual/tentative/declared for these four candidate languages
(no grade inference). English/optional CEFR, Octanove, KRDict and ECDICT grade
resources remain unchanged and optional.

Manual four-level click now covers non-Latin and accented words:
`multilingualWordAt` uses `Intl.Segmenter`, the background `lookup` returns the
local candidate, and `showWordCheck` shows the same four states. The inserted
mark carries `data-pareno-multi-inline="<locale>"` and the existing
`parenoMultiFeedbackV012:<locale>:<digest>:<term>` identity. First three states
add/update only that word's inline gloss; 认识 removes it; no full rescan.

Evidence: new `test-browser-out-of-box-languages-v019.mjs` starts a fresh
profile with all four `multilingualStatus` absent, enables one local origin,
visits ja/ko/ru/es articles without selecting any file or inline preference,
and observes auto-installed dictionaries and `multi-annotated/preview` with
5/2/3/11 hints. In every language it clicks an annotated word, uses the
four-state dialog, chooses 认识 (only that mark removed), then re-clicks the now
unannotated word to get `PARENO word check` and chooses 不认识 (inline gloss
reappears, no rescan). The extracted final ZIP passed this test and the
80,969 English embedded acceptance. Existing page-language, multilingual real
resource/context, installed extension, privacy and reading regressions passed;
`npm test` is 300 total / 299 passed / 1 skipped. Local report:
`.cache/evidence/out-of-box/artifacts/out-of-box-languages-v019/report.json`.

Final package: `dist/browser-v018-out-of-box-beta-r2/`.
Complete kit `PARENO-Browser-v0.18-All-Languages-Chrome-Beta-r2.zip` is
46,143,853 bytes, SHA-256
`ccd4519c3b49da44e118fe52b238adfe7fcf1c5bb236f992a0a7c15d806e8095`;
flat full extension is 44,861,118 bytes, SHA-256
`a0f66c82e88a416a679b223a07c4d7a1df5cf3952a58bd40fb9c67435aaa6c2c`.
Source revision is `4458c30d9dd7c18be91517817f16952eb7ac16dd`; complete kit has
114 entries (105 extension files, 7 optional resources, docs) and inventory
113. The first all-language `browser-v018-out-of-box-beta/` kit (33a467e0…)
is superseded by r2 because its marks flashed during page hydration.
Known limits: only the five languages, candidate glosses ungraded/mixed-script,
no invented gloss for uncovered words, first-use local indexing cost
unprofiled, rights/public release still pending.

r2 hydration-flicker follow-up: on real interior.ru article (21 hints), a 10 ms
in-page probe before the fix measured 10 all-zero mark windows (22 transitions,
33/3005 samples zero) while hydration added article nodes (38→154). The scan
removed all old marks before awaiting local lookup and the 250 ms leading-edge
timer fired on every change. r2 uses a trailing 800 ms quiet window capped at
3 s; after the fix the same page had only two brief zero windows (6 transitions,
8/2972 samples zero; another identical run saw one) then stayed at 21 hints.
A short redraw while late content arrives remains; continuous flashing is gone.
r2 also auto-ensures the bundled pack for a stored `preview`/native candidate
mode (not only unset), with an out-of-box regression that deletes the Russian
dictionary, stores preview, reloads, and sees 3 hints auto-restored. Explicit
stored Off is still respected. After the fix, npm (300/299/1), page-language,
four-level click, installed-extension dynamic, multilingual real-resource and
extracted-r2 tests all passed. Final CI on `4458c30` passed all ten triggered
PR/push workflows (including Browser HUD V1.2 QA and Browser Beta package
smoke).

Final CI on runtime commit `aae4c6b` passed all six PR workflows and all four
push workflows. After UI copy fixes `7978834`, all eight triggered browser/audit
workflows passed; an unrelated generic Desktop job was queue-cancelled at
51006371084 (not a test failure). The final r2 commit `4458c30` then passed all
ten triggered PR/push workflows, including Browser HUD V1.2 QA and Browser Beta
package smoke. Earlier details are in the research doc.


## Follow-up — selection-based four-state marking (V0.20, 2026-12-22)

User reported r2 click still did not mark words. Reproduced the exact
interior.ru article with r2: 21 hints and clicking annotated «арт» opened the
full four-state dialog; after 认识 removed the mark, clicking the same
word-boundary again opened `PARENO word check` (four choices). Click itself
works. The silent case is coverage: the ru pack has 97,422 headwords and
64,233 form records; common inflections like начинается / интимности /
архитектуры were absent, so click intentionally returned no prompt. Implemented
a selection fallback (r3): selecting a single word inside one active-root text
node after a 120 ms quiet window shows a shadow-DOM `标记` pill
(`data-pareno-selection-marker-v020`). Clicking it opens the same four-state
prompt. If lookup has a gloss, same behavior/identity as click; if absent, the
first three states still save familiarity and insert `（未收录）`, never a
guessed translation, and 认识 removes it. Selecting an adjacent already-marked
word opens its existing actions (no duplicate). Pill hides on collapse,
pointerdown elsewhere, scroll, Escape, reconfigure and reader off.
`scripts/test-browser-selection-marker-v020.mjs` passes for ru and en, including
stored feedback keys; extracted r3 ZIP passes that plus all out-of-box/English
embedded tests, and npm is 300/299/1. Known limits: single word in one text
node only; the no-gloss `（未收录）` mark may not survive a full rescan because
the automatic scanner only adds dictionary candidates (state remains stored).
Final package is `dist/browser-v018-out-of-box-beta-r3/`; complete kit
46,145,534 bytes SHA-256
`77ef27ae56e6d515683fc54403c7ea19e8070d19ce9ea05923ac59745485cd59`, full flat
extension 44,862,794 bytes SHA-256
`bcae7f7b43994296b9c33c39e3c4adec34a7be2b4c9fdb18c95c584ce8513a46`.
Runtime revision `20eb85cefe7030949e37bc1025adc06862db7ae2`. r3 includes r2's
quiet-window flicker fix and preview auto-install fix. Full detail:
docs/research/browser-v0.9/selection-marker-v020.md / .json.

Final CI on `c089681` passed all six PR and four push workflows (including
Browser HUD V1.2 QA and Browser Beta package smoke).

## Next action

V0.18 stages 1–8, four-level manual feedback, all-five-language out-of-box
reading, the r2 flicker fix and the V0.20 selection marker have a tested local handoff. Next engineering step is a
separately authorized Chrome Web Store/rights review, native permission-prompt
UAT, broader independent grade/corpus validation and low-end device profiling.
Do not merge `main`, publish, or redistribute the research data without explicit
authorization.
