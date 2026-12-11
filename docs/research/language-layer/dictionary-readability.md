# V0.10 Dictionary & Readability Engine

Consolidates DR-001–014 with existing profile, lexical levels, renderer and Learning Log. No new product or production version bump.

| IDs | Scope | Gate |
|---|---|---|
| 001–002 | Flesch-Kincaid and Reading Ease, counts and CMU coverage | formula/unit checks; validate real prose against reference tool |
| 003–004 | Licensed provider interface and ACTFL research | no provider or certification; commercial rights and real credentials required |
| 005–008,010 | WNDB, CMUdict, generic CSV/JSON local import and indexed lookup; ECDICT rights | full corpus validation; native MDict/StarDict pending |
| 009 | offline sense suggestion, optional consented matcher adapter | actual AI provider not installed; no fabricated sense |
| 011–012 | existing profile/annotation engine, dictionary details, sense feedback and explicit Learning Log export | no automatic persistence/native reader integration |
| 013–014 | unit tests and quality protocol, docs and attribution | real device audio and measured benchmark pending |

## Readability references and limits
Kincaid et al. (1975), https://eric.ed.gov/?id=ED108134. FK = 0.39 W/S + 11.8 Y/W - 15.59; FRE = 206.835 - 1.015 W/S - 84.6 Y/W. English prose only; short samples and technical terms/numbers/abbreviations can distort. No clamp, no school placement claim. Syllable heuristic for uncovered words, report coverage. Neither formula assesses a person's CEFR or actual comprehension. CEFR Companion Volume 2020 remains communicative proficiency reference. ACTFL Guidelines 2024 assess real-world listening, speaking, reading, writing; official usage terms limit reproduction to nonprofit educational uses: https://www.actfl.org/use-of-actfl-proficiency-guidelines-and-issuing-of-official-actfl-tests . Research reference only; no copied descriptors or equivalence table. Lexile commercial use restriction: https://hub.lexile.com/text-preparation-guidelines/ . ATOS provider: https://www.renaissance.com/resources/atos-analyzer/ ; commercial integration rights not established. Both absent by default; adapter accepts only actual provider-reported results with source ID, explicit user consent and separately verified contract. No estimates named Lexile/ATOS.

## QA protocol
Use a pinned source pack and independent manual gold set stratified by POS, ambiguity, spelling, domain and difficulty. Measure exact match, sense precision/recall, abstention, gloss errors and coverage; human review of correctness. Benchmark load time, peak memory, lookup p50/p95, corpus/version and device; synthetic fixture is not a corpus performance result. Compare model calls and actual provider-reported input/output tokens on identical tasks, offline baseline versus optional AI, record failures and quality; no projected savings claimed. Tests verify zero calls for offline hits and no consent. Test audio on physical device and check screen-reader, touch and natural wrapping. Do not collect actual private content without consent.

## Implementation update
CMUdict is vendored byte-for-byte with original license and verified full data in CI; built demo includes opt-in local pack. OEWN official archive is independently downloaded and tested by Dictionary corpus validation workflow; optional full offline artifact is contingent on success. Existing plugin now exposes an explicit local dictionary/readability command, uses the configured model only on consented ambiguous lookups, writes selected sense feedback via the existing Learning Log append queue, and keeps its profile in session memory. Native reader annotation integration and actual device validation remain separate gates. No paid or proprietary data/API enabled.
