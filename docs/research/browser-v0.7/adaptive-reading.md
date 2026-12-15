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
