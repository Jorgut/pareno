# Browser V0.18 follow-up — click a word, mark it unfamiliar, see its meaning

Date: 2026-12-22 (Asia/Almaty). Branch: `feat/dictionary-v0.10-unified`.
Changes are in `browser-extension/daily-reader.js` and its generated
`daily-reader-bundle.js`; the user-facing flow is implemented locally without
new permissions, network requests, telemetry, or storage keys.

## Interaction

After the user enables a site (or starts one-time reading), a primary click on
a dictionary word in the readable root that is **not currently annotated** now
opens a local shadow-DOM prompt titled `PARENO word check`:

- It shows the word and asks “认识这个词吗？”. The gloss is not shown yet.
- **不认识，显示解释** writes the existing `unfamiliar` feedback key, closes the
  prompt, and triggers the normal local re-scan. Unfamiliar feedback gives the
  word priority for the current density budget; the inline Chinese gloss then
  appears, so the explanation follows the choice.
- **认识** writes the existing `known` feedback and suppresses the automatic
  hint. **关闭** leaves feedback unchanged. The full existing dialog remains
  available when a newly annotated (or already annotated) word is clicked:
  meaning, source/context evidence, known/unfamiliar/unsure/reset, Speak and
  Close.
- A modified click, a non-empty text selection, links, forms, code,
  contenteditable regions, and words outside the active readable root are not
  intercepted. The existing hover lookup remains unchanged and is not replaced
  by this click flow.
- The prompt is a non-modal dialog with `aria-label="PARENO word check"`; its
  primary button receives focus, Escape closes it, and the prior focus is
  restored. Its range anchor is retained so viewport repositioning remains
  bounded if the page scrolls while it is open.

This is additive UI, not a reimplementation of the feedback system. It calls
`feedbackKey()` and `api.local.set()` (then the existing storage-change path),
preserves the legacy Kaikki fallback keys, and goes through the same reading
eligibility/priority policy as the existing tooltip buttons.

## Evidence

- `scripts/test-browser-click-unfamiliar-v018.mjs` loads the real final reader
  bundle into a controlled article with 15 candidates and density 10 (ten
  filled, five not). It uses an actual trusted mouse click on the rendered word
  `strategy`: the prompt hides its gloss; after clicking “不认识，显示解释” the
  mark becomes `（策略）`; the existing feedback storage holds `unfamiliar`;
  annotate count stays 10; Pause restores the literal source; Resume restores
  the hint. In the same run, clicking an unannotated `evidence`, choosing
  “认识”, stores `known` and leaves it unannotated. Chromium
  `159.0.8154.112`.
- `scripts/test-daily-extension-registration-v051.mjs` now also drives the
  **installed MV3 extension with real `chrome.storage.local`**. After the V0.18
  density fixture, a trusted click on the unannotated word `perspective` opens
  the prompt, and choosing “不认识，显示解释” makes `（视角）` appear and stores
  `unfamiliar`.
- The existing reading, page-language, multilingual context, general coverage
  and X-fixture browser runs were re-run against the changed bundle. `npm test`
  reports 298 total / 297 passed / 1 skipped.
- Code commit `86f97a03f380ad58a431fb18d32bbb5afcf60368`: the Browser HUD V1.2 QA
  push succeeded and ran the new click test; Browser Beta package smoke,
  Browser V0.11 multilingual audit and D02.2 also passed. The PR workflows
  (CI, D01, D02.2, Multilingual V0.4 local/external, Browser V0.7 interaction
  QA) all passed. D02.2 needed one rerun after its CEFR-J download timed out;
  the retry passed without a code change.
- Local screenshot evidence (not committed): the prompt and post-choice view in
  `.cache/evidence/click-unfamiliar/artifacts/browser-click-unfamiliar/`.

## Updated Chrome Beta package

The click flow is in the newly rebuilt complete kit and flat extension under
`dist/browser-v018-click-beta/`. The earlier `dist/browser-v018-beta/` is the
pre-click stage-8 package; use the new folder to try this feature.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `PARENO-Browser-v0.18-Click-Chrome-Beta.zip` | 46,139,316 | `f6811d201bfc57df97bc0693dfe064eda0b2dafd146d9cec21b814f4f3c714cc` |
| `PARENO-Browser-v0.18-Click-Full-Extension.zip` | 7,346,580 | `845bb7dbef616abbfd0a44983890dedafbd4e12a8de580a2998eee61f93e1d04` |
| `PARENO-Browser-v0.18-Click-Lite-Extension.zip` | 213,262 | `a9d69015772fadde3f48b5f954842c43c12a1ccf1691c0697c5889204e3d2db4` |

The full kit was rebuilt from revision `86f97a03f380ad58a431fb18d32bbb5afcf60368`
with the audited 80,969-form index still embedded (27 shards, manifest
`b9c8d003…b32`) and the same 11 optional resource files. The kit has 114
entries, `inventory.json` covers 113 files, and its archive README documents
the new click flow. After extraction, its `daily-reader-bundle.js` is
byte-identical to the tested source bundle. The extracted final ZIP passed the
offline embedded-dictionary acceptance: 80,969 forms, no import, 0 initial
shard reads, 1 first-lookup shard read, 18.9 ms lookup and 155.0 ms native
page. WXT manifest/worker/runtime checks passed as part of the build. The Lite
ZIP contains the feature too but retains only the 450-row editorial glossary.

## Scope and limits

This was validated on controlled local English articles in Chromium and the
installed unpacked extension; it is not an independent language-accuracy or
live-site compatibility result. Only words present in the loaded local
dictionary can open the prompt; an unknown word in the page is not invented or
sent anywhere. Non-English click-to-check is not part of this change. The
native site-permission prompt and real OS accessibility/voice remain out of
scope. Recording unfamiliar is local feedback only, not a proficiency claim.
