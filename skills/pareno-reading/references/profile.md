# Language profile and assessment

Reference: Council of Europe CEFR Companion Volume (2020), https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-companion-volume-and-its-language-versions

CEFR describes communicative proficiency, not a universal word ranking. Use A1–C2 as support settings and separately track evidence for reading, writing, listening and speaking. Grammar, vocabulary and domain familiarity are internal assistance dimensions, not official CEFR certifications.

## Consent and evidence
- Begin with self-report, optional placement exercises, or unknown. Record provenance, scope, date, and uncertainty for estimates.
- Voluntary authentic writing supports writing estimates. Reading requires comprehension evidence; speaking/listening require suitable audio tasks. Do not infer unobserved skills from text chat.
- Explicit known/unknown word-sense feedback is stronger than incidental clicks. Clicks alone do not prove knowledge or ignorance. A single response or short quiz does not establish an overall CEFR rating.
- Adapt gradually on repeated independent evidence. Show uncertainty and allow manual override, disablement and deletion. Do not collect private chat text or send data to a cloud service without consent. Never claim persistence when the host does not provide it.
- Chinese college English exams must not be equated with CEFR without a validated mapping for the specific exam.

## Annotation heuristics
Per 100 English prose words, initial suggested maximum-ish ranges: A1 8–12, A2 6–10, B1 3–6, B2 2–4, C1 0–2, C2 0–1. These are product hypotheses, not CEFR standards. Adjust by comprehension and user preference; never force quotas. Use short clauses and concrete examples at A1/A2, natural professional prose at B1/B2, precise professional prose at C1/C2. Keep domain terms and simplify explanations rather than knowledge.

## Data candidates
CEFR-J (https://www.cefr-j.org/) is a candidate for lexical data. Verify the exact dataset version, coverage, attribution, redistribution and commercial-use conditions before importing. Do not assume coverage through C2 or universal sense-level classification.
English Vocabulary Profile (https://www.englishprofile.org/) and Oxford 3000/5000 (https://www.oxfordlearnersdictionaries.com/) are research references; do not scrape, bundle or redistribute without appropriate rights. No third-party dataset is included in this revision.

## Implementation contract
The opt-in profile model in src/language-profile.ts separates manual reading support from modality-specific provisional estimates. Only independently rubric-scored observations may enter its assessment boundary. Three consistent distinct sessions are required before changing an estimate, at most one adjacent level at a time after initialization. This is a heuristic, not a validated placement test; no automatic raw-chat scorer exists yet. Local Obsidian vocabulary commands record explicit feedback in the existing Learning Log with unspecified sense, not global mastery; they do not automatically populate the runtime profile. Persistence and synchronization remain opt-in future integrations.

## V0.10 lexical and assessment additions
CEFR Companion Volume 2020 is the reference for communicative proficiency; no descriptors copied. CEFR-J V1.6 covers A1–B2 only. Local CSV import supports V1.5 or V1.6 with source/version and actual retrieval date. No raw dataset bundled. The official V1.6 archive could not be retrieved here. Use POS-aware lookup; ambiguous or missing entries remain unknown, not C1/C2. Domain-specific explicit word-sense feedback overrides general estimates, never automatically infer from occupation. The original 12-item placement screener is unvalidated and reading-only; low confidence even with all answers correct. A manual assistance setting overrides estimates; disagreement reduces confidence. See repository datasets/ATTRIBUTION.md and docs/research/language-layer/assessment-plan.md for implementation. Never claim automatic raw-chat CEFR scoring or official certification.

## Readability and dictionaries
Keep US Flesch-Kincaid/Flesch Reading Ease text metrics separate from CEFR learner proficiency. Never generate official Lexile, ATOS or ACTFL scores. Prefer local authorized dictionaries and record source/version/sense. Unknown and ambiguous remain explicit; use optional AI only with consent and preserve source definitions. See datasets/dictionary/README.md for import and rights boundaries.

