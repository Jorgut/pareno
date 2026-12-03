# Technical feasibility and architecture
## Engine selection
| Candidate | Scope | License at reviewed source | Decision |
|---|---|---|---|
| [Foliate-js](https://github.com/johnfactotum/foliate-js) | EPUB, MOBI, KF8/AZW3, FB2, CBZ; experimental PDF | MIT; zip.js BSD-3-Clause, fflate MIT; PDF.js Apache-2.0 | first browser spike, pin exact revision after tests |
| [EPUB.js](https://github.com/futurepress/epub.js) | EPUB browser rendering | BSD-2-Clause | fallback if Foliate annotation hooks fail |
| [PDF.js](https://github.com/mozilla/pdf.js) | PDF canvas + selectable text layer | Apache-2.0 | dedicated P1 fixed-layout spike; reading order not guaranteed |
| [Readium Swift Toolkit](https://github.com/readium/swift-toolkit) | iOS/iPadOS EPUB, PDF, audiobooks, comics | BSD-3-Clause | P2 native feasibility; not assumed macOS support |

Sources: https://github.com/johnfactotum/foliate-js/blob/main/README.md ; https://github.com/johnfactotum/foliate-js/blob/main/package.json ; https://github.com/futurepress/epub.js/blob/master/package.json ; https://github.com/mozilla/pdf.js/blob/master/LICENSE ; https://github.com/readium/swift-toolkit/blob/develop/LICENSE ; https://github.com/readium/swift-toolkit/blob/develop/README.md . License review preliminary at upstream docs; before dependency integration pin commit, audit dependency tree, notices, fonts, data and redistribution rights. No dependency added now. Do not embed Calibre GPL code without separate compatibility decision. No DRM bypass.

## Format policy
P0 guaranteed only after fixtures: DRM-free EPUB2/3 reflowable, UTF-8 TXT, Markdown (safe renderer), local HTML (sanitized). EPUB fixed-layout explicitly unsupported or read-only until renderer verified. P0 optional stretch, individually gated: MOBI, AZW3/KF8, FB2 via Foliate adapter; CBZ image-only. No blanket Kindle support. P1 PDF with selectable text, DOCX import via sanitized conversion, RTF; PDF original layout plus popup, separate extracted reflow view only when reading order reliable; do not overlay Ruby on fixed page. P2 OCR, DJVU, CBR, other formats, OPDS and RSS. KFX and encrypted/DRM files rejected with clear message. Web URL import separate from local HTML; consent, sanitization, network/copyright policy needed. Preserve original bytes, metadata, cover, TOC, images, links, chapter order, stable locator; not everything converted to plain text. Untrusted archives have max expanded size, entry count, path traversal protection and MIME sniffing. Disable publication scripts, remote resources and unsafe HTML/URLs; isolate frames and use strict postMessage schema/origin checks.

## Reuse audit (PR #12 pinned d31c154047f72119fd2a3546107ca4588f2108e9)
| Source | Actual API observed | Decision |
|---|---|---|
| src/language-profile.ts | newLanguageProfile, readingSupport, setManualReading, recordWordFeedback, recordDomainFeedback, profileForPersistence | reuse core; host implements storage, consent and migration |
| src/lexical-levels.ts | buildLexicalIndex, lookupLexicalLevel, selectAnnotations with UTF-16 start/end and lemma/sense | reuse; add per-block DOM mapping, protected spans, candidate generation and morphology |
| src/dictionary.ts | OfflineDictionary, parseWNDB/CSV/JSON, suggestLocalSense, resolveSense, dictionarySenseId, createModelSenseMatcher | reuse; optional AI, index worker, source version and gloss license audit |
| src/readability.ts | parseCMUdict, analyzeReadability, readabilityFromCounts, requestLicensedRating | reuse; chunk long prose; report coverage; no Lexile/ATOS provider |
| src/learning-log.ts | appendLearningEntry, makeDictionaryLearningMarkdown, LearningLogStore | reuse format/store boundary; implement browser adapter, export to Obsidian, no auto write |
| src/dictionary-session.ts | not found at reviewed revision | do not plan dependency on nonexistent file |
Existing Obsidian UI, native HUD, host file APIs and provider credentials not copied into Reader. No runtime package in main yet. Extract after PR #12 acceptance into a platform-neutral TS module or workspace; no duplicate algorithm fork. Build adapter spike against pinned commit in separate future feature branch. Verify tests and dependency graph before extraction.

## Proposed architecture
File picker -> format sniff -> import adapter -> original blob + manifest + content blocks/locators -> sandboxed renderer -> text node span map -> annotation candidate generator -> shared engine -> Ruby / popup renderer.
Local data worker: licensed dictionary packs + CEFR-J import + CMUdict -> lookup -> candidate sense IDs. Known state and preference in local store. Optional AI provider (explicit consent/context scope only) -> candidate choice, not fabricated dictionary entries. Host speech adapter uses available local voice; no cloud fallback unless separately configured. No backend in MVP; IndexedDB for documents, progress, notes, pack metadata; worker for indexing; avoid loading all dictionaries at launch. Use Web app first; responsive design, then native host after benchmark. Local file access via browser file picker; secure contexts and storage quotas handled; export/import portable backup.

## Data model v1 (proposed)
Publication {id,sha256,format,layout,metadata,originalBlobRef,sourceRights,addedAt,adapterVersion}
Section {publicationId,id,href,order,title,contentHash}
Locator {publicationId,revision,sectionId,cfiOrPage?,blockId?,startUTF16?,endUTF16?,exact,prefix,suffix}
ReadingState {publicationId,lastLocator,furthestLocator,updatedAt,appearance}
Annotation {id,locator,kind,body,createdAt,updatedAt}
SenseFeedback {id,lemma,senseId,sourceId,sourceVersion,state,domain?,at,locator?}
Profile {schemaVersion, shared LanguageProfile, consent, revision}
DictionaryPack {id,version,sha256,license,attribution,localRef}
LearningEvent {id,kind,at,feedbackRef?,publicationId?}
Store source separately; re-anchor on revision using locator quote/context; ambiguous anchor never silently moved. Atomic transactions for import/remove; dedup hash; preserve different editions. Deletion and export by user action; no raw reading telemetry by default. Profile schema migration transactional; no learning from click alone. Flesch text metrics not CEFR; wordlists no official proficiency. Third-party license gates from PR #12 remain.

## Annotation renderer contract
Keep original UTF-16 spans and stable sense IDs separate from rendering settings: position, glossLanguage, density, visualMark, showPOS, theme and preset. Use CSS ruby-position over/under where supported; test actual multiline/dual ruby and native selection. Compact hints are editorial or source-attributed, not clipped dictionary sentences. Contextual phrase detection and ambiguity-aware candidate ranking are separate engine tasks; no first-sense assumption. Any unsupported Ruby layout falls back to single short hint plus dictionary popup. Prototype is sample-only and does not implement those engine tasks.
