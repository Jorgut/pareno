# Reader V0.15 · Explicit Word Forms & Context Evidence

**Status:** Research implementation. Stacked on Reader V0.14 CC-CEDICT ingestion PR #28. No production integration, merge or deployment.

## Purpose

Allow Reader to display source-asserted alternative word forms (词形映射) and conservative cues for a sense (语境线索) without claiming learned morphology or statistically calibrated word-sense disambiguation (词义消歧).

Existing V0.14 CC-CEDICT conversion and its SHA-256 manifest format are unchanged. That source supplies **no contextCues**: the new contextual module must abstain on all CC-CEDICT-only entries, rather than invent missing context evidence.

## Optional source pack metadata

The existing local JSON lexicon v1 entry now accepts:

```json
{
  "form": "banks",
  "forms": ["bank"],
  "senseId": "financial-institution",
  "definition": "A financial institution.",
  "contextCues": ["account", "deposit", "loan"]
}
```

- `forms`: no more than 16 *explicit, source-asserted* alternate spellings/written forms. Every form is indexed exactly after NFC normalization. No automatic stemming, lemmatization, pluralization or simplified/traditional conversion.
- `contextCues`: up to 12 source-asserted strings, each at most 64 characters. They are not inferred from dictionary definitions, publication contents, prior chat, or AI predictions. Duplicate cues are removed.
- Duplicate `written form + senseId` pairs are rejected, including collisions introduced by aliases. Distinct senses for the same form remain separate.
- Alias counts do not change the number of underlying dictionary sense records in the CC-CEDICT manifest; the bound for indexed forms is separate.
- The user's pack is still session-only, source-attributed and never uploaded.

## Context evidence, abstention and manual choice

When the user explicitly selects text in a loaded book and chooses **Look up selection**, Reader uses only the selected paragraph as bounded context. Manually typed queries do not silently borrow nearby text.

`assessSenseEvidence()` displays source-provided cue evidence. It abstains unless:
1. The selected form itself appears as an independent token or explicit Han string in that paragraph.
2. At least **two distinct source-provided cues** occur for one candidate sense.
3. No competing candidate sense has matching cues.

The threshold is a **fixed conservative demonstration rule**, not a probability or a threshold tuned to a real-world corpus. The UI does not reorder senses or automatically choose a winner; it labels potentially relevant cues and allows the user to explicitly select a sense **for the current lookup only**. That choice is not persisted or used for feedback/training.

The matching method uses Unicode case folding for Latin terms and simple string inclusion for Han cues. It does **not** solve Chinese word segmentation, negation, inflection, multiword embeddings, coreference or idioms. Even two cues may be misleading. The status is *evidence present*, never *verified correct meaning*. Context analysis does not send book text over the network.

## Validation design

- The library is tested on an **original synthetic, license-safe** eight-sense pack (bank, bat, spring, crane) with explicit alternative forms.
- A **separate synthetic held-out fixture** of 20 labeled examples evaluates the fixed abstention rule. No model training or tuning against these examples occurs in the runtime. A JSON report in `reader-captures/context-evidence-v015.json` records answered cases, abstentions, conditional accuracy, mistakes and individual cue matches.
- Deterministic tests also verify exact forms vs undeclared forms, Unicode boundaries, absent context, long-context limits, duplicate aliases and invalid source cues.
- Chromium tests verify source-declared Traditional Chinese lookup, two distinct definitions, selected Chinese paragraph cues, manual choice for the active lookup, and explicit abstention for manual term entry.
- The existing Reader import workflow still exercises EPUB/MOBI/AZW3/FB2/HTML/TXT/MD sources, bookmarks, restored reading locations, CC-CEDICT manifest checks and no external book requests.

**Interpretation rule:** synthetic held-out accuracy does **not** imply real-world word-sense accuracy. Release requires independently labeled, real-language datasets separated by script and reading level, calibrated abstention, false-positive analysis, privacy and source permissions, actual macOS/iOS/Safari devices, keyboard/VoiceOver and native pronunciation tests.

## Intentionally not included

No pretrained model, automatic language classification, background fetch, implicit learning or account profile changes. PR #22 remains separate. No modified CC-CEDICT dictionary source or redistribution. No merge into main until CI, code review and native-device gates are approved.
