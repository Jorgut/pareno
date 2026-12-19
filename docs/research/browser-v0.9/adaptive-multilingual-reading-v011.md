# PARENO Browser V0.11 adaptive multilingual reading and Desktop handoff

## Product contract

Page source, explanation language, study languages, and proficiency preferences are independent. Detection is based on locally sampled eligible article text, not account identity or website location. A source choice must never rewrite the user's confirmed study target, support language, or another language's reading preference. Auto is default on each permitted page; page-local manual correction is available. Mixed/uncertain text abstains rather than pretending to be English; an ambiguous ASCII technical list or short Latin-only English preference fallback is labelled unverified.

The first implementation uses Chrome i18n.detectLanguage (bounded 4,000-character sample), a conservative fallback and source-specific reading-level preferences. It does not increase host permissions, send page contents to PARENO servers, or persist article text. Explicit selection translation uses the local Chrome Translator when available, with an availability check, model-preparation progress, a 2,000-character bound, and no cloud fallback. Translation is a separate operation from graded vocabulary annotation. Only the existing English-Chinese graded annotation route is active. Non-English grade selections are preferences only until compatible lexical, morphological and grade resources pass acceptance.

## Independent grade schemes

| Source | Scheme | Preference values | Grading runtime |
|---|---|---|---|
| English | CEFR | A1, A2, B1, B2, C1, C2 | Existing headword evidence; optional packs, incomplete coverage |
| Spanish | CEFR / DELE | A1–C2 | Not active |
| French, German, Italian, Portuguese, Dutch | CEFR | A1–C2 | Not active |
| Japanese | JLPT | N5, N4, N3, N2, N1 | Not active |
| Korean | TOPIK | 1, 2, 3, 4, 5, 6 | Not active |
| Russian | TORFL | A1–C2 | Not active |
| Others | No default grade mapping | Unset | Not active |

A test framework describes proficiency, not automatically the level of every word. No guessed crosswalk between frameworks. Each pack needs versioned source, license, morphology/segmentation, part-of-speech and sense evidence, coverage, independent evaluation, unknown/conflict handling, and documented redistribution scope.

References: https://www.coe.int/en/web/common-european-framework-reference-languages/level-descriptions ; https://www.jlpt.jp/sp/e/about/levelsummary.html ; https://www.niied.go.kr/web/NIIED/contents/niiedEng/eng_topikOverview ; https://preparatory.hse.ru/en/torfl ; https://examenes.cervantes.es/es/dele/que-es

## HUD performance

The final interactive layout commits immediately; visual chrome transitions at 170 ms, using short transform/opacity animations without layout polling. State persists independently of animation. Honor reduced-motion preference, rapid toggles, drag, keyboard activation, narrow screens and reload. This is an implementation target and automated regression, not a claim of measured 60 fps on every device.

## Desktop Universal Reading (after browser acceptance)

Existing desktop/Sources/ParenoDesktop/Selection.swift already uses AXUIElement for focused element, selected text and range bounds; the desktop product is primarily a writing/selection utility. Build a separate read-only Reading Mode, preserving the current writing behavior.

D1: explicit app/window allowlist + selected-text reading assistant via accessibility APIs, local NLLanguageRecognizer and shared per-language profile. Never call replace/paste from reading mode. Fixture + macOS real app tests.

D2: accessible document/visible text observation, word/phrase ranges, lightweight NSPanel overlay anchored near content; avoid editing third-party views. Cancel on window change, scroll, page turn, app switch or stale geometry. Explicitly exclude secure fields and unrelated apps. For screen-only content, offer a separate user-triggered capture mode.

D3: ScreenCaptureKit with explicit system screen recording consent and scoped window/region capture; Vision OCR + confidence/geometry. No continuous whole-desktop capture by default, no saving captures or original text, no defeating protected content or restrictions. If capture is denied, blank, unreliable, or protected, return a clear unavailable state. No clipboard manipulation without an explicit action.

D4: test macOS Kindle, Apple Books, WeRead, PDF and other reading apps independently. The acceptance matrix records AX selection, range geometry, OCR availability, language routing, actual translation, scroll/page-turn stability, performance, system permissions, title privacy and resource license. Cannot guarantee inline insertion or OCR access across all third-party applications or protected documents.

D5: maintain shared lexical/grade policy schema across Browser, Reader and Desktop, with versioned local resource adapters; no automatic cloud sync of reading content. Use only user-approved language preferences, and an export/import or explicit account sync design.

Apple references: https://developer.apple.com/documentation/naturallanguage/identifying-the-language-in-text ; https://developer.apple.com/documentation/vision/vnrecognizetextrequest ; https://developer.apple.com/documentation/screencapturekit

Chrome references: https://developer.chrome.com/docs/extensions/reference/api/i18n ; https://developer.chrome.com/docs/ai/translator-api ; https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts

## Acceptance gates still open

- Native detector evaluation on independent real articles, mixed-language paragraphs, script ambiguity, language metadata conflicts, short texts and supported pairs.
- Real local-model download and actual translation quality on supported Chrome installations; mocks only test adapter logic.
- License-audited per-language resources and morphology, grading validation, long-article progressive annotation.
- Mac test environment and per-app compatibility evidence, including all permission-denial and privacy paths.
- No merged main, release or store publication from this candidate.
