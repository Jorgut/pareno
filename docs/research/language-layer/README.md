# PARENO Language Layer V0.1 integration

Status: proposed skill baseline, not a released app feature. Integrate into the existing PARENO brand and repository. Preserve the current Writing skill, Obsidian plugin, macOS desktop, website, build pipeline and mixed license boundary. Do not create a competing standalone repository.

## Work-first architecture
Task intent and source evidence → full-depth answer → optional language profile and contextual correction → vocabulary selection → capability-aware renderer. Writing remains in pareno-writing; existing-source reading in pareno-reading; everyday assistant dialogue in pareno-conversation. Shared policies are under pareno-conversation/references. Extract runtime packages only after concrete client integration needs are confirmed.

## Benchmarks and sources
Prior V0.1 research referenced Kindle Word Wise, Readlang (https://readlang.com/), Language Reactor (https://www.languagereactor.com/), LinguaLayer (https://lingualayer.wqndy.com/), and Agent Skills (https://agentskills.io/specification). These are design references, not claims of hands-on evaluation or code reuse. The LinguaLayer name is not used as an independent brand because of public overlap. CEFR and candidate vocabulary sources are documented in the profile policy.

## P0 acceptance backlog
| ID | Requirement | Initial status |
|---|---|---|
| LL-001 | Continuous prose; no annotation-induced blank lines | ChatGPT rich renderer failed user test; plain fallback specified |
| LL-002 | Native above-word ruby with natural wrap | Pending client implementation |
| LL-003 | One-click English word pronunciation | Pending client verification |
| LL-004 | Click gloss for dictionary details | Pending client implementation |
| LL-005 | Independent spoken definition | Pending client verification |
| LL-006 | Independent spoken example | Pending client verification |
| LL-007 | Consent-based provisional CEFR-aligned assessment | Policy defined; engine pending |
| LL-008 | Personal word-sense profile and explicit feedback | Policy defined; storage pending |
| LL-009 | Host adapters and graceful fallback | Policy defined; host testing pending |
| LL-010 | Long answers, charts, exact quotes, citations and code | Fixtures defined; evaluation pending |

## Release gates
Phase 1: standalone installable skills, documented limitations, fixture review. Phase 2: Obsidian reading prototype with real inline ruby, dictionary and local TTS, verify accessibility and natural flow. Phase 3: optional profile persistence and calibrated estimates, then desktop/browser feasibility. Do not change current production version numbers until integration and regression checks pass.

The public repository must not include actual personal learner feedback, screenshots of private chats, API credentials or private document text. No third-party data bundled. Existing MIT versus proprietary Desktop boundary remains unchanged.

## V0.10 integration implementation
- Shared policy files are mirrored into both skills; an equality test prevents drift. Existing writing prompt sections and generated guidance remain unchanged.
- src/language-profile.ts: typed, versioned local profile, separate modalities, opt-in evidence, manual reading override, explicit word-sense feedback and persistence gate. The scorer and persistent store are not connected to the model yet.
- src/learning-log.ts: shared append-only local log writer and explicit vocabulary feedback formatter; existing writing save and two opt-in Obsidian selection commands share it. Entries with unspecified sense are not automatically converted into mastery judgments. No new network requests.
- V0.10: skills + profile contract + log integration + prototype; no released app version change. V0.11: real Obsidian reader with accessibility and device/audio checks. V0.12: consented persistent profile and calibrated scoring. V1.0: unified verified product. No new packages until needed.
- Tests: npm run typecheck, npm test, npm run build, existing website build and macOS selftest through CI. Browser/device and actual agent rendering remain manual acceptance gates. Do not treat fixture structure or successful CI as verified audible speech or CEFR accuracy.

## CEFR assessment expansion
See [consolidated assessment plan](assessment-plan.md) and [source/rights register](../../../datasets/ATTRIBUTION.md). This supersedes duplicate task lists without changing production versions. Local wordlist import and original reading screener are implemented; full V1.6 download, calibrated automatic assessment and real host acceptance remain gates.

## Dictionary & Readability expansion
V0.10 includes local formula and dictionary engine, user-authorized data imports, offline-first sense selection and prototype feedback export. See [DR workstreams and release gates](dictionary-readability.md). V0.11 targets real native reading and local storage; V0.12 calibration and consented learning; V0.13+ platform adapters. No full dictionary data bundled or commercial rating available yet.
