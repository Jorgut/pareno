# PARENO visual identity · V0.10 documentation

## Existing identity
Use the original mark from [website/public/pareno-mark.svg](../../website/public/pareno-mark.svg). No logo redesign. The palette is from [global.css](../../website/src/styles/global.css), warm theme: background #0f0e0c, surface #1a1814, line #3c352c, text #f6efe1, muted #a1988a, gold #d8bc78. Serif headings, quiet sans-serif UI, gold used sparingly for active states and labels.

## Visual inventory and provenance

| Asset | Type | Provenance / limits |
|---|---|---|
| [Desktop](../../assets/pareno-desktop-0.9.23.webp) | Existing published UI preview | Repository and official website; version 0.9.23; not a newly captured running session |
| [Obsidian](../../assets/pareno-obsidian-panel.webp) | Existing published UI preview | Repository and official website; not a newly captured running session |
| [Translate](../../website/public/desktop-translate.webp) | Existing published UI preview | Official website Desktop page |
| [Explain](../../website/public/desktop-explain.webp) | Existing published UI preview | Official website Desktop page |
| [Hero](../../assets/v0.10/hero.svg) | Brand artwork | Original vector artwork using established mark and tokens; not a screenshot |
| [Reading](../../assets/v0.10/reading-concept.svg) | Interaction concept | Continuous ruby text and separate word/gloss actions; browser prototype exists, native client work pending |
| [Conversation](../../assets/v0.10/conversation-concept.svg) | Interaction concept | Plain-prose host fallback; not ChatGPT UI |
| [Dictionary](../../assets/v0.10/dictionary-concept.svg) | Interaction concept | Illustrative definition and computed example scores; not an actual lookup capture |
| [Architecture](../../assets/v0.10/architecture.svg) | Logical diagram | Shared engines and intended host adapters; not a claim of completed integration |
| [Data flow](../../assets/v0.10/data-flow.svg) | Logical diagram | Consent and local-first boundaries; session-scoped profile |

Existing preview images were inspected in the repository and retained unchanged. Their original live capture provenance could not be independently verified; do not describe them as fresh runtime screenshots. Capture native Obsidian/desktop screenshots on an installed test instance before release, using synthetic text only. Do not upload private learner records, notes, credentials or private conversations. SVG assets are self-contained, editable vectors with accessible titles and descriptions. No external fonts or images required.

## Reproducible browser capture

The [documentation visuals workflow](https://github.com/Jorgut/pareno/blob/d31c154047f72119fd2a3546107ca4588f2108e9/.github/workflows/documentation-visuals.yml) builds the exact branch with licensed OEWN data and bundled CMUdict, renders the six SVGs using headless Chrome and collects the actual standalone reading prototype, dictionary results and readability output. The workflow uses synthetic example prose, not private documents. PNG outputs, SHA commit metadata and layout findings are uploaded to a GitHub Actions artifact (14-day retention). These are browser runtime captures, not native Obsidian/macOS/ChatGPT screenshots; no audible speech is verified. The versioned SVG concepts and existing product previews remain permanent repository files. 
