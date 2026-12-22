# PARENO Browser · 0.9.0-beta.1 (internal test)
## Verified installation candidate, 2026-12-18

Tested source revision: `f575febd26f9de50cb75148bf32b81a99a198075`.
[Download the Lite WXT internal test artifact](https://github.com/Jorgut/pareno/actions/runs/50234531822/artifacts/17199375966).
[Full native and packaged CI](https://github.com/Jorgut/pareno/actions/runs/50234531822).
Lite artifact retention: 14 days after generation. Requires repository access. Not a public release.

1. Back up existing learning records and settings where supported. A new unpacked installation path can produce a different extension ID and separate local storage.
2. Extract the artifact. Open chrome://extensions/, enable Developer mode and choose Load unpacked. Select the directory containing manifest.json.
3. On an HTTPS article, open the extension popup and explicitly enable automatic reading for that site. English uses the graded path; Japanese, Korean, Russian and Spanish use local candidate glosses. The HUD offers pause, resume and density controls. Check site authorization if no hints appear.

### All supported languages are out-of-box dictionaries

The complete full build embeds the audited Chinese-gloss dictionaries for
Japanese, Korean, Russian and Spanish beside the 80,969-form English index.
With a site enabled, the first page whose language is ja/ko/ru/es automatically
verifies/installs that bundled dictionary locally and sets **Candidate glosses**
for it. No file picker or HUD mode change is required. A stored **Off** choice
is respected, and manual import/removal remains available. This mode is
ungraded research evidence, not JLPT/TOPIK/TORFL/DELE grades. Candidate glosses
may use mixed Chinese script. Lite/raw builds without the bundle retain the
older manual optional-resource flow.

### Four-level manual reading feedback, updated in place

With reading enabled (or in one-time mode), click any dictionary word in the
readable article, whether it already has a hint or was skipped (for example
because of its grade). The local prompt asks “认识这个词吗？” and offers four
states: **不认识**, **比较模糊**, **感觉熟悉** and **认识**. They are saved
as `unfamiliar`, `unsure`, `familiar` and `known` in the existing local
feedback records. The Side panel → Learning → My words list groups words by
these four states; changing a state moves the word out of its old group.

When a word has no local dictionary candidate, clicking it intentionally
does not open the prompt. To mark such a word, drag-select the single word in
the article: a small floating **标记** button appears. It opens the same
four-state prompt. If the dictionary has no sense for it, the first three
states insert only a **（未收录）** familiarity mark and do not invent a
translation; 认识 removes it. Selecting a word that is already annotated opens
its existing actions rather than adding a duplicate.

Choosing the first three states saves the feedback and updates only the
clicked word's inline Chinese gloss in place, without scanning or redrawing
the rest of the page. The inserted text may change normal line wrapping in
that paragraph. Choosing **认识** removes only that word's inline gloss (if
it had one); it does not add a hint to an unannotated word. The dialog opened
by clicking an existing gloss uses the same four states and retains meaning,
source/context evidence, Speak, Reset and Close. **关闭** leaves feedback
unchanged. Links, forms, code, contenteditable regions, selections, modified
clicks and non-readable areas are not intercepted. Feedback changes never
start a full-page rescan; reload, explicit reading controls or settings
changes still recalculate hints from the latest stored feedback.

## Recommended: Full local build, no manual dictionary import

From the project root of the current development branch, with Python 3, Node.js 22+ and npm installed, run:

```sh
python3 scripts/dictionary-v011-multilingual-zh.py
PARENO_LOCAL_MULTILINGUAL_DIR="$(pwd)/artifacts/dictionary-v011/multilingual-zh" \
  bash scripts/build-browser-full-local.sh
```

The builder also accepts `PARENO_LOCAL_INDEX=<the audited d03 directory>` to
skip regeneration. Without `PARENO_LOCAL_MULTILINGUAL_DIR` it builds only the
English full index and prints that the non-English bundle was omitted.

The builder acquires the exact pinned source snapshots, verifies their derived index, embeds all 27 dictionary shards and creates artifacts/browser-full-local/PARENO-Browser-Full-Local.zip. Load the extracted ZIP or browser-wxt/.output/chrome-mv3 unpacked in Chrome. No separate resource import is necessary. This is a local research build; public or private package redistribution has not been approved by the project. The one-command builder and native Full fixture both passed [CI 50234531822](https://github.com/Jorgut/pareno/actions/runs/50234531822). The local ZIP was 7,313,879 bytes, embedding 80,969 forms; the native test verified zero initial shard reads, one shard read for first lookup (22.4 ms on the latest CI runner), and offline webpage annotations without import. The CI deletes the Full ZIP before uploading the Lite artifact. The Lite download does not contain those shards.

HUD supports nine preset positions, free dragging, click-to-minimize and restore, persisted coordinates/state, resizing and keyboard movement. Desktop and emulated touch CI [50232494651](https://github.com/Jorgut/pareno/actions/runs/50232494651) passed. The real installed MV3 and WXT packages also passed click-to-minimize, drag while minimized, preserve annotations, reload with exact saved position and state, and restore via real Chrome storage at `8c3cf62365b63156167ec25f67d489e5bffcc905` ([HUD QA](https://github.com/Jorgut/pareno/actions/runs/50232494651), [WXT smoke](https://github.com/Jorgut/pareno/actions/runs/50232494710)). [Native screenshots and geometry evidence](https://github.com/Jorgut/pareno/actions/runs/50232494651/artifacts/17198536485). Playwright 1.56.1 passed all three active acceptance workflows. Real X and Medium compatibility still requires user retest.

## Reading preference and grade evidence

The installed reader now enforces the shared research policy: consistently graded words at or below the selected level are excluded from automatic hints, even with unused annotation capacity. Conflicting or absent headword grades obey Include ungraded vocabulary. Explicit known/unfamiliar feedback overrides the selection policy. Hover lookup remains available even when an automatic hint is excluded. No inference of learner proficiency or contextual sense grades. Full dictionary data does not automatically install the separate grade sources.

Verified strict filtering: [HUD/controlled reading QA](https://github.com/Jorgut/pareno/actions/runs/50233971481), [WXT native package smoke](https://github.com/Jorgut/pareno/actions/runs/50233971467), [raw/WXT native with actual Octanove C1 source evidence](https://github.com/Jorgut/pareno/actions/runs/50233971488). The earlier research inventory audit found 5,348 consistent grade matches, 669 conflicting forms and 74,952 ungraded forms among 80,969 dictionary forms.

### Direct A1–B2 source grade import (verified)

The direct CEFR-J import at `f575febd26f9de50cb75148bf32b81a99a198075` uses the existing local research source and avoids building wordfreq study lists. Native raw and WXT acceptance passed in [CI 50234531822](https://github.com/Jorgut/pareno/actions/runs/50234531822), including real B1 headword response to A1/B1 preferences, corrupt replacement refusal and explicit removal. Both [HUD QA](https://github.com/Jorgut/pareno/actions/runs/50234531799) and [WXT package smoke](https://github.com/Jorgut/pareno/actions/runs/50234531812) passed. The latest Lite download above includes the direct importer, not the actual grade data.

From the project root:

```sh
python3 -m venv .venv-pareno-grade
source .venv-pareno-grade/bin/activate
python -m pip install openpyxl==3.1.5
python scripts/lexical-v04d-grading.py --source cefr
python scripts/export-cefr-daily-v052.py
```

Open Resources → English study list · CEFR-J evidence (research). Select `artifacts/lexical-v04d/cefr-daily-v052.json` and explicitly install. The exact pinned export contains 7,801 POS/level rows across 6,864 normalized headwords, 362,610 bytes, SHA-256 `500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9`. It replaces the existing optional A1–B2 study list only; the bilingual dictionary, Octanove resource and learning feedback remain separate. No automatic downloads or redistribution. If the upstream archive or export changes, stop rather than bypassing the checksum. Keep Include ungraded vocabulary on for broader coverage; with no grade pack installed and unknown grades excluded, ungraded terms receive no automatic hint unless explicitly unfamiliar.

## Real-site acceptance (manual, before release)

Use the Full local build for vocabulary coverage tests; the Lite artifact is for UI smoke tests. Record the revision, browser/OS, site, reading preference, observed words and result. Do not share private account data or article text unnecessarily.

| Check | Expected result |
| --- | --- |
| X and Medium: enable reading on each site, open English text | Eligible unfamiliar words receive annotations; record representative missing or incorrect glosses |
| Click the PARENO HUD icon twice | Collapse to icon, restore without losing settings |
| Drag when expanded and collapsed; resize the window; reload | HUD stays reachable, retains placement, and does not toggle on a drag |
| With local CEFR grade evidence installed, switch A1 / B2 | Known-grade eligibility responds to the selected preference; unknown grades remain distinguishable; preference is not a proficiency assessment |
| Pause/resume; navigate within a single-page site | Hints stop/resume cleanly without duplicate overlays |
| Disconnect network after the article loads and look up a word | Full dictionary lookup works offline |

CI fixture checks are not evidence that these real-site tests passed. Record physical-device results separately.

## Optional local research resources

The Lite download contains **450 editorial rows**, not the full 80,969-form index. Full dictionary data is not bundled in the test artifact. Generate the local research files from the exact tested source revision using Python 3 and network access to the pinned upstream sources:

```sh
python3 scripts/dictionary-v010-freedict-audit.py
python3 scripts/research-ecdict-v051.py
python3 scripts/dictionary-v010-kaikki-audit.py --freedict artifacts/dictionary-v010/d01/candidate.json --ecdict artifacts/browser-v051/ecdict/candidate.json
python3 scripts/dictionary-v010-build-index.py --freedict artifacts/dictionary-v010/d01/candidate.json --kaikki artifacts/dictionary-v010/d022/candidate.json
```

To create a single-file resource after building the index, run:

```sh
python3 scripts/pack-bilingual-v010.py artifacts/dictionary-v010/d03 artifacts/dictionary-v010/PARENO-en-zh.pareno-dict
```

In the updated Browser candidate, select this one .pareno-dict file instead of the 28 JSON files. Expected size: 26,458,776 bytes. Import still validates the original pinned manifest and every shard before replacing the existing dictionary. The one-file importer passed raw and WXT native Chromium CI 50094116161 and is available in the current Lite candidate. No third-party resource is uploaded by this workflow.

The Kaikki compressed source alone is about 230 MB. If upstream snapshots or checksums change, stop; do not bypass verification. In the sidepanel, open Resources / Unified English–Chinese dictionary (research), select manifest.json plus all 27 shards under artifacts/dictionary-v010/d03, and click Install unified dictionary. The manifest must match the V0.18 research pin SHA-256 b9c8d003d59fbd4afb1f54499539e2c7006cb523cf35c59f5cf708e26dfc3b32. Local import and offline lookups were verified in CI; this is not redistribution approval.

For C1/C2 headword evidence, download the exact [Octanove CSV](https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/d4e45b75b38f27b30dfc5c44d8c571aec7e7092f/octanove-vocabulary-profile-c1c2-1.0.csv) from its pinned source and use Resources / Advanced English grades (research). The optional existing CEFR-J study list supplies A1–B2 evidence separately. Advanced resource import/removal preserves the bilingual dictionary. A reading preference is not an assessment of proficiency.

## Acceptance scope

WXT artifact passed offline native Chromium fixture tests for actual dictionary import, worker lookup, webpage hints, phrase boundaries, pause/resume, corrupt-import rejection and resource removal. The test does not establish actual third-party website compatibility, physical-device performance, independent linguistic accuracy or distribution approval. Chinese glosses may contain mixed scripts. Morphology and contextual candidate evaluation remain research-only. No Chrome Web Store release.

Earlier V0.7/V0.8 deterministic packaging scripts have a historical fixed inventory; do not use them as evidence of this WXT artifact's validity. For current build verification, use scripts/prepare-browser-wxt.mjs and scripts/check-browser-wxt.mjs and the Browser Beta package smoke workflow. See docs/research/dictionary-v0.10/README.md for corpus provenance and research history.
