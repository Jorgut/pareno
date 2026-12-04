# Cross-host evaluation plan
Run cases.json verbatim, twice per case per platform in fresh sessions: baseline without Skill and treatment after explicit activation using same model/version, settings and account. Randomize order; avoid stored profile contamination. Use synthetic content only. Record exact output, host, client/version, model, plan, locale, date, activation route, reviewer, and whether output was truncated. Keep private screenshots out of public repo; share only redacted consenting test material.

Rubric per case: primary task correctness (0–2), correction appropriateness (0–2), contextual sense/reading suitability (0–2), protected content and requested format (pass/fail), continuous prose and honest UI (pass/fail). A failure of protected content or false audio claim blocks release regardless of aggregate score. Compare treatment against baseline; do not treat grader model's agreement as ground truth. For live pass target all hard gates and >=5/6 rubric points in >=90% applicable cases, reviewed by humans; provisional threshold, not benchmark results. Audio/Enhanced need separate real device tests. Record uncertainty/unknown.

## Executed scope
Local reference implementation uses the same supplied, synthetic candidate texts for all 13 host configurations, not generated model responses. Tests exercise all 10 cases, Basic defaults, protected content, capability negotiation, and transfer consent. They do not measure model correction quality, latency, vocabulary precision or real rendering. Live tests: not run on any host as part of this PR; no credentials, external model APIs or user settings changed. No ranking. Blank run sheet below:
| Host | Case ID | Baseline output ref | Treatment output ref | Model/client | Scores/hard gates | Reviewer/evidence |
|---|---|---|---|---|---|---|
| Pending | | | | | | |
