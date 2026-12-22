# Browser V0.18 stage 8 — complete Chrome Beta research test package

> Follow-up: the final all-supported-languages build (English, Japanese,
> Korean, Russian and Spanish) is recorded in
> [`out-of-box-languages-v018.md`](out-of-box-languages-v018.md). This stage-8
> page and the `browser-v018-beta/`, `browser-v018-click-beta/` and
> `browser-v018-manual-beta/` folders remain earlier snapshots.

Date: 2026-12-22 (Asia/Almaty). Branch: `feat/dictionary-v0.10-unified`.
Machine-readable package details are in
[`beta-package-v018.json`](beta-package-v018.json). The packager is
`scripts/package-browser-v018-beta.py`; it uses only local files and performs
the checksum/inventory checks below.

## Deliverables

The final zips are in the Git-ignored `dist/browser-v018-beta/` folder:

| File | Bytes | SHA-256 | Purpose |
| --- | ---: | --- | --- |
| `PARENO-Browser-v0.18-Chrome-Beta.zip` | 46,138,035 | `c4f31349caac0164f27d56fc75ec3fcf326cccd9bb7e5e7bf6186546e93017e8` | Complete research kit: loadable extension + README, notices, inventory and optional audited resource files |
| `PARENO-Browser-v0.18-Full-Extension.zip` | 7,345,712 | `f73f434f77faaa26c485ede270102adcc9c29c49081384d16f15b3b8f8182f5f` | Same complete WXT build as a flat, extension-only ZIP; extract and select the folder with `manifest.json` |
| `PARENO-Browser-v0.18-Lite-Extension.zip` | 211,029 | `76f1c261d639b4792fa8f9a01a0dbc3005674e766da359d72a978000029581f9` | Legacy 73-file Lite path for UI smoke only; not the full dictionary build |

Runtime/browser code revision: `ace8654e42079fc5473676bb48f85b06bafb1b87`.
Later branch commits add packaging, tests and documentation; `browser-extension/**`
and the WXT configuration are unchanged from that revision. All three are local
research artifacts, not Chrome Web Store packages, not a main merge, and not a
redistribution rights approval.

## Complete kit contents

- `extension/`: the **complete WXT Chrome MV3 build**, 100 files (about 27 MB
  unpacked), manifest `PARENO Browser (Beta)` / `0.9.0-beta.1`, service worker
  and side panel. It embeds the audited 27-shard, **80,969-form** English–Chinese
  index so no manual import is required for that dictionary. Embedded manifest
  SHA-256: `b9c8d003d59fbd4afb1f54499539e2c7006cb523cf35c59f5cf708e26dfc3b32`.
- `resources/`: 11 optional local research files:
  - four Chinese-gloss packs (ja/ko/ru/es) with their independent pins,
  - KRDict source-native Korean bands (never TOPIK),
  - CEFR-J 1.6 A1–B2 and Octanove C1/C2 English grade evidence,
  - ECDICT 10,000-entry candidate,
  - FreeDict original 2026.12.07 and OpenCC 1.1.9-normalized script variant.
- `research/english-explicit-morphology-candidate.json`: explicit-form research
  evidence only; the side panel has no importer for it.
- `README.md` (install steps and per-resource side-panel mapping),
  `NOTICES.md` (source attribution/licensing boundaries) and `inventory.json`
  (SHA-256 and byte count of every other file in the kit: 113 entries).
- No raw corpus, unapproved source, Japanese/Russian/Spanish lexical grade
  pack or distribution approval was added. Every source-derived payload keeps
  its own `distributionApproved:false`/pending label.

The ZIP has one top-level folder, 114 entries in total, valid CRCs and no file
outside the inventory (except the inventory itself). Extract it, open
`chrome://extensions`, enable Developer mode, choose **Load unpacked** and select
the kit's `extension` folder. For optional packs, use the matching side-panel
Resources section listed in `README.md`. The popup/side-panel site permission
flow is still Chrome's normal per-origin prompt; no host permission was
pre-granted for an end user.

## Verification

- `PARENO_LOCAL_INDEX=<audited d03 directory> bash scripts/build-browser-full-local.sh`
  built the WXT extension with the embedded index. The new single-file/full
  package path is gated on the new `b9c8…` manifest pin.
- `node scripts/check-browser-wxt.mjs` passed: manifest version/name,
  `activeTab + scripting + storage + sidePanel` only, no mandatory host
  permission, optional `https://*/*`, local CSP, worker content, runtime asset
  parity and local HTML references.
- `test-browser-embedded-v010.mjs` passed against the **final ZIP extracted to
  a fresh directory**: 80,969 forms built in, no import, offline, 0 initial shard
  reads, 1 first-lookup shard read, lookup 14.6 ms, native page 145.9 ms.
  The flat Full-Extension ZIP's extracted manifest/index match the kit.
- CRC verification passed; `inventory.json` covers all 113 files other than
  itself; the complete ZIP is 46,138,035 bytes and the packager's SHA-256 is
  recorded above. Rebuilding the inventory in the docs matches the package.
- `npm test` passed 296 tests with 1 skipped (297 total). The legacy package
  path was rebuilt after its source inventory was brought up to date (73 files);
  the general-coverage and resource tests were corrected for the current UI
  expand state and direct CEFR-J pack path. The browser beta-package smoke is
  retained too.

## Final CI

On code commit `856c008` (PR #38), all six pull-request workflows completed
successfully: CI, Multilingual V0.4 local browser, Multilingual V0.4b external
resource benchmark, Dictionary V0.10 D01 source audit, Dictionary V0.10 D02.2
bilingual corpus audit, and Browser V0.7 interaction QA (all four jobs,
including pinned-resource acceptance, legacy package preflight and native
extension smoke). The final code push's Browser HUD V1.2 QA also passed. The
Browser Beta package smoke passed at runtime revision `ace8654`; it runs the
Lite build, while the complete full build was validated locally above. Those
checks repaired the pre-existing stale inventory/CI test setup and the macOS
select helper, confirming the package and regression paths rather than only
the standalone scripts.

## Known limits and follow-up

No Chrome Web Store submission, signing/publication, main merge or deployment was
done. Native site-permission-prompt, real OS/voice/screen-reader, low-end device
performance and broad linguistic-quality acceptance remain unverified. Site
layout evidence is page-specific; the post-fix site rerun hit Wikimedia rate
limiting for four multilingual pages. The resource license review remains
pending (see `NOTICES.md`); do not upload or redistribute this kit without the
separately required review.
