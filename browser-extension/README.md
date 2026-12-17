# PARENO Browser · 0.9.0-beta.1 (internal test)
## Verified installation candidate, 2026-12-17

Tested source revision: `6ac0fc5d663981fa509f156b08a7f03feb25f718`.
[Download the WXT internal test artifact](https://github.com/Jorgut/pareno/actions/runs/50072271671/artifacts/17123634498).
[Full native and packaged CI](https://github.com/Jorgut/pareno/actions/runs/50072271671).
Artifact retention: 2026-12-31 UTC. Requires repository access. Not a public release.

1. Back up existing learning records and settings where supported. A new unpacked installation path can produce a different extension ID and separate local storage.
2. Extract the artifact. Open chrome://extensions/, enable Developer mode and choose Load unpacked. Select the directory containing manifest.json.
3. On an English HTTPS article, open the extension popup and explicitly enable automatic reading for that site. Choose English / Simplified Chinese and a reading preference. The HUD offers pause, resume and density controls. Check site authorization if no hints appear.

## Optional local research resources

The default contains **450 editorial rows**, not the full 80,969-form index. Full dictionary data is not bundled in the test artifact. Generate the local research files from the exact tested source revision using Python 3 and network access to the pinned upstream sources:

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

In the updated Browser candidate, select this one .pareno-dict file instead of the 28 JSON files. Expected size: 26,458,776 bytes. Import still validates the original pinned manifest and every shard before replacing the existing dictionary. The one-file importer is under CI verification and is not available in the older artifact linked above. No third-party resource is uploaded by this workflow.

The Kaikki compressed source alone is about 230 MB. If upstream snapshots or checksums change, stop; do not bypass verification. In the sidepanel, open Resources / Unified English–Chinese dictionary (research), select manifest.json plus all 27 shards under artifacts/dictionary-v010/d03, and click Install unified dictionary. The manifest must match SHA-256 c6ac7a73e84fa085e265b3d596344c5a6934de3227d74413a4c6473e0a44f07f. Local import and offline lookups were verified in CI.

For C1/C2 headword evidence, download the exact [Octanove CSV](https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/d4e45b75b38f27b30dfc5c44d8c571aec7e7092f/octanove-vocabulary-profile-c1c2-1.0.csv) from its pinned source and use Resources / Advanced English grades (research). The optional existing CEFR-J study list supplies A1–B2 evidence separately. Advanced resource import/removal preserves the bilingual dictionary. A reading preference is not an assessment of proficiency.

## Acceptance scope

WXT artifact passed offline native Chromium fixture tests for actual dictionary import, worker lookup, webpage hints, phrase boundaries, pause/resume, corrupt-import rejection and resource removal. The test does not establish actual third-party website compatibility, physical-device performance, independent linguistic accuracy or distribution approval. Chinese glosses may contain mixed scripts. Morphology and contextual candidate evaluation remain research-only. No Chrome Web Store release.

Earlier V0.7/V0.8 deterministic packaging scripts have a historical fixed inventory; do not use them as evidence of this WXT artifact's validity. For current build verification, use scripts/prepare-browser-wxt.mjs and scripts/check-browser-wxt.mjs and the Browser Beta package smoke workflow. See docs/research/dictionary-v0.10/README.md for corpus provenance and research history.
