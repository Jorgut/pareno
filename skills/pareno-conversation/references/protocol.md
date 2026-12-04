# Universal Adaptive Language Protocol (UALP) 0.2
A PARENO application-level contract, not an industry standard or model vendor API.

## 1. Activation and separation
Explicit request/enablement only. Higher-priority host safety rules and current user task/language/output format win. Identify the primary task, then correct genuine user-authored target-language errors (not quoted text) and answer without sacrificing facts, numbers, evidence, code, links, or technical detail. No automatic full bilingual translation or lesson. Clean artifacts are separate from annotations. Never rewrite existing-source reading text.

## 2. Data
An adapter receives original answer text, explicit contextual annotation candidates with UTF-16 start/end, exact text, lemma, sense ID and short gloss; protected intervals (code, URLs, citations, quotations, artifacts), explicit enablement and mode. This reference does not infer protected intervals from Markdown; production adapters must supply verified intervals or choose no annotation. Unknown/malformed/overlapping candidates are rejected. A lexical engine chooses useful candidates; this protocol does not claim to do word-sense disambiguation. Native rendering reconstructs source exactly when annotations are removed. Basic prose inserts short parenthetical glosses without forced line breaks. No fabricated citations or controls.

## 3. Tier negotiation
- Basic: plain text / continuous Markdown, selective parenthetical hints. No custom playback, popup, or UI modification.
- Enhanced: host supports and has passed specific inline flow and definition controls. Verified native inline pronunciation is optional, separate; never invent audio. No claim that a Skill enables UI.
- Native: explicitly controlled or permitted renderer with verified Ruby/definition interaction; optional audio only after independent local-voice verification. A=compact contextual hint; clicking word requests speech; C=click gloss opens definition; separate word/definition/example playback. Disable when unavailable.
Require recorded host, client/version, device, evidence ID and exact capability verification. Missing or stale evidence => Basic; never trust model self-asserted capabilities. Reference resolver treats caller-supplied evidence as trusted QA input, not proof of actual host support. Only reviewed host adapters may set it. No silent profile transfer.

## 4. Profile and consent
Use existing language-profile.ts as authoritative semantic model. A1–C2 support is a setting, not official proficiency. Use distinct observed modalities and explicit sense feedback; no inference from nationality, occupation or clicks. Storage and export require separate opt-in. See shared-profile research for proposed portable package.

## 5. Acceptance
Same-input protected-span preservation, no annotations on disabled/clean output, no wrong tier escalation, strict candidate validation, no forced newlines, source reconstruction, explicit feedback, no unsupported controls. Real model evaluation separately scores correctness, relevance, semantic accuracy, source preservation and UI on each host. A local contract pass is not a live platform pass.

The Reading and Conversation rendering.md policies stay byte-identical; this protocol extends Conversation's host negotiation without changing the shared rendering policy. Candidate lemma and senseId must be nonempty; unspecified sense does not qualify for an automatic hint. The reference uses synthetic semantic identities in fixtures only.
