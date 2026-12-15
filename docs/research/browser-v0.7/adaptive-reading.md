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
