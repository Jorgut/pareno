# PARENO Browser | Codex → DSH | 2026-12-21

Task pareno-browser-v018. Prepared by Codex following Skill Atlas cross-agent collaboration guidance. Manual repository handoff. DSH receipt pending. No local checkpoint JSON or CLI resume record. Codex stops implementation here.

## DSH 接手指令

请接手 Jorgut/pareno 的 Browser 研发，从 V0.18 长文覆盖与词库验证开始。先读取本文件、仓库实际规则及已有任务状态。核对工作区、分支、基线与上游差异，报告接手回执后直接开展验证。保留其他人的未提交改动。不要重置、强推、合并 main 或发布。当前交接范围不包含桌面端实现。

```sh
git status --short --branch
git remote -v
git fetch origin
git log -1 --oneline origin/feat/dictionary-v0.10-unified
git merge-base --is-ancestor af5ac33d1682738977039ed9a73d9dfdb7101c65 origin/feat/dictionary-v0.10-unified
git diff --stat af5ac33d1682738977039ed9a73d9dfdb7101c65..origin/feat/dictionary-v0.10-unified
```

若本地分支不同或有并行工作，使用独立 worktree 从核对过的远端提交开始。若基线不是祖先，先核查分叉。回执写明实际 HEAD、工作区状态、读取的规则、首项测试与未验证项。此文档提交在基线之后。仅核对了远端，用户 Mac 上的未提交文件未知。

## Evidence to read first

- docs/research/browser-v0.9/reading-v017.md. Tested 902352bd18e4e74a3c753521d03500a6b1722a28. [HUD](https://github.com/Jorgut/pareno/actions/runs/50822126904) and [WXT](https://github.com/Jorgut/pareno/actions/runs/50822129495). 360 paragraphs, 42,766 characters. Three scroll checks and pause restoration passed. Known targets were seeded only at the start. Four MDN samples were replayed locally. Public results are logged, including skips, without an accuracy gate.
- docs/research/browser-v0.9/hud-motion-v016.md. Preserve icon toggle, drag, reduced motion, independent drawer, language preferences and annotation stability. 23 keyboard toggles passed in a controlled fixture. Physical Mac frame performance remains open.
- docs/research/browser-v0.9/multilingual-context-v015.md. [Candidate evidence](https://github.com/Jorgut/pareno/actions/runs/50818681343). Eight real terms, 16 decisions and 10 abstentions. Spanish contextual grounding remains open. Automatic regional detection and tentative context are opt-in. Preserve uncertainty and source alternatives.
- [Bilingual audit](https://github.com/Jorgut/pareno/actions/runs/50821035592) and [multilingual audit](https://github.com/Jorgut/pareno/actions/runs/50821035585) previously blocked on catalog edition drift. Recheck current source. Prior candidate equality under normalized provenance does not approve repinning, installation or redistribution.

## V0.18 execution order

1. Reproduce with scripts/test-daily-extension-registration-v051.mjs. Seed distinct known terms at the beginning, middle and last paragraph, below the hint limit. Assert exact per-location marks after scroll, late append and article replacement, no duplicates, no edits in excluded controls, exact source restoration on pause. Separately exercise exhausted density and known-term exclusions. Record baseline before changing browser-extension/daily-reader.js. Regenerate daily-reader-bundle.js using the repository build and verify parity.
2. Inspect scripts/dictionary-v015-source-candidate.py, scripts/dictionary-v010-kaikki-audit.py and scripts/dictionary-v011-multilingual-zh.py. Verify current archive edition, hashes, attribution, retention and permissions before any source migration. Keep mismatch checks. Run both full audits, installation, offline lookup, reload and removal against real packs. Report missing resources separately. Do not ship unapproved data.
3. Measure eligible tokens, distinct lemmas, unknowns, incorrect glosses and skipped terms per language on independent prose. Separate exact matches, inflections and phrases. Verify failed public fetches are visible. Test live layouts and physical macOS Chrome where available. Preserve site consent, local processing, original text and independent reading levels. JLPT, TOPIK, TORFL and CEFR/DELE preferences alone do not establish lexical grades.
4. Run the existing HUD and WXT workflows against the exact code SHA. Include a loadable test build with installation steps and a precise resource inventory when validated. Return changed paths, test logs, unresolved failures, upstream sync status and next action. Update task evidence at each milestone.

Later scope proposed for V0.19–V0.22 covers grading, contextual meanings, live sites, privacy and performance. Desktop Kindle, Apple Books and WeRead feasibility follows Browser acceptance. No universal compatibility claim.
