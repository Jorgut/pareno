# Phase 2.8 validation gates
Existing full corpus run 47677527707 observed in progress; do not trigger duplicate multi-GB acquisition. Add independent lightweight importer contract tests: language isolation, deduplication, ambiguous sense retention, form-of links, NFC, SHA256 mismatch, atomic preservation after failed import. Synthetic only, no corpus accuracy claims. Remaining gates: inspect actual per-locale counts and skipped records, establish representative independently annotated lookup set, report recall/precision and missing glosses, validate offline restart and device latency, verify snapshot and licenses before redistribution. Corpus script currently uses dynamically discovered snapshot and observed hash, not a release-pinned archive. No release approval. No merge or deployment.


## Phase 2.9: observed baseline and quality follow-up (2026-12-06)

Historical full import: https://github.com/Jorgut/pareno/actions/runs/47677527707, head d16fd8770fd73a7b5a79da659e4b3e75a2c36a12. Snapshot 2026-10-01; SHA-256 5ff2c072f8099f2d2ce484bd6957bf179f046d2ad37bc36555edf8bb84cb5291. Compressed bytes 3082476978; expanded bytes 26613558507. Aggregate only, not redistribution approval.

| Locale | Indexed records | Unique forms | Skipped events |
|---|---:|---:|---:|
| es | 878803 | 775381 | 138 |
| fr | 460515 | 391262 | 105 |
| de | 634004 | 353019 | 18 |
| ru | 492633 | 428203 | 92 |
| ko | 75424 | 51716 | 6693 |
| ar | 60090 | 26920 | 196443 |
| he | 23918 | 14395 | 16 |

Skipped events mix invalid entry and sense events; they are not unique missing words. Relation-only forms are separate navigation records, never glosses or demonstrated learner knowledge. Preserve original counts; new importer exposes reason totals and explicit form_of/alt_of edges. Synthetic contract run 47684076590 passed. Same-snapshot full rerun 47684096368 in progress when inspected. No claim of improved real-world recall or accuracy until rerun and independent human review.

CEFR-J 1.6 archive now pinned to previously observed SHA-256 c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a. Historical 7801 term/POS/level records, A1 1166, A2 1411, B1 2445, B2 2779. Do not infer C1/C2, non-English equivalence, or individual proficiency. Release blocked on verified grading rerun, independent held-out lexical review, actual device integration and distribution license review. No merge or deployment.
