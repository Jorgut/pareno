# Phase 2.13 Final acceptance — NOT RELEASE APPROVED

Observed prior candidate 212faf4a7f1254915334acef0a97516a673dc9c0: Chromium, WebKit and Firefox browser matrix passed (47686256773), general CI passed (47686262914). Independent evaluation contracts passed (47686187657); no independent human gold scores. Seven-language corpus same-snapshot import passed (47684096368); Arabic/Korean missing definitions remain unresolved.

## Local research integration
From repository root:
```sh
python3 scripts/lexical-v04d-data.py --source oewn
python3 -m pip install openpyxl==3.1.5 et-xmlfile==2.0.0
python3 scripts/lexical-v04d-grading.py --source cefr
python3 scripts/lexical-v04d-local-bridge.py --port 8765
```
Open http://127.0.0.1:8765/writer/index.html or /reader/index.html or /conversation/v03.html and explicitly enable local resource queries. Exact headword/POS grades are separate from senses and proficiency. No raw dictionary upload, no remote query, no automatic import or install. Local server refuses non-loopback Host/Origin. Read-only SQLite indexes from prior research scripts; source metadata pins are not independent database authenticity checks. Seven additional corpus languages are supported by the bridge when a matching local research index exists; full rebuild/bridge verification not yet observed. CC-CEDICT snapshot may change upstream; mismatched sources fail closed. Research data must not be redistributed without license review.

## Release blockers
- Latest real-data browser integration and regression results must be observed, not assumed.
- Full independent human-reviewed retrieval/WSD evaluation, missing Arabic/Korean definitions, C1/C2 and non-English grading evidence.
- Actual native Reader/Writer integrations, real AI host adaptation, five physical-device environments, human audible audio evidence.
- Data distribution terms, compact on-device resource management and production security/privacy review.
- Keep PR #23 draft, no merge, no deployment; main and earlier baselines unchanged.

## 2026-12-07 observed integration follow-up

CI run 47750402409, job 146401672783: real pinned OEWN and CEFR-J data successfully queried on three Chromium web prototypes. bank returned 18 dictionary senses and 2 headword/POS grading rows. Cross-origin POST rejection, unknown query and opt-in behavior passed. No physical-device evidence.

Reconciled historical split digests against run 47684096368 actual logs; the earlier bridge constants were not the observed split values. Source metadata remains a provenance record, not a cryptographic verification of the SQLite file itself. Added real-index smoke tests for all 11 locale variants, three product pages each, plus unknown queries and source metadata. Standard sources (en, zh-Hans, zh-Hant, ja) and seven-language corpus groups run separately; results pending. Tests use a single fixed positive lookup per locale, not independent coverage or WSD evaluation. Only aggregate results may be uploaded. Prior corpus rebuild and new smoke matrix are separate runs; the latter rebuilds the pinned archive to test the actual databases within the same runner. Release remains blocked.
