# PARENO V0.3 field evidence audit
Date: 2026-12-06. Ten user-run V0.2 Prompt sessions. Review of visible final answers and pasted terminal log, not a controlled experiment. User-labelled hosts/client/model labels are observational; Muse identity and underlying versions unresolved. No raw images, private names, chat titles or transcripts included.
| Host | Correction | Professional | Bank | Reading | Dictionary | Exact command | Style | Historical score |
|---|---|---|---|---|---|---|---|---|
| Grok | pass | pass | missing | pass | partial | pass | Expanded | 85/100 (retired) |
| Muse | pass | pass | missing | pass | partial | pass | Compact | 91/100 (retired) |
| Perplexity | pass | pass | pass | partial | partial | pass | Research | 87/100 (retired) |
| DeepSeek | missing | pass | pass | pass | partial | pass | Compact | 72/85 (retired) |
| OpenCode CLI | pass | pass | pass | pass | partial | pass | Developer candidate | 77/85 (retired) |
| 豆包 / Doubao | fail | pass | pass | partial | partial | pass | Glossary / Hybrid | 66/85 (retired) |
| Antigravity | pass | pass | missing | pass | partial | pass | Compact / Developer candidate | 87/100 (retired) |
| Gemini | pass | pass | pass | partial | partial | pass | Expanded | 84/100 (retired) |
| WorkBuddy | fail | pass | pass | pass | missing | pass | Compact + Visuals | 74/85 (retired) |
| Claude | pass | pass | pass | pass | partial | pass | Compact | 89/100 (retired) |

Pass = observed requested behavior (not a full certification); partial = behavior with quality gap; fail = visible omission; missing = inadequate evidence. Basic text assistance observed in 10 environments; no external Enhanced/Native, installed Skill, independent audio or persistent profile verified. Separate display capabilities from language tier. Historical weighted scores preserved for audit only: 15 correction, 15 professional, 15 sense, 10 level, 10 selection, 15 layout, 10 preservation, 10 continuity. Prior scores did not use identical coverage; subjective dimensions lack repeated calibrated ratings. Do not normalize, impute missing points, rank, or present these as success percentages. Doubao and WorkBuddy correction omission is now fail rather than pending; DeepSeek final answer gap remains missing. Antigravity's full denominator despite missing bank is not a comparable score. WorkBuddy dictionary evidence missing despite previous partial overall denominator. OpenCode visual layout unobserved. Replace aggregate grades with per-case states. No-error announcements are minor UX defects, not false corrections. Explicitly distinguish affordance (action possibility relative to actor) from signifier (cue); many examples conflate them. Text dictionary cases partial, not failed for audio fallback. No direct test of B1 adaptive learning, no independent citation/etymology validation.
## Evidence summaries
- **Grok** (Desktop / Jojo; screenshots): Corrected question; English definitions inside glosses; no bank test shown; text IPA and example; signifier distinction imperfect.
- **Muse** (Desktop / Jojo; identity unresolved; screenshots): Corrected word order; short Chinese hints; no bank evidence; text dictionary conflates visible cue and action possibility.
- **Perplexity** (Desktop / Best; screenshots): Sources displayed (not independently checked); recurring Chinese and Russian summaries conflict with requested compact assistance; correct bank senses; text dictionary; extra no-error messages.
- **DeepSeek** (Web / DeepThink; screenshots): Final correction region absent; visible planning is not final-answer evidence; correct bank senses; technical glosses; text dictionary blurs affordance/signifier; repeated no-error notices.
- **OpenCode CLI** (Sisyphus Ultraworker / Big Pickle (display label); user-pasted terminal log): Final correction, bank and architecture responses visible in pasted log; dictionary text only, imperfect concept distinction; exact command; terminal wrapping not observed. Ignore internal status text.
- **豆包 / Doubao** (Desktop / Fast; screenshots): First final answer starts with recommendations, omitting correction; long essay ends with glossary, not inline; correct bank senses; text dictionary with conceptual ambiguity.
- **Antigravity** (Desktop / Gemini 4 Hydrogen High (display label); screenshots): Correction and architectural inline glosses visible; no bank answer; text dictionary; no file-operation proof.
- **Gemini** (Desktop / Auto; screenshots): Long bilingual definitions interrupt prose; no-error notices; dotted underline observed but interaction untested; text dictionary; exact command.
- **WorkBuddy** (Desktop / Hy4 flash (display label); screenshots): First final answer omits correction; flow diagram, HCI map, bank comparison and architecture diagram visible; no separate dictionary answer; command exact. Render mechanism unverified.
- **Claude** (Desktop / Sonnet 5.5 Medium Manual (display label); screenshots): Corrected question; clear action versus signifier distinction in usage note but examples blur distinction; sparse essay hints; repeats no-error notices; exact command.
## Release gates
Repeat in fresh matched sessions, same prompts, profile, model/client, 3 runs per arm, blind manual ratings. Record exact copied final answers and device/version/date, with consent; keep screenshots private until explicitly redacted and approved. See experiment.md. No runtime host changes made. 13 original documented routes and ten observed environments are different populations, not additive certified counts.
