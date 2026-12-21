# Browser V0.15 contextual candidate assistance and source-edition observation

## Context research feature
- Separate opt-in `parenoContextualAssistV015`, off by default. Exact pinned dictionary candidate evidence is required. Existing per-language modes, Korean native bands, feedback, shared density and regional source routing remain independent. No exam grade inference.
- Original editorial cue inventory, two headwords per supported language (ja 明るい/はし, ko 사과/다리, ru ключ/лук, es banco/planta). These are research fixtures, not a universal disambiguation engine. Dictionary glosses must match exact listed aliases; no new translation may be manufactured. No claim of real-pack coverage or independent language accuracy.
- For opt-in inventory terms only, worker accepts a bounded subset of up to 16 terms from the existing 128-term batch; returns 2–6 distinct short complete Han-bearing source gloss candidates. Reject incomplete, oversized or ambiguous response sets. No surrounding sentence is sent to worker, no external calls or persistent passage text. Default preview still allows at most two glosses.
- Local context checks only the assigned sentence in the same source text node, bounded to 900 chars, exact word tokens with Intl.Segmenter, excludes target. Requires at least two distinct supporting cues, no rival cue, exactly one matching dictionary gloss. Conflict or missing evidence abstains. Broad candidate set (>2) is annotated only with a tentative supported candidate; otherwise no annotation. The default narrow preview remains unchanged on abstention. Inline ≈ indicates tentative, not verified; tooltip retains alternatives and cues. Unique term selection still means only the first occurrence is considered; no cross-node context or morphological cue inference.
- Synthesized deterministic policy tests and real Chromium HUD controls are not an independent evaluation corpus.

## Source reproducibility
- Original Kaikki archive and candidate pack pins preserved. Publisher catalog https://kaikki.org/zhwiktionary/rawdata.html now describes dump 2026-12-01, extraction 2026-12-18, extractor revisions 859b685/76598f8 (observed 2026-12-21).
- New separate observation workflow acquires explicitly specified edition, requires unchanged catalog during bounded acquisition, computes archive/catalog/payload SHA256 and aggregate differences for all five languages. Raw archive stays temporary; only unapproved metadata uploaded. Existing normal corpus audit fails closed on edition drift. A future immutable archive retention/licensing review and approved pin migration remain required; the candidate report does not authorize use or distribution.

## Validation
- Source/bundle syntax; bounded candidate extraction unit checks; mock corpus browser test, four languages, expanded set, adjacent-sentence boundary, conflict, missing exact candidate, tooltip alternatives, preference off, original restoration; legacy HUD/native detection/WXT regressions.
- New source observation job should finish separately from full pin-protected audits. Record actual results; no store release/physical macOS acceptance.
