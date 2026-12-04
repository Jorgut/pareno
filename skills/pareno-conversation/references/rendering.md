# Rendering contract: A+C+Audio

## Non-negotiable
Preserve continuous text flow and natural wrapping. No annotation may produce blank paragraphs or block-level separation. Preserve punctuation, links, source citations and exact quotes. Treat every capability as unavailable until supported and verified for the host.

## Target renderer (PARENO-controlled clients)
A: compact contextual gloss above the word via native ruby or equivalent inline text layout. Clicking the English word plays its pronunciation immediately (one user action). Clicking the gloss opens C. Independent accessible controls, keyboard focus, touch support and screen-reader reading order. No autoplay.
C: contextual definition, word class, pronunciation, optional example and Chinese support. Separate playback actions for word, definition and example; keep scroll position and restore focus on close.
Audio: use supported local speech synthesis when available; never silently switch to cloud TTS. Omit or disable unavailable playback; report failure honestly. Do not simulate controls as if functional.

## ChatGPT Chat fallback
Screenshot-based user testing revealed forced paragraph breaks when a vocabulary popover was embedded in prose. Do not use block-level containers or popovers to imitate inline ruby. Plain continuous Markdown with inline Chinese glosses is the default until actual host render tests prove a richer option preserves flow. Native inline pronunciation, if exposed and verified, may be used for selective words without claiming direct word playback. If it disrupts flow, omit it or provide a separate requested pronunciation aid. Do not claim custom click-to-speak or independent definition playback on this host.

## Codex / Work / other hosts
Detect documented host capabilities; use plain text fallback where uncertain. Skills do not modify the host UI or guarantee auto-activation. Global preferences may enable the skill where supported. Preserve code blocks, logs, exact artifacts and citations. Do not assume identical UI or shared memory.

## Acceptance
Test at narrow and wide viewports, light/dark themes, keyboard and touch. Compare the rendered paragraph with the source; natural line wrapping is allowed, forced blank lines or changed meaning are not. For word playback verify actual audible result with one activation; for definitions/examples verify independent playback and no scroll jump. Record host, device, version and evidence. A mock or code inspection alone is not a pass.

## Adapter matrix
ChatGPT Chat: continuous Markdown and inline glosses, native pronunciation only if actually available. Work: same fallback; avoid changing files/artifact language or inserting hints into deliverables. Codex: plain text or Markdown, no annotation in source code, commands, diffs or logs. Standalone prototype: native ruby and local speech synthesis only, disabled audio when unavailable. Obsidian/macOS: full reader integration remains a later phase; no host-wide UI injection. Never claim an adapter is verified until actual host acceptance evidence exists.

The shared annotation selector consumes explicitly contextualized source spans (lemma, POS, sense, gloss, protected flag). Reject invalid spans, skip protected content, preserve the original text, prefer first occurrence, respect known/unknown feedback and density. Unknown lexical levels must remain unknown; high-importance domain terms may receive a contextual hint without a fabricated CEFR level. The browser demo has local CSV import and manual support selection; native host integration is not implied.

Dictionary details may show local definitions, source attribution and ARPAbet pronunciations alongside contextual glosses. ARPAbet is not IPA or audio. Keep word/definition/example playback separate. Do not hide ambiguity or invent source definitions. No unauthorized commercial score or client audio claim.

## V0.2 compatibility tiers
[Universal protocol](protocol.md) defines Basic, Enhanced and Native. ChatGPT is not privileged; use Basic by default on all external hosts. [Host guides](adapters/README.md) record documented entry routes, not certified native UI compatibility. Prior line-break observations remain valid; no new verified host or audio claims. Browser extension research and profile transfer are separate future integrations.
