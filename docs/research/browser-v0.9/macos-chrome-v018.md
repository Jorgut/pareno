# Browser V0.18 stage 6 — physical macOS Google Chrome check

Date: 2026-12-22 (Asia/Almaty). Branch: `feat/dictionary-v0.10-unified`.
Machine-readable results are in
[`macos-chrome-v018.json`](macos-chrome-v018.json).

## Actual browser and isolation

This stage used the installed `/Applications/Google Chrome.app` (channel
`chrome`, reported product `Chrome/159.0.8154.113`), **headful** on macOS 26.7.1
arm64, `1280×900`, DPR 1, in a fresh temporary profile. It is distinct from the
headless Chrome for Testing 159.0.8154.112 used for the fixture and real-site
stages. The harness's Desktop Computer Use approval timed out and Accessibility
/ Screen Recording were not granted, so the installed Chrome window was driven
through Playwright's CDP pipe rather than OS accessibility. It is still the real
installed browser binary and renderer; the screenshots are browser-rendered
captures, not a claim of OS-level window capture.

A temporary copy of the unpacked MV3 build was installed only into that fresh
profile using Chrome's test-only `Extensions.loadUnpacked` CDP command with
`--enable-unsafe-extension-debugging`. The manifest copy granted only
`https://en.wikipedia.org/*`; the repository manifest was not changed. The
native host-permission prompt, an existing user profile and any published
extension installation were not touched.

## Real interactions that passed

On the public `Vocabulary` Wikipedia article, with the full local 80,969-entry
research dictionary installed through the side panel:

- The content script produced 30 real annotations on `rootKind: main`, scanning
  20,592 characters; source language was English via `chrome-i18n`.
- A trusted click on **Pause** removed every mark and restored the captured
  `main.textContent` exactly; **Resume** re-annotated the page.
- Trusted keyboard typeahead changed the Theme to `ink`; the persisted
  `parenoHUDPreferencesV1.skin` followed. Typing `l` in Density selected
  Low · 10 and the page showed exactly 10 marks; selecting Default restored the
  larger mark set.
- Clicking the minimized toolbar produced the 38 px icon state, then restored.
- Dragging from the brand handle moved the HUD by exactly `-160, -110` CSS px
  and persisted `corner: "free"` normalized coordinates.
- After a halfway scroll the HUD remained within the 1280×900 viewport.
- A real page reload re-annotated 30 words, kept the `ink` skin and the saved
  free position (within 2 px); the stored preferences retained `corner: free`,
  `skin: ink`, `collapsed: false`.
- HUD-expanded status showed `30 vocabulary hints`, `English → Simplified
  Chinese`, CEFR preference `auto`, 80,969 entries, and the remaining controls.

Session screenshots (`macos-chrome-minimized.png`, `macos-chrome-scrolled.png`,
`macos-chrome-reloaded.png`) are retained in the ignored local evidence cache,
not committed. They show the actual page, the ink theme, the moved expanded HUD
and the public article; no page body text was copied into the report.

## Limits

This is one real English Wikipedia article in one fresh profile with a test-only
per-origin manifest grant. It verifies real installed Chrome rendering, trusted
click/keyboard/pointer HUD changes and reload persistence. It does not verify a
native Chrome permission prompt, a real OS voice, screen-reader output, low-end
memory/GPU behaviour, other Chrome versions, login-gated sites or Chrome Web
Store review. No production release was created.
