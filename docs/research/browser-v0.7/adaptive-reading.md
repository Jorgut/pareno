# V0.7-P07 adaptive reading: scope and evidence

## Implemented
- Rank unique exact vocabulary candidates globally within the existing 2,000-text-node / 50,000-character bounded article scan.
- Explicit unfamiliar and unsure feedback outranks unseen terms; known terms are suppressed. Professional terms retain priority among equal feedback states.
- Reserve longest non-overlapping phrases before ranking. Maintain DOM order and density cap (10/30/60).
- Preserve existing annotations during incremental scans; newly arriving content competes for remaining capacity. Preference or feedback reconfiguration rebuilds annotations.
- Diagnostics distinguish known-only text from unmatched vocabulary and identify grade coverage as unverified.

## Not implemented or validated
- The bundled glossary has 256 editorial entries. The optional 10,000-entry ECDICT candidate remains local-import only; coverage is not independent recall.
- A1–C2 setting is a preference, not a proficiency estimate. No verified grade dataset is attached to the daily glossary; no fabricated grades or automatic context sense selection.
- English lexical-overlap ranking in the side panel is tentative; daily glosses are candidate meanings.
- Feedback remains version/source scoped. No cross-product sense-ID migration or cloud sync.
- No claim of installed Chrome, live X/Substack/Medium validation, new dictionary licensing clearance, or performance pass. PR #34 is independent and still requires reconciliation.

## Acceptance
Run ordinary CI and browser fixture workflow. Verify exact phrases, global feedback priority under 10-annotation budget, known-only diagnosis, existing P03/P06 regressions. Independently benchmark large imported dictionaries and confirm real sites before release.

## P07.2 source frequency
The existing audited local ECDICT candidate includes frequencyRank; the local parser validates range 1500–30000 and preserves it. Daily reader now retains this field for ECDICT entries after editorial overrides. Explicit learning feedback and domain/editorial priority precede frequency. Within the remaining ECDICT group, valid ranked forms sort by decreasing source rank (rarer forms first); unranked forms retain document order ahead of ranked forms. This is a deterministic candidate prioritization policy, not an empirically validated difficulty scale. Tooltip and aggregate diagnostics identify source frequency, not CEFR. No new frequency or dictionary payload shipped.
The repository's V0.4e research already provides wordfreq 3.1.1 / CEFR-J 1.6 study-list builders. Prior recorded 50k English study list includes 6,336 forms with exact headword/POS source grade records; this is not sense-level grading. Browser daily-reader integration of these independent resources, license review, exact POS linkage, and independent natural-text accuracy remain open. See docs/research/multilingual-v0.4/lexical-expansion-v04e.md.
P07.2 Chromium regression uses synthetic storage rows to exercise the rank policy at 10,000 entries, not actual audited data import or performance certification.

## P07.3 optional CEFR-J source evidence
Reuses the three V0.4e English study-list payload hashes observed in CI 47795118830, job 146546819401 (5,000 / 20,000 / 50,000 forms; 3,575 / 6,078 / 6,336 forms with grade records). Explicit file import checks bytes, SHA-256, source/version, schema, rank sequence, distinct forms, and source grades; stores only headword/POS grade records in separate local storage. No source data bundled or downloaded automatically. Redistribution review remains open.
The daily reader displays all source records for the matched headword (base-form evidence labeled for inflections). Only unanimous exact-headword records above the chosen preference receive a ranking advantage, within existing editorial/domain priority groups and below explicit feedback. Conflicting levels, missing records and inflections get no grade-ranking advantage. No inferred C1/C2, sense-level grades, automatic proficiency assessment, or lower-level suppression. The ungraded filter remains unchanged because no contextual sense grades are verified. Rank behavior is an experimental policy, not measured learning effectiveness.
New tests exercise rejection of wrong bytes, consent and pinned edition consistency; browser tests inject synthetic grade records into mocked storage. A successful import of actual historical payload bytes in the extension and independent linguistic validation remain unverified. Existing research builders are documented in lexical-expansion-v04e.md.

## P07.4 context evidence
Reuses shared contextual-v04d lexical overlap ranker with seven original editorial headwords (architecture, circulation, equity, deduction, regression, acquisition, friction), fourteen candidate glosses and original English cue text. Source glossary meanings remain unchanged. Each annotated match evaluates the same-text-node sentence fragment around the target offset, at most 240 characters on either side; hover evaluates the available text node. At least two distinct cue matches and a strictly greater top score are required. Ties and insufficient evidence abstain. No probability, verified POS, automatic sense selection, translation replacement or sense-specific learning migration. Tooltip displays tentative gloss and cue overlap separately from all original meanings. Results stored in a WeakMap for inserted annotation lifetime, not raw passage text or persistent user history; existing annotations may retain evidence until rebuilt. Multi-node sentences, dynamic edits, negation and broader semantics remain limitations.
The controlled browser sentences and Node contrasts are authored with the candidate inventory and do not estimate independent accuracy. Human review and a blinded natural corpus remain required. No ECDICT sense splitting, third-party data import or new network requests.
