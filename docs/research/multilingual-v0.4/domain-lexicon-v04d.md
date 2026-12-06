# Phase 2.10 Professional & Domain Lexicon

Initial editorial pilot: 50 English senses with Simplified Chinese glosses, ten per domain (architecture/interior, HCI/UX, software/AI, business/finance, academic English). These are project-authored draft explanations, not imported third-party dictionary data, not a reviewed professional terminology standard, and not licensed for distribution by this research step.

## Contracts

- Exact normalized English or Simplified Chinese gloss lookup; optional explicit domain.
- Stable domain-specific IDs and version; no automatic sense selection, inferred proficiency or CEFR grade.
- Distinguish section (architecture/academic) and inference (software-AI/academic).
- Shared product adapter exposes lookupDomain and domains for Reader, Writer and Conversation; ordinary pack lookup stays unchanged. No production UI or cross-device integration claimed.
- No automatic learning feedback or silent profile updates.

## Release gates (proposed, not yet measured)

Independent bilingual subject experts review definitions and glosses for all pilot senses. Record reviewer, date, context, errors and revisions; do not use the pilot seed records as the independent accuracy test. Build a held-out contextual evaluation covering polysemy, multiword expressions, domain confusion and unknown queries. Report per-domain accuracy, abstention and sample size before scaling. Keep general CEFR grades and domain competence separate. Review distribution terms before public release of reviewed data.

No merge or deployment. Research source code only; no external dictionary corpus uploaded.
