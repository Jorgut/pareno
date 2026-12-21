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
| 2. Full dictionary source audit and offline install | next | Source registry and full audit/import evidence to be recorded |
| 3. Independent per-language grading | pending | No preference-only grade claim allowed |
| 4. Inflection and contextual disambiguation | pending | Existing scope remains explicit and bounded |
| 5. Real website compatibility | pending | Local controlled fixtures are not live-site acceptance |
| 6. Physical macOS Chrome verification | pending | Chrome for Testing is not system-Chrome acceptance |
| 7. Performance and privacy audit | pending | Existing HUD timing is not an end-to-end device profile |
| 8. Complete Chrome Beta test package | pending | No new release or public distribution |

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

## Next action

Run stage 2 from the current handoff: inspect the candidate archive editions,
hashes, attribution, retention and permissions; run the bilingual and
multilingual audits; verify real-pack offline installation, lookup, reload and
removal; report missing resources separately. Do not treat a new candidate
digest as an approved redistribution pin.
