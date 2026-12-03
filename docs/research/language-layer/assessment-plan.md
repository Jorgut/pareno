# V0.10 consolidated assessment integration

| Workstream | Earlier integration + assessment tasks | Implementation | Gate |
|---|---|---|---|
| Standards/data | prior 4,5; new 1,2,4,9 | CEFR citations, source register, local POS-aware CSV import | official 1.6 original archive and redistribution review pending |
| Skills | prior 1,2,3,4,8; new 8 | existing standalone skills + mirrored policy and host fallback | real host tests pending |
| Profile | prior 5,6; new 3,5,7 | existing profile + domain word feedback, separate confidence, manual override; existing local log commands | calibrated observation scorer and persistent profile integration pending |
| Placement | new 6,7 | original 12-item reading screener, conservative contiguous bands, low confidence only | psychometric validation pending; no speaking/listening claims |
| Renderer | prior 7,8; new 8 | existing A+C+Audio + shared annotation engine + local import and placement in built browser demo | real device audio/host tests pending |
| QA/docs | prior 9,10; new 10 | regression tests, fixtures, README and provenance | CI and accuracy study; test cases do not prove population accuracy |

## Accuracy protocol
Use a held-out, consented, diverse set of reading tasks, native/professional reviewers, and adjudicated contextual glosses. Measure annotation precision/recall against human labels, missed critical terms, false hints for known words, POS ambiguity handling, unsupported guesses and reading comprehension. Segment by proficiency and professional field. Estimate calibration against independently measured reading proficiency only, with uncertainty and sample sizes; separately evaluate other modalities. No published accuracy threshold or percentage without data. Avoid storing raw private conversation or assessment answers by default. Manual override always wins; explicit feedback is stronger than clicks.
