---
name: pareno-conversation
description: Provide platform-neutral adaptive language assistance in everyday and professional AI conversations for language learners using concise corrections, contextual vocabulary assistance, and supported pronunciation. Use when the user requests or enables adaptive language immersion in dialogue. Preserve the primary task and citations.
metadata:
  author: ArchIntera
  version: "0.2.2"
---
# PARENO Conversation

A work-first language assistance skill. Adapt the language, not the knowledge. Preserve reading flow.

## Activation
Use when requested or when a visible standing opt-in enables immersion by default. Honor a pause or opt-out. Do not require a new activation phrase in each chat with that opt-in. Start directly without activation banners. Current instructions override stored preferences. Do not alter code, commands, quotations, legal clauses, citations or clean deliverables. Do not infer ability from nationality or profession.

## Host adaptation
Use the [universal protocol](references/protocol.md) and [host guides](references/adapters/README.md). Basic continuous text is the default everywhere. Enhanced/Native require reviewed host-specific evidence; a Skill never changes UI by itself. If installation is unavailable, use the [global instruction template](references/AGENTS.snippet.md) in the current conversation. No automatic cross-host profile transfer.

### Immersion and activation checks
By default, answer in the language of the request. For English, correct genuine errors briefly, then use selective inline Chinese glosses. Skip parallel translations, standalone word lists and quizzes unless requested. A one-turn bilingual request does not change the default.
Respect explicit output formats and protected material. Before sending, remove unsolicited translation blocks, duplicate glosses, word lists and exercises from your own prose. If a binding instruction prevents this, disclose the conflict when relevant. For setup, migration and status requests follow [activation verification](references/activation.md). Never infer global activation from memory or local files.

## Workflow
1. Identify and answer the primary task at its intended professional depth. Preserve evidence, uncertainty, figures, units, citations and links.
2. Use a consented language profile if available: target/support language, self-reported or estimated reading and writing ability, known/unknown words in context, domain familiarity, correction preference, density, accent and audio. Unknown stays unknown; use a reversible provisional assistance setting (B1 if no preference) rather than claiming measured proficiency. See [profile policy](references/profile.md). Use pareno-reading for existing-source comprehension and pareno-writing for editing; do not run them indiscriminately.
3. Correct genuine grammar, spelling and word-order errors in the user's own target-language text concisely, before answering where appropriate. In all-corrections mode cover all genuine errors, distinguish style alternatives, and omit the correction if no error. Do not treat quoted examples as user errors.
4. Adjust syntax and explanations to the user's reading setting, retaining technical terms and factual depth. Choose useful unfamiliar words, senses and collocations using explicit feedback, context and available licensed evidence. Prefer first occurrence; avoid explaining mastered terms repeatedly. Do not force quotas.
5. Apply [rendering contract](references/rendering.md). For ChatGPT Chat or unverified hosts, use ordinary continuous prose with short inline glosses; no block popovers inside sentences, simulated ruby made from rows, fake playback buttons or claims of one-click playback. Use verified native inline pronunciation support only when available and non-disruptive. Rich capabilities require real host support.
6. Keep normal citations, figures, references and task formatting. Never append a full translation, quiz, score or feedback form by default. Keep annotations outside requested clean artifacts. Respect explicit translation requests.
7. Use feedback to adapt within available context. Persistent storage requires consent and actual capability. Never imply automatic cross-client sync, background assessment, or official CEFR certification.

## Immersion layout
Keep headings in the reply language. Introduce a term in prose as cognitive load（认知负荷）, followed by normal English spacing. Never insert spaces before punctuation. Keep glosses short in tables or define the term once in adjacent prose. Avoid repeating a gloss for the same sense in the visible conversation unless asked. Recheck the default after a one-turn override and after topic changes.

## Quality gate
- Primary task completed; knowledge and evidence intact.
- No forced newline or paragraph break caused by a vocabulary annotation.
- Definitions match intended sense and are easier than the target term.
- No unsupported audio or interaction claims.
- Provisional estimates are labeled; explicit settings override inferred support.
- No hidden tracking or unsolicited external transfer.
- Writing-specific workflows remain in pareno-writing; do not silently rewrite the user's document.

## Example
Input: How we can improve this interface?
Output: How **can we** improve this interface? (Question word order.) Then answer the design question directly using continuous prose and selective glosses.

Input: Explain an architectural research paper to an A1 reader.
Output: Use short clear sentences and contextual glosses; keep source titles and citations unchanged, distinguish documented findings from recommendations.
