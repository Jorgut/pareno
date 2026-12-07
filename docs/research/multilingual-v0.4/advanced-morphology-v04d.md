# Advanced Morphology & Semantic Disambiguation (experimental)
Observed run 47754997844: Korean baseline 51716 exact forms, supplemental 45963, intersection 18455, added 27508, union 79224 (+53.1905%). Arabic baseline 26920, supplemental 52632, intersection 3755, added 48877, union 75797 (+181.5639%). Six supplemental product checks passed. Exact forms are not lemmas or repaired missing definitions. Run 47755881593 passed previous real-data UI regression.

## Optional analyzers
Kiwi Python 0.24.1 and model 0.24.0; project documentation https://bab2min.github.io/kiwipiepy/ identifies Apache-2.0 for both in this release family (older <=0.23.2 remain LGPL). Version pins, not complete transitive hash lock; actual installation and model quality still require evidence. Token offsets, POS and candidate dictionary forms retained; predicate +다 is a heuristic. No automatic selection.

CAMeL Tools 1.6.0 MIT code, calima-msa-r13 database 0.4.0 GPL v2. Official data catalogue https://github.com/CAMeL-Lab/camel-tools-data/blob/main/catalogue-1.6.json supplies archive and member SHA-256 pins; acquisition verifies both model and license file. Modern Standard Arabic only, single-token input, candidate root and morphological features, no dialect certification. The model is not bundled, no automatic runtime download, no redistribution approval.

Explicit research setup:
- pip install kiwipiepy==0.24.1 kiwipiepy-model==0.24.0
- pip install camel-tools==1.6.0
- python3 scripts/lexical-v04d-advanced-data.py
- PARENO_CAMEL_DB=artifacts/lexical-v04d/camel/morphology.db PARENO_ADVANCED_MORPHOLOGY=1 python3 scripts/lexical-v04d-local-bridge.py
Then explicitly enable local resources and advanced analysis in Reader, Writer or Conversation. Model output is separate metadata, not yet used automatically for expanded dictionary retrieval or sense ranking. The loopback request carries only the queried term, not the context textarea or full document. If disabled or missing, baseline query remains available.

## Validation
Actual provider smoke workflow runs isolated jobs, not independent gold labels. Previous English lexical-overlap ranker remains unchanged. Next: independently reviewed morphology and WSD sets, compare baseline with actual context-aware models, report precision/coverage and abstention with per-language evidence; no auto-selection or numerical confidence before calibration. No model files, third-party data, merge or deployment.
