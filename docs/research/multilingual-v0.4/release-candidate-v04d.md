# PARENO V0.4d engineering acceptance and human handoff
Status: research candidate, draft PR #23. Not release approved. Main and production unchanged.

## Verified evidence (observed completed CI)
| Area | Evidence | Result |
| --- | --- | --- |
| General dictionary integration | 47751042549, 47751076104 | 11 locale variants, 33 web page smoke checks, 11 unknown queries passed |
| Supplements | 47752340746, 47754997844 | Korean exact-form union 79224 (+27508); Arabic 75797 (+48877); six supplemental browser checks passed |
| Browser engines | 47756949363, 47769141103 | Chromium, WebKit, Firefox regression passed on tested web prototypes |
| Arabic / Korean provider | 47768813852 | Kiwi and CAMeL real analyzer smoke passed. CAMeL archive observed 40488532 bytes, SHA256 fe6531250c5529307627cc63ed56447cbb9968020d6ea3ab867e6ad9af94c738; both inner members match catalogue pins. Both archive identities now pinned. |
| Model to dictionary to three web products | 47769464520 | Korean 먹었습니다 -> 먹다: 0 exact, 27 expanded records; Arabic الكتاب -> كتاب: 1 exact, 3 expanded total records. Six product-page checks passed. |
| Offline multilingual semantic model | 47769229982, 47770252038 | E5 pinned safetensors verified; four authored development probes matched expected ordering, three web model/dictionary integration and explicit context consent tests passed. Not independent WSD accuracy. |
| Independent evaluator contracts | 47770252038 | Four synthetic contract tests passed; no independent gold accuracy measured. |
| Native product builds | 47769948766, 47770499313 | Obsidian plugin typecheck/test/build, macOS Swift build/selftest and website build passed. |
| Native real loopback | 47770493676 | Passed. macOS Swift native loopback selftest: 18 WordNet candidates, unknown query empty; Obsidian TypeScript client: 18 WordNet candidates; request minimization and redirect refusal passed. Native UI on physical device not observed. |

## Decisions
- Advanced models only when installed and enabled, user opts into morphology and/or semantic ranking separately. Exact queries remain default. Never silently replace text, assign learner level or confirm a lemma/root. No full document sent. Browser lexical overlap stays local in page; optional semantic context explicitly goes to loopback only, never to a third-party inference provider. Native clients send term and query options only.
- E5-small (MIT) pinned revision fd1525a9fd15316a2d503bf26ab031a61d056e98; safetensors SHA256 pinned; tokenizer/config acquired from fixed revision, not individually pinned at runtime. Research CPU prototype, ~471 MB weight file, not an iOS deployment architecture. Similarity is not probability. No distribution of GPL/CC BY-SA research packs, no approval implied.
- Native desktop and Obsidian desktop now offer explicit local dictionary controls. Their native UI interaction and actual accessibility still require physical-host validation. Reader/Conversation browser prototypes are not a shipped iOS reader or verified third-party host integration.
- All evaluation gates remain fail-closed. Proposed thresholds are engineering criteria, not achieved accuracy: per locale >=30 positive and >=10 abstain cases, >=20 accepted, selective precision >=95%, false acceptance on abstain <=5%. Independent human reviewers must supply source/version/digest/id gold keys. Calibrate margins on development only. Freeze exact Git commit and manifests; verify source SHA256 and no group or normalized query/context leakage; recompute calibration before holdout. Never tune on the held-out labels. Public Raganato WSD benchmark uses WordNet 3.0 and requires validated mapping to OEWN 2025 or separate inventory reporting; no mapping is assumed.

## Independent assessment setup (private)
1. Build pinned research dictionaries locally and acquire the pinned E5 model separately. Use the earlier local bridge setup docs. No test texts or dictionary payloads committed.
2. Recruit independent bilingual subject reviewers. Author new natural contexts across all 11 locale variants, including ambiguous cases, negative cases, different POS and professional usage. Group related contexts by originating text/author. Separate development from held-out contexts before looking at model output.
3. Use `python3 scripts/lexical-v04d-review-packet.py --cases /private/cases.json --out /private/review.json` to prepare blinded candidate ordering. Cases fields: id, group, locale, term, context. Review packet is local only; contains third-party definitions, do not publish.
4. Reviewer marks target=sense with exact accepted source/version/digest/id keys, or target=abstain with empty expected. Resolve disagreement separately. Convert approved records to arrays with id/group/locale/term/context/target/expected. Manifest fields: split, frozenCommit, reviewStatus=independently-reviewed, reviewerRef, reviewDate, origin, license, data={path,sha256}. No gold labels invented or claimed reviewed by software.
5. `PARENO_E5_DIR=/local/pinned/model python3 scripts/lexical-v04d-semantic-evaluate.py --development /private/dev-manifest.json --calibration /private/calibration.json --out /private/dev-report.json`
6. After freezing, add `--validation /private/validation-manifest.json` and set out to validation-report.json. Aggregate results only. Failed or missing locale threshold stays abstain; no publication of confidence probabilities.

## Human-only release gates
- Independent bilingual morphology and sense gold review (all supported locales and professional domains); do not treat authored smoke cases as gold.
- Actual macOS and Obsidian installed client UI, iPhone/iPad Safari, Windows Chrome, Android Chrome; verify layout, source preservation, feedback persistence and accessibility. For audio, hear actual word, definition, example and cancellation; no fabricated sound or callback-only acceptance.
- Real authenticated third-party AI host tests with explicit consent and no unsupported control claims.
- Rights review for redistribution and actual packaging, security/privacy and performance review. Native offline mobile resource strategy remains open.
- Owner approval before merge, deployment, data redistribution or app release. Until these conditions are met the research candidate remains draft; no automatic release.
