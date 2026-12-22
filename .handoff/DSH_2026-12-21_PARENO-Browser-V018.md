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
| 9. Follow-up: click word → mark unfamiliar → show gloss | verified; new Chrome Beta kit rebuilt | [`click-unfamiliar-v018.md`](../docs/research/browser-v0.9/click-unfamiliar-v018.md), [`click-unfamiliar-v018.json`](../docs/research/browser-v0.9/click-unfamiliar-v018.json) |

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

## Follow-up — click a word to mark it unfamiliar and reveal its gloss (2026-12-22)

After the stage-8 handoff, `daily-reader.js` now handles a normal primary click
on an unannotated dictionary word in the active readable root. It opens the
local `PARENO word check` prompt with the word and “认识这个词吗？”; the gloss is
not shown before the choice. **不认识，显示解释** writes the existing
`unfamiliar` feedback key through `api.local.set`, triggers the normal scan,
and the density-prioritized word then shows its inline Chinese gloss. **认识**
writes `known` and suppresses the hint; **关闭** leaves feedback unchanged.
Clicking an already annotated word still opens the existing full vocabulary
dialog (meaning/source/context, known/unfamiliar/unsure/reset, Speak, Close).
Selections, modified clicks, links, forms, code, contenteditable and words
outside the active root are not intercepted. Hover lookup, legacy feedback
keys, permissions, network boundaries and article restoration are unchanged.

Evidence: `test-browser-click-unfamiliar-v018.mjs` uses trusted mouse clicks on
a 15-candidate/density-10 fixture: `strategy` becomes `（策略）` only after the
unfamiliar choice, storage has `unfamiliar`, count stays 10, Pause restores the
source; `evidence` choosing known persists and stays unannotated. The installed
MV3 regression additionally uses real `chrome.storage.local`: `perspective`
becomes `（视角）` after the same flow. `npm test` is now 298 total / 297 passed
/ 1 skipped. On commit `86f97a0`, Browser HUD V1.2 QA (including the new test),
Beta package smoke, Multilingual V0.11 audit, V0.7 interaction QA and all PR
workflows passed; D02.2 needed one retry after an external CEFR-J download
timeout.

The rebuilt packages are in `dist/browser-v018-click-beta/`:
complete kit `PARENO-Browser-v0.18-Click-Chrome-Beta.zip` (46,139,316 bytes,
SHA-256 `f6811d201bfc57df97bc0693dfe064eda0b2dafd146d9cec21b814f4f3c714cc`),
flat full extension (7,346,580 bytes, SHA-256 `845bb7dbef616abbfd0a44983890dedafbd4e12a8de580a2998eee61f93e1d04`) and Lite
smoke (213,262 bytes, SHA-256 `a9d69015772fadde3f48b5f954842c43c12a1ccf1691c0697c5889204e3d2db4`). The extracted complete kit
has the same reader bundle as the tested source, README includes the new flow,
and passed the embedded 80,969-form offline acceptance. The pre-click package
in `dist/browser-v018-beta/` is kept as the stage-8 snapshot.

## Next action

V0.18 stages 1–8 and the click-to-unfamiliar follow-up have a tested local
handoff. Next engineering step is a
separately authorized Chrome Web Store/rights review, native permission-prompt
UAT, broader independent grade/corpus validation and low-end device profiling.
Do not merge `main`, publish, or redistribute the research data without explicit
authorization.
