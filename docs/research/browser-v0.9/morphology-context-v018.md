# Browser V0.18 stage 4 — inflections and contextual disambiguation

Date: 2026-12-21. Branch: `feat/dictionary-v0.10-unified`. Machine-readable
counts are in [`morphology-context-v018.json`](morphology-context-v018.json).

## Explicit inflection, not suffix guessing

The editorial English inventory retains 56 curated surface-to-lemma pairs
(`browser-extension/daily-inflections-v07.json`, for example
`evaluates → evaluate`). The list, the embedded copy in `daily-reader.js` and
the bundle remain byte-synchronized; exact headword matches take precedence.
There is still no general suffix stripping or automatic lemma guess.

The V0.18 archive audit produced 16,581 explicit `form_of` source relations:
2,126 invalid, 3,455 targets absent from the installed index, 9,359 distinct
surfaces and 10,906 usable relation records. Of these, 1,052 surfaces are also
exact headwords, 80 have multiple candidate lemmas and 8,255 have one unique
lemma without an exact headword. Candidate payload: 1,225,685 bytes,
SHA-256 `5ed6908ce9694c8d2b536566a4aac3704d118930519ca8a924336030bb8ef2ac`;
the payload is research-only and not committed.

The real installed bilingual-extension test exercised 60 probes against the
rebuilt index: 20 exact, 20 unique-morphology and 20 ambiguous, offline. It
observed p95 7.3 ms for this run, kept `automaticAnnotation: false` and
`independentAccuracyVerified: false`. An ambiguous form never selects a lemma,
an exact headword wins, and the unknown/unsupported case abstains. This is an
adapter/source relationship test, not a claim of general morphological accuracy.

## Contextual disambiguation

The opt-in V0.15 contextual inventory has 14 editorial terms, of which eight are
backed by source-aligned candidate glosses from the pinned Chinese-edition
Kaikki pack (Japanese 2, Korean 3, Russian 3, Spanish 0). The separate
`test-v015-context-candidate-evidence.mjs` was rerun using actual candidate
arrays from the rebuilt V0.18 four-language packs. It returned 16 deterministic
positive cue groups and 10 abstentions (including conflict and unavailable
groups). These deterministic cues exist only to audit exact source-aligned
glosses; they are not independent linguistic evaluation.

The previously missing installed-worker integration is now covered in
`scripts/test-browser-multilingual-zh-v011.mjs`. After really importing the
four verified local packs and the KRDict candidate, the real MV3
worker returned context candidates and the content script produced tentative
`≈` marks for these eight source-backed terms:

`重い`, `高い`, `사과`, `시장`, `연기`, `лук`, `замок`, `клетка`.

Each positive selection had at least two distinct cues, exactly one matching
installed gloss and no rival, with the tentative label. A sentence combining
both positive rival cue groups produced no mark (abstention) for every tested
term. Spanish still has synthetic candidate-UI tests only; no real Spanish
context term is claimed. `test-browser-daily-reading-v051.mjs` also passed the
English P07.4 contextual tooltip, sentence-boundary, ambiguity-abstention and
original-text-preservation regression.

Boundaries remain unchanged: only the assigned sentence inside the same
source-text node run is inspected (maximum 900 characters); the target is
excluded; the sentence is not sent to the worker; at least two distinct cues
and one exact candidate are required; rival clues abstain; a candidate set over
two glosses can only produce a tentative mark. No new translation is
manufactured and no morphological cue inference is added. Original text
restoration and unknown/conflict abstention are preserved. `npm test` passed
293 with 1 skipped after these test additions.
