# V0.11 backlog and acceptance gates
All metrics below are proposed release targets, not measurements. Baseline dependency: PR #12 accepted independently, not merged by this research task. PR #16 independent.

| ID | Priority | Work | Acceptance |
|---|---|---|---|
| RD-001 | P0 | Foliate vs EPUB.js spike | pinned revision, license register, 10 lawful EPUB fixtures incl TOC/images/footnotes, inspect DOM injection and locators; choose only if no script execution |
| RD-002 | P0 | format adapter & import | 20 fixtures across EPUB2/3/TXT/MD/HTML, 100% supported fixture import; invalid/DRM/archive traversal/oversize fail safely; original hash unchanged |
| RD-003 | P0 | library + storage | import/search/remove/resume, duplicate detection, restart persistence, quota failure no partial record, explicit deletion |
| RD-004 | P0 | reading canvas | continuous text, font/theme/spacing/TOC/scroll; 390/768/1280 widths plus Duo compact/regular and partial-fold simulation no unintended horizontal overflow; keyboard and selection work |
| RD-005 | P0 | shared annotation | reuse tested core, 50 spans including Unicode/punctuation/citations; 100% source reconstruction; no overlapping or blank-line split; Off no glosses |
| RD-006 | P0 | offline dictionary | exact IDs, ambiguous/unknown, source attribution, known/unfamiliar per sense; 100 independently labeled cases, target >=90% precision on accepted glosses; report recall/abstention separately |
| RD-007 | P0 | audio | tap word dispatches once; independent definition/example; real macOS/iPad/iPhone/iPhone Duo audio checks with/without voice, stop on navigation; no claim from mocked events |
| RD-008 | P0 | profile & learning | manual reading override, explicit persistence consent, export/reset, no rating from clicks, no silent cross-client sync; learning log round trip |
| RD-009 | P0 | security/accessibility | malicious EPUB fixtures, no remote asset fetch or script execution; VoiceOver on Apple devices, 44px touch targets, focus return, reduced motion |
| RD-010 | P0 | performance/QA | measure on declared device/browser: 5MB EPUB first readable page p95 <=2s after local selection, indexed lookup p95 <=100ms UI excluding AI/TTS, memory delta <=200MB for standard pack; revise targets based on baseline, not fake results |
| RD-011 | P0 | user discovery | 8–12 readers, matched passages, task completion target >=80%, comprehension not lower with assistance, lookup interruptions decrease; report actual evidence and uncertainty |
| RD-012 | P1 | legacy formats | MOBI/AZW3/FB2 each own 5 DRM-free fixtures with metadata, TOC, images and span mapping; CBZ image-only |
| RD-013 | P1 | PDF/DOCX | selectable PDF fixed page popup, two-column/ligatures/math fixtures, no-text state; DOCX sanitized; original PDF retained |
| RD-014 | P1 | professional reading | note anchors, export Markdown with provenance, optional scoped AI and translation; no automatic whole-document upload |
| RD-015 | P2 | native + sync | iOS/iPadOS/macOS feasibility including Duo, storage portability, licensed optional sync only after opt-in; Android later |

| RD-016 | P0 web design / P2 native release | iPhone Duo continuity | closed/open/book simulated layout, source/chapter/settings/sense preserved, no horizontal overflow; native Xcode 27.1 Device Hub + physical fold/unfold/rotate tests for exact locator, focus, reserved regions, audio continuity and all navigation. No native compatibility claim before verification. |

| RD-017 | P0 | configurable annotation placement, language, POS | Above/Below/Hybrid, Chinese/English/Bilingual, density independent, Off removes all marks; exact source reconstruction across all states and devices |
| RD-018 | P0 | contextual phrases and sense accuracy | original licensed test fixtures for matching outfits, weed smoke, unused storage, retracting, full blast, Alpine; contrast other senses, preserve capitalization/phrase spans; unknown/ambiguous abstain, explicit correction keyed by sense; report precision and recall independently |
| RD-019 | P0 | annotation layout safety | compact editorial gloss or dictionary fallback; no collisions, clipping, or horizontal overflow in dense text, narrow screens, mixed CJK, punctuation and enlarged type; real Safari/Chromium and VoiceOver checks |
| RD-020 | P1 | reading presets and marking | Immersive/Learning/Professional plus Custom; light/dark, underline/color/highlight; preserve independent controls, contrast and non-color signal, persist only with consent; comparative user test against EarEye |

Milestones: M0 evidence & design (this PR); M1 engine spike + secure import; M2 library/canvas; M3 shared lexical/audio/profile; M4 accessibility/security/real-device/user validation. Go/no-go at each. No release until P0 acceptance with actual corpus and device evidence. Dependency risk: PR #12 must resolve conflicts and pass its outstanding gates; no premature feature merge. No pricing decision until repeat reading behavior validated.
