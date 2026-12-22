<p align="center">
  <img src="brand/pareno-app-icon.svg" alt="PARENO official app icon" width="112" height="112">
</p>

# PARENO · 并言

<p align="center"><sub>PARENO brand identity and app icon © 2026 ArchIntera</sub></p>

English | [简体中文](README.zh-CN.md)

![PARENO product identity: writing, reading and conversation](website/public/lab/assets/hero.svg)

![PARENO V0.10 product identity: writing, reading and conversation](assets/v0.10/hero.svg)

**Adaptive language interaction system**

Write better. Read naturally. Learn through interaction.

[Website](https://pareno.altn.vision) · [Desktop](https://pareno.altn.vision/desktop/) · [Obsidian installation](https://pareno.altn.vision/install/) · [Releases](https://github.com/Jorgut/pareno/releases) · [Issues](https://github.com/Jorgut/pareno/issues)

PARENO is a language interaction product by ArchIntera. Its released macOS writing assistant and Obsidian plugin bring review, translation and explanation into the applications you already use. The V0.10 development direction extends this experience to adaptive reading, AI conversation, offline dictionaries and a language profile, without interrupting professional work with a separate language course.

**Adapt the language, not the knowledge.** Preserve reading flow, technical depth and evidence. You decide whether to apply a revision and whether to save learning feedback.

> Release status: This repository homepage includes the V0.10 language layer and a clearly marked V0.11 showcase. The released Obsidian plugin remains 0.9.0 and Desktop remains 0.9.23. Reading, Conversation and Dictionary development features are in this repository and are not yet part of those stable releases. See [PR #12](https://github.com/Jorgut/pareno/pull/12).

## See PARENO in action

These are actual browser captures of the standalone V0.10 design prototype, not released native-client recordings. Correction and proficiency examples are illustrative, with no live model or certified assessment. The GIFs are silent. [Interactive HTML source (download and open locally)](examples/interactive-showcase/index.html) · [Interaction notes and reproduction](docs/design/interaction-demos.md).

### 01 · Intelligent correction

![Intelligent correction](assets/demos/intelligent-correction.gif)

### 02 · Adaptive vocabulary

![Adaptive vocabulary](assets/demos/adaptive-vocabulary.gif)

### 03 · CEFR adaptive answers

![CEFR adaptive answers](assets/demos/cefr-reading.gif)

### 04 · Word Wise & dictionary

![Word Wise & dictionary](assets/demos/word-wise-dictionary.gif)

### 05 · Assistance density

![Assistance density](assets/demos/assistance-density.gif)

### 06 · Personal language profile

![Personal language profile](assets/demos/language-profile.gif)

## Product interfaces

<p align="center">
  <a href="https://pareno.altn.vision/desktop/"><img src="assets/pareno-desktop-0.9.23.webp" width="58%" alt="Pareno Desktop 0.9.23 review HUD"></a>
  <a href="https://pareno.altn.vision/install/"><img src="assets/pareno-obsidian-panel.webp" width="31%" alt="PARENO Obsidian writing review sidebar"></a>
</p>

*Existing product UI previews from the repository and official website: Desktop 0.9.23 and the Obsidian writing sidebar. Not newly captured runtime screenshots.*

| Platform | Entry point and purpose | Release status |
| --- | --- | --- |
| Pareno Desktop | Cursor-adjacent HUD, menu bar, Option-Command-G; email, web inputs, documents and chat | [macOS 13+ · 0.9.23 DMG](https://github.com/Jorgut/pareno/releases/download/desktop-0.9.23/ParenoDesktop-0.9.23.dmg) |
| PARENO for Obsidian | Inline review marks, sidebar, command palette; notes, articles and bilingual writing | [0.9.0 installation](https://pareno.altn.vision/install/), Obsidian 1.5.0+ including mobile |
| Agent Skills | Task-specific writing, reading and conversation guidance | Existing Writing; Reading / Conversation in V0.10 development |
| Standalone Reading Demo | Local browser-based reading, dictionary and assessment experiment | Development prototype, not a released application |

### Writing

Review source text, explanations and editable revisions together. Tasks include grammar and style review, faithful and natural translation, explanation, author voice and bilingual comparison (availability varies by client). Keep author intent and manual approval; never silently overwrite the original.

<p align="center">
  <img src="website/public/desktop-translate.webp" width="48%" alt="Desktop translation result">
  <img src="website/public/desktop-explain.webp" width="48%" alt="Desktop explanation result">
</p>

*Existing Desktop translation and explanation UI previews from the official website.*

### Reading (in development)

![Reading interaction concept](assets/v0.10/reading-concept.svg)

*Interaction concept, not a native Obsidian screenshot. The standalone browser prototype includes above-word annotation, natural wrapping and local speech controls.*

- A: short glosses above selected words in continuous text. The target interaction is one click on the English word for pronunciation.
- C: click the gloss for contextual definitions and examples.
- Audio: independent word, definition and example playback if a supported local system voice is available. CMUdict is pronunciation data, not audio recordings.
- Select hints using the reading assistance setting, domain familiarity and explicit word-sense feedback without changing the source.
- Real-device speech, touch, accessibility and native Obsidian reading integration remain acceptance gates.

### Conversation (0.5.0-alpha.6 · protocol v0.2)

**Universal Adaptive Language Layer for AI Assistants.** Not ChatGPT-specific. [13 host guides, compatibility matrix, protocol and evaluation](docs/research/conversation-v0.2/README.md). Basic continuous prose is the default; Enhanced and Native depend on actual host verification. Documentation evidence and local contract tests do not certify live models. Browser extension and portable profile are research-stage.

![Conversation interaction concept](assets/v0.10/conversation-concept.svg)

*Interaction concept, not a native ChatGPT screenshot.*

Correct genuine grammar, spelling and word-order errors in everyday and professional AI conversations. Explain selected vocabulary while preserving citations, figures and technical depth. Host adapters for ChatGPT, Work, Codex and other assistants fall back to continuous prose and short inline glosses unless richer capabilities are verified. PARENO does not claim to change the native chat UI, provide unsupported word playback or synchronize user profiles across hosts. The user's primary task and explicit language instructions take priority.

### PARENO Reader · V0.11 (development)

<p align="center">
  <img src="brand/pareno-reader-icon.svg" width="160" height="160" alt="PARENO Reader V1.0 approved P. monogram">
</p>

*Reader series icon V1.0, approved visual identity. [Vector master and geometry](docs/design/reader-icon-v1.0.md). The Reader application remains in development.*

![Reader layout concept, four device families](website/public/lab/assets/reader-devices.svg)

Earlier PR #18 passed eight format fixtures (EPUB 2/3, MOBI, AZW3, FB2, TXT, Markdown, HTML), local library, chapter restore and full OEWN English dictionary checks. The later published Moby-Dick EPUB test passed; the latest persistence regression was cancelled. Exact anchors, rich layout, bilingual dictionary, PDF, native devices and audible speech remain release gates.

- [Import engine PR #18](https://github.com/Jorgut/pareno/pull/18) · [Reader prototype source](website/public/lab/reader/index.html)
- The Reader Annotation Lab linked here supports actual TXT import, sample dictionary, session state and six browser layouts across four device families; it is not the full import engine.
- Configurable position, gloss language, density, marks, themes and presets.

### PARENO Conversation · 0.5.0-alpha.6

[Skill source](skills/pareno-conversation/SKILL.md) · [Website guide](https://pareno.altn.vision/conversation/) · [Interactive template](skills/pareno-conversation/references/interactive.html)

1. **Use without installing.** Copy the [repository activation prompt](https://pareno.altn.vision/conversation/#setup) into a chat. For future chats, save the standalone preference from the same page in Settings → Personalization → Custom Instructions or the equivalent in your assistant. Refresh saved instructions manually.
2. **Install in ChatGPT.** Open Plugins → Add ZIP file on supported web accounts, import the original archive, select PARENO → Try in chat and send “Activate PARENO Conversation.” Download the self-installable [pilot ZIP](https://pareno.altn.vision/conversation/PARENO-Conversation-0.5.0-alpha.6.zip) from the project website. No public directory listing. Imported copies need manual updates. Reading the public instructions does not install the plugin. Client-specific audio and automatic activation require separate verification.

Both routes target L3 on ChatGPT for the entire reply and follow-ups. Tap a Chinese gloss for a definition and an English term for local pronunciation. Only verified inline lookup qualifies as L2. Parentheses alone are L1.

![Universal AI adaptation, 13 documented surfaces](website/public/lab/assets/universal-ai.svg)

Universal adaptive language layer for AI assistants, not ChatGPT-specific. UALP 0.2 defines correction, contextual hints, protected content and host negotiation. Thirteen documented platform routes and 105 passing project tests are not live model evaluations.

[Host guides](https://github.com/Jorgut/pareno/tree/073aaca2bf932ea4353759a6bd19b34f00175417/skills/pareno-conversation/references/adapters) · [Development PR #19](https://github.com/Jorgut/pareno/pull/19) · [Conversation Lab source](website/public/lab/conversation/index.html)

![Basic / Enhanced / Native interaction levels](website/public/lab/assets/interaction-tiers.svg)

Basic is the default for unverified hosts; Enhanced and Native are gated targets. No claim of native third-party UI or audible device validation.

#### Full AI conversation comparison

Same user prompt, correction and core answer in three rendering forms. Text assistance remains useful when custom UI is unavailable. The following high-fidelity illustrations are not vendor screenshots.

| Level 1 · Basic (text only) | Level 2 · Enhanced (conditional UI) | Level 3 · Native (controlled UI target) |
| --- | --- | --- |
| [![Basic full chat](website/public/lab/assets/chat-basic.svg)](website/public/lab/assets/chat-basic.svg) | [![Enhanced full chat](website/public/lab/assets/chat-enhanced.svg)](website/public/lab/assets/chat-enhanced.svg) | [![Native full chat](website/public/lab/assets/chat-native.svg)](website/public/lab/assets/chat-native.svg) |

| Capability (design contract) | Basic | Enhanced | Native |
| --- | --- | --- | --- |
| Correction / adaptive language assistance | Text | Text | Text |
| Contextual gloss | Inline parentheses | Inline or contextual control | Inline Ruby or equivalent |
| Definition interaction | Text on request | Verified control | Verified control |
| Word / definition / example audio | Not promised | Independently verified only | Independently verified only |
| Sense feedback | Explicit text | Conditional control | Controlled UI target |
| Renderer ownership | Host | Host-specific verified extension | Controlled or explicitly permitted |

[Full chat comparison](website/public/lab/conversation/compare.html) · [V0.3 evidence audit](docs/research/conversation-v0.3/README.md) · [No-install Quick Start](website/public/lab/conversation/quick-start.en.md) · [V0.3 local interactive lab](website/public/lab/conversation/v03.html)

**V0.4b engine validation:** [Engine and licensing audit](docs/research/multilingual-v0.4/engine-v04b.md) · [Device/host acceptance](docs/research/multilingual-v0.4/device-host-validation.md). Experimental franc bundle, FLORES benchmark and local dictionary adapters; external resource tests and live integration tracked separately.

**V0.4 Multilingual Intelligence (development):** [Local multilingual lab](website/public/lab/multilingual/index.html) · [Quick Start](website/public/lab/multilingual/quick-start.en.md) · [Global template](website/public/lab/multilingual/global.en.txt) · [Architecture and limits](docs/research/multilingual-v0.4/README.md). Conservative local detection, explicit language confirmation, per-target profiles, curated multilingual dictionary and bidi/ruby reference renderer. No external host or production integration certification.

**V0.3c evidence review:** [Matched experiment reviewer](website/public/lab/conversation/review.html) · [Evidence checkpoint](docs/research/conversation-v0.3/evidence-review-v03c.md). Synthetic validation is not a live Prompt/Skill experiment.

**V0.3c Global Adaptation:** [Local instruction composer](website/public/lab/conversation/global.html) · [Global template](website/public/lab/conversation/global-instructions.en.txt) · [16 acceptance gates](docs/research/conversation-v0.3/global-adaptation-v03c.md). Account configuration and Skill invocation are not verified.

**V0.3b local interaction preview:** [Vocabulary and portable profile](website/public/lab/conversation/interactive.html) · [Host experiment runner](website/public/lab/conversation/experiment.html) · [Acceptance and limitations](docs/research/conversation-v0.3/integration-v03b.md). No installed-host verification or audible device certification.

**10 real Prompt sessions; Basic text assistance observed, not certified.** Grok, Muse, Perplexity, DeepSeek, OpenCode CLI, Doubao, Antigravity, Gemini, WorkBuddy, Claude. Raw screenshots remain private; Skill, Enhanced/Native, independent audio and shared profile unverified. Some correction omissions and evidence gaps; historical scores retired.

V0.3 local prototype offers four style settings, three placements, optional visuals, sense-specific session feedback and manual reading support; fixed samples, no live model.

| Host / 宿主 | Observed style / 显示 | Evidence gaps / 缺证与遗漏 |
|---|---|---|
| Grok | Expanded | bank: missing; dictionary: partial |
| Muse | Compact | bank: missing; dictionary: partial |
| Perplexity | Research | longReading: partial; dictionary: partial |
| DeepSeek | Compact | correction: missing; dictionary: partial |
| OpenCode CLI | Developer candidate | dictionary: partial |
| 豆包 / Doubao | Glossary / Hybrid | correction: fail; longReading: partial; dictionary: partial |
| Antigravity | Compact / Developer candidate | bank: missing; dictionary: partial |
| Gemini | Expanded | longReading: partial; dictionary: partial |
| WorkBuddy | Compact + Visuals | correction: fail; dictionary: missing |
| Claude | Compact | dictionary: partial |

States: partial = quality gap, fail = visible omission, missing = insufficient evidence. No certified enhanced/native interaction or installation.


![Browser extension research concept](website/public/lab/assets/browser-extension.svg)

Selection-first browser extension is research only, not implemented.

![Portable language profile concept](website/public/lab/assets/portable-profile.svg)

The portable profile has a reference validator, not live synchronization. Export requires explicit consent; actual cross-client adapters remain pending.

### Actual browser interaction recordings

GIFs below are recorded Chromium interaction states with fixed samples, not live model output or native screenshots. [Capture provenance](docs/design/product-showcase-v0.11.md).

| Correction example | Adaptive reading example |
| --- | --- |
| ![Correction](website/public/lab/assets/intelligent-correction.gif) | ![CEFR examples](website/public/lab/assets/cefr-reading.gif) |
| ![Vocabulary density](website/public/lab/assets/adaptive-vocabulary.gif) | ![Dictionary](website/public/lab/assets/word-wise-dictionary.gif) |
| ![Assistance density](website/public/lab/assets/assistance-density.gif) | ![Profile](website/public/lab/assets/language-profile.gif) |

| Conversation levels | Consented profile export |
| --- | --- |
| ![Local tier switching](website/public/lab/assets/conversation-tiers.gif) | ![Consented sample JSON export](website/public/lab/assets/profile-consent-export.gif) |
| ![Annotation modes](website/public/lab/assets/reader-annotation-modes.gif) | ![Six simulated browser layouts](website/public/lab/assets/reader-device-layouts.gif) |
| ![Actual TXT import](website/public/lab/assets/reader-txt-import.gif) | ![Actual EPUB3 import and chapter navigation](website/public/lab/assets/reader-epub-import.gif) |

New recordings passed [Chromium interaction assertions and capture](https://github.com/Jorgut/pareno/actions/runs/47435915251). EPUB3 uses an earlier tested pinned PR #18 commit and a generated DRM-free fixture, without the full dictionary pack. Other Reader captures use the TXT-only prototype. Conversation modes are local examples, not third-party native UI. The profile uses a synthetic sample and an actual validated JSON download.

**13 documented V0.2 routes; no certified external UI:** ChatGPT Chat, ChatGPT Work, Codex, Claude, Claude Code, Gemini, Grok, DeepSeek, Qwen, QwenWork, Cursor, OpenCode, WorkBuddy. Basic is the unverified-host fallback; Enhanced / Native require host-specific acceptance.

### HTML previews

[Lab index source](website/public/lab/index.html) · [Showcase](website/public/lab/showcase/index.html) · [Reader](website/public/lab/reader/index.html) · [Conversation](website/public/lab/conversation/index.html). GitHub renders source, not a running app. Clone this repository and run `python3 -m http.server 8000 --directory website/public` from its root; open `http://localhost:8000/lab/`. Website preview routes are not deployed yet.

### Dictionary & Readability (in development)

![Dictionary and US readability interaction concept](assets/v0.10/dictionary-concept.svg)

*Illustrative UI, not a live lookup capture. The sample scores use the displayed counts, not a learner's ability.*

| Capability | Development data and limits |
| --- | --- |
| English dictionary | Open English WordNet 2025: full corpus import verified, 107,519 synsets and 185,081 lemma-sense entries; optional offline build pack |
| Pronunciation and syllables | CMUdict: 126,045 lookup keys; original data and license retained |
| Lexical difficulty | Local CEFR-J CSV import and part-of-speech-aware lookup; A1–B2, original V1.6 archive still requires independent authentication |
| Text difficulty | Flesch-Kincaid US Grade Level and Flesch Reading Ease; short texts, non-prose and estimated syllables affect results |
| Context matching | Local lookup first; configured model selects an existing candidate only for ambiguous cases after explicit consent |
| User dictionaries | Authorized local CSV / JSON / WNDB / CMUdict imports; native binary MDict and StarDict formats not implemented |

CEFR learner proficiency, text readability, lexical difficulty and personal word knowledge are separate dimensions. No forced conversion. Lexile/ATOS adapters have no authorized provider connected; ACTFL is research-only. ECDICT is not redistributed.

Actual browser prototype captures and visual QA are produced by the [Documentation visuals workflow](.github/workflows/documentation-visuals.yml). Download its `pareno-documentation-visuals` artifact from the corresponding successful Actions run. These runtime captures supplement the concept art; no native Obsidian or ChatGPT UI capture is implied.

## Architecture and privacy

![PARENO logical architecture](assets/v0.10/architecture.svg)

![PARENO data and privacy flow](assets/v0.10/data-flow.svg)

These diagrams describe the shared logic and intended host relationships; not every adapter is integrated. Existing Obsidian learning cards use the vault's `PARENO/Learning Log.md`. The development dictionary supports explicit sense-specific feedback through the same log. The browser prototype keeps its profile in the current session and supports manual Markdown export. Persistent learner profiles, calibrated automatic assessment and cross-client sync are not released.

## Install and use

### Pareno Desktop (released)

1. Download the [0.9.23 DMG](https://github.com/Jorgut/pareno/releases/tag/desktop-0.9.23) and install on macOS 13 or later. The app is distributed directly, not through the Mac App Store.
2. In System Settings → Privacy & Security → Accessibility, add and authorize Pareno Desktop. The HUD needs access to supported input fields.
3. Open the app and configure local Ollama or a supported cloud model. Select text or place the cursor in a readable input field; use the menu bar or Option-Command-G to invoke the HUD.
4. Choose Review, Translate or Explain. Read the original, reason and editable output, then confirm replacement or copy. Accessibility support in the target app affects text capture.

Desktop supports Chinese, English and Russian interfaces and text workflows. The existing release documentation records Developer ID signing and Apple notarization. See the [Desktop website](https://pareno.altn.vision/desktop/) for details.

### PARENO for Obsidian (released)

**BRAT installation:** install BRAT (Obsidian42 - BRAT) from Settings → Community plugins → Browse. Run `BRAT: Add a beta plugin for testing`, enter `Jorgut/pareno`, and enable PARENO. BRAT installs the latest released plugin; it does not install the separate V0.10 development branch. Back up existing plugin files/settings before switching.

**Manual installation:** obtain `main.js`, `manifest.json`, and `styles.css` from the [released plugin](https://github.com/Jorgut/pareno/releases/tag/0.9.0) and copy them into `.obsidian/plugins/pareno/` in the vault. Enable PARENO under Community plugins, open its sidebar and choose a model provider in Settings.

Obsidian 0.9.0 supports desktop and mobile (iOS / Android). Mobile cannot use desktop Agent CLI or local desktop Ollama; choose Ollama cloud or a compatible Chat Completions API. The plugin does not delete or migrate the older Archintera Writing Companion's files or learning records. Verify the new version before disabling the old plugin.

| Writing task | How to use it | Result |
| --- | --- | --- |
| Selection / paragraph review | Select text or place the cursor in a paragraph; choose review | Mark genuine errors separately from optional wording |
| Article review | Choose whole article and start review | Batch prose review, skipping metadata, headings, images and code |
| Translation | Select Translate | Editable faithful and natural variants |
| Bilingual comparison | Select paired Chinese and English passages | Identify omissions, meaning shifts and terminology problems |
| Explain | Select a phrase | Chinese grammar, vocabulary and expression explanations |
| Author voice | Choose author voice review | Preserve the writer's voice while identifying weak wording |
| Writing conversation | Ask in the sidebar | Editable suggestions; conversation records in the vault |

Search PARENO in the command palette. Bind preferred shortcuts in Settings → Hotkeys; Command/Ctrl+Enter sends sidebar messages. Click an inline mark or sidebar result to inspect the reason, edit the suggestion and confirm replacement or preserve the original. Obsidian undo restores replacements; old marks become invalid when the source changes. Long article review is limited to 25 batches; split longer documents. Language assistance does not verify reporting facts, citations or engineering parameters.

The optional Pangram AI-text detector is a separate manual service: it sends the full selected note only when explicitly invoked, requires its own API key and may incur fees. Its classification is not proof of authorship.

### Agent Skills

| Skill | Use |
| --- | --- |
| [pareno-writing](skills/pareno-writing/SKILL.md) | Editing, translation, research writing and author feedback |
| [pareno-reading](skills/pareno-reading/SKILL.md) | Language-assisted reading of an existing source without rewriting it |
| [pareno-conversation](skills/pareno-conversation/SKILL.md) | Language support inside everyday and professional AI dialogue |

Copy the complete selected skill directory, including reference files, to the skills location documented by your supported assistant. Explicitly enable the skill and request the task, for example:

- Writing: “Use pareno-writing to review this article while preserving my voice.”
- Reading: “Use pareno-reading for this paper with B1 assistance. Keep the original text.”
- Conversation: “Enable pareno-conversation. Correct my English and explain selected unfamiliar words without reducing the technical depth.”

ChatGPT Chat and Work require a host environment supporting the corresponding skill installation; otherwise use the [optional global instruction snippet](skills/pareno-conversation/references/AGENTS.snippet.md) manually. Codex and other coding hosts preserve source code, commands, diffs and logs. Host installation, capabilities and stored data are independent.

## Try the V0.10 development preview

### Standalone browser reading demo

Download the [full WordNet offline test artifact](https://github.com/Jorgut/pareno/actions/runs/47138183641/artifacts/15738994691), unzip and open `index.html` with the included license files retained. GitHub access is required and CI artifacts expire. Or build the default demo locally:

```bash
git clone --branch feat/language-layer-v0.1 https://github.com/Jorgut/pareno.git
cd pareno
npm ci
npm run build:reading-demo
```

Open `examples/adaptive-reading/dist/index.html`. Choose an A1–C2 assistance setting. Explicitly load the included CMUdict in the offline dictionary section; the optional full pack also includes WordNet. Alternatively, import a dictionary you have permission to use. Import CEFR-J CSV, try the optional 12-question reading screener, look up terms, calculate readability and export learning feedback. If a local English voice is unavailable, text explanations remain available. The screener is uncalibrated, reading-only and not a CEFR certification.

### Obsidian development dictionary

Use a separate test vault and build the development plugin rather than replacing a daily-use release. Select text, run `Open local dictionary and readability` from the command palette, import licensed data, look up locally or request consented model-based disambiguation. Save explicit known/unfamiliar sense feedback to the existing Learning Log. Native continuous inline reading and full profile persistence are not released.

## Model providers and privacy

- Local Ollama (default): connect to `http://localhost:11434/v1/chat/completions`; default plugin model `qwen2.5:7b`. Model quality varies. Ollama cloud uses its own key from [Ollama settings](https://ollama.com/settings/keys); `ollama signin` also enables the local Ollama client to expose available cloud models. Cloud requests leave the device.
- Local Agent CLI: Codex, Claude Code, Cursor Agent and OpenCode. The plugin detects installed CLI versions and uses existing CLI sign-ins without copying credentials. Configure paths and optional model names in settings. Cloud-backed agent calls send selected text to the respective provider. Codex does not synchronize conversations to ChatGPT Projects.
- Compatible API: supply the Chat Completions endpoint, model and key. API charges are separate from subscriptions; keys remain in plugin settings and should not be committed.
- No silent switch from a local model to cloud. The sidebar shows the provider and text scope. Whole-article review requires explicit selection and initiation. Automatic paragraph review is off by default.
- Local dictionary imports and readability calculations require no model request. Optional model disambiguation sends the supplied context and candidates only after explicit permission.
- Writing chats are stored in `PARENO/Conversations/` and learning cards in `PARENO/Learning Log.md` inside the vault. Your vault sync may synchronize these files. PARENO does not collect analytics telemetry; this is not ChatGPT Project synchronization.

## Release status and roadmap

| Phase | Scope |
| --- | --- |
| Released · 0.9.x | Desktop writing HUD; Obsidian review, translation and learning log |
| V0.10 · development | Two new skills, dictionary, readability, preliminary assessment, standalone demo and dictionary command |
| V0.11 · development | Reader multi-format text edition and local library; native devices and rich layout pending |
| V0.11 · planned | Native Obsidian continuous reading, annotations, TTS, device and accessibility acceptance |
| Conversation 0.5.0-alpha.6 · private pilot | Protocol, 13 host guides; live platform and UI validation pending |
| V0.12 · planned | Consented persistent profiles, assessment calibration and sense-accuracy evaluation |
| V0.13+ · planned | macOS, browser and other host adapters |
| V1.0 · goal | Verified unified Writing / Reading / Conversation experience |

[Regression CI](https://github.com/Jorgut/pareno/actions/runs/47138182710) (84 passing tests at the baseline commit) · [Corpus verification](https://github.com/Jorgut/pareno/actions/runs/47138183641) · [Research and roadmap](docs/research/language-layer/README.md) · [Assessment plan](docs/research/language-layer/assessment-plan.md) · [Dictionary QA](docs/research/language-layer/dictionary-readability.md) · [Data attribution](datasets/ATTRIBUTION.md) · [Dictionary licenses](datasets/dictionary/README.md) · [Visual identity and provenance](docs/design/visual-identity-v0.10.md)

## Repository layout (includes development-only directories)

```text
src/                        Obsidian plugin and shared language engine
desktop/                    macOS Desktop (Swift / SwiftUI + AppKit)
website/                    Astro website
skills/                     Writing / Reading / Conversation
datasets/                   Separate data licenses and CMUdict data pack
examples/adaptive-reading/  Buildable browser prototype
assets/                     Existing product previews and V0.10 graphics
docs/                       Research, design, development and acceptance
tests/                      Automated tests
```

The existing Writing skill and plugin share generated prompt rules. After editing the skill, run `npm run sync:skill`, then test and build; build checks prevent drift. The installed plugin does not read local skill files at runtime. The repository root contains Obsidian release files. Local QA and private research belong in untracked local storage, not the public repository.

## Development

Use Node.js 22, matching CI. The reading demo build below is the same command as the V0.10 preview.

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run build:reading-demo
```

The Obsidian build outputs root `main.js`. Test with a separate demo vault, not production notes. To build the website, run `npm ci` and `npm run build` inside `website/`. See [Cloudflare deployment](docs/DEPLOY-CLOUDFLARE.md).

Desktop (on macOS):

```bash
cd desktop
swift build
swift run ParenoDesktop --selftest
./scripts/build-app.sh
./scripts/build-dmg.sh
```

Official signing, notarization, DMG, Sparkle updates and Paddle plans are documented in [Desktop distribution plan](docs/product/pareno-direct-plan.md). A successful build is not a verified live UI or audio test.

## Feedback and support

Open “Feedback” at the bottom of the Obsidian sidebar or Settings → PARENO → Feedback & support. Provide issue type, description and optional email; the website's `/api/feedback` endpoint sends the report to the author's private GitHub inbox without requiring a GitHub account. If the endpoint is unavailable, copy the report or open a public [GitHub issue](https://github.com/Jorgut/pareno/issues). Feedback includes version, platform, model settings, writing style and automatic review status only on explicit submission, not note contents, paths or API keys. See [feedback schema](docs/FEEDBACK.md) and [deployment guide](docs/DEPLOY-CLOUDFLARE.md).

## License

- Obsidian plugin, website, Agent Skills and released shared source: [MIT](LICENSE).
- Pareno Desktop: [proprietary license](desktop/LICENSE), source available for development, audit and official builds; no unauthorized redistribution or commercial reuse.
- Third-party data has separate terms: [attribution](datasets/ATTRIBUTION.md), [CMUdict license](datasets/dictionary/cmudict/LICENSE), [Open English WordNet license](datasets/dictionary/oewn/LICENSE.md) and [Princeton WordNet license](datasets/dictionary/oewn/WNDB_License.txt). The project's MIT license does not supersede these terms.

### Product icon system

<p align="center">
  <img src="brand/pareno-browser-icon.svg" width="88" alt="PARENO Browser"> &nbsp;
  <img src="brand/pareno-conversation-icon.svg" width="88" alt="PARENO Conversation"> &nbsp;
  <img src="brand/pareno-reader-icon.svg" width="88" alt="PARENO Reader"> &nbsp;
  <img src="brand/pareno-dictionary-icon.svg" width="88" alt="PARENO Dictionary">
</p>
<p align="center"><sub>Browser · Conversation · Reader · Dictionary</sub></p>

Browser and Conversation V1.3, Reader V1.0, and Dictionary B2 / R40 V1.3 are approved design assets, not application releases. The parent brand, Desktop and Writer / Obsidian retain their existing identity. [Icon specifications and masters](docs/design/icon-system-v1.3.md).

### Brand and copyright

PARENO brand identity, app icon and original visual design: © 2026 ArchIntera. Original icon assets are in [brand/](brand/). This attribution does not change the existing MIT, Desktop proprietary or third-party data licenses, or revoke previously granted permissions.
