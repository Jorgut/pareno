# Product definition and information architecture
## Jobs to be done
1. Read a professional article or book in English without leaving the page for repeated searches.
2. Import a legally obtained file and resume where I stopped on the same device.
3. Understand a word in its context, listen to it, and mark the specific sense known or unfamiliar.
4. Adjust assistance without replacing the original or silently changing my language level.

Primary user: non-native English reader in knowledge work (design, engineering, research, product, students); first test cohort English with Simplified Chinese support. Secondary: general fiction readers. Other languages follow lexical data and renderer QA, not automatic CEFR equivalence.

## Navigation / IA
Library: All, In progress, Finished, search, import, sort, item details, remove. Reader: TOC, last position, original content, appearance, hints Off/Light/Adaptive/Intensive, manual level, bookmark, selection. Dictionary: lemma, POS, sense and source, alternate senses, word/definition/example audio when available, known/unfamiliar. Vocabulary: search, sense status, source locator, export. Profile: manual reading support, distinct modality estimates with evidence and consent, domain feedback, reset/export/delete. Settings: privacy, dictionary packs, local voices, storage and license. Empty, importing, unsupported, DRM, no text layer, no voice, no dictionary, storage full, ambiguous and failure states explicit.

## Device design
macOS: left library/TOC (240–280 px), central reading column (approx 65–80 characters), right inspector (300–340 px); collapsible panels, keyboard navigation. iPad: sidebar and reading pane, contextual inspector; portrait collapses inspector. iPhone: Library/Reader/Vocabulary/Profile navigation, full-width body, bottom dictionary sheet, accessible targets >=44 CSS px. Preserve native text selection, focus return, natural wrap, Dynamic Type/native accessibility acceptance separately. Theme: original flat SVG, #12100D, #1A1814, #F4EFE4, #D8BC78; no new logo.

## Interaction contract
A: tap English annotated word requests system local TTS immediately from user gesture; if no local voice show explicit state. C: tap gloss opens contextual definition; independent word/definition/example audio. Known sense hides hint, never deletes original characters. Density and level independent; known/unfamiliar overrides lexical defaults with protected content and budgets. Existing-source reading never rewrites. Optional translation distinct from original, P1. No automatic proficiency from clicks. On first launch choose reading setting (default B1, not measured); no required registration or cloud. Audio silent on unsupported hosts, never fake playback.

## Prototype
Single responsive HTML with selectable macOS/iPad/iPhone/iPhone Duo layouts. Includes sample library and chapters, local TXT import (2 MB limit), search, reading assistance controls, Ruby, sample dictionary, sense feedback and manual profile setting, session position, type controls and export. Uses original illustrative prose and small original definitions; not linked to PR #12 engine, not a production parser, not physical-device test. Local voices vary; no recorded sound. No durable persistence in prototype; production P0 includes explicit local storage and consent for profile.

## iPhone Duo (fourth device family)
Apple HIG: https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo ; preparation: https://developer.apple.com/iphone-duo/prepare/ ; specs: https://support.apple.com/en-us/148588 . Outer 5.4-inch and inner 7.6-inch displays. Use compact/regular width, safe areas, native reserved regions and vertical controls, not a device-specific fixed pixel layout. Closed: single reading pane with side navigation, contextual dictionary sheet. Open: reading plus dictionary, optional full-width reading in production. Partially folded: balanced panes clear of fold region, no control crossing hinge. Use a stable source locator, book/chapter, active sense, selection, audio and assistance settings across changes; native exact position/scene continuity remains a gate. Future translation/notes split panes P1. Browser prototype simulates three poses using illustrative CSS widths (440/760), not measured hardware points, tests chapter/source/settings continuity, not physical hinge detection. Native validation with Xcode 27.1 Device Hub and actual hardware before release. Maintain access to all core controls, VoiceOver and Dynamic Type.
