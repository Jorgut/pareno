# Browser V0.16 — HUD motion and responsiveness

Research branch: `feat/dictionary-v0.10-unified`. Runtime revision: `11fa5472a7887c5f71cf39db6a4e4a45b7d4fcbb` (includes the narrow-toolbar follow-up to `0c6922edec07374e084611ce251670ddb895f3de`). Not a release or main merge.

## Implementation
- Separate layout-only changes from reading status, dictionary options, annotations, configuration and scans. Ignore equal persisted preferences; reconcile divergent storage events against the latest value.
- Apply the final accessible state and hit targets synchronously. Use a single persistent non-interactive header surface with interruptible transform motion (150 ms), and actual drawer opacity/transform motion for settings. No temporary ghost nodes. Closing the drawer makes it hidden semantically, inert and aria-hidden immediately; a bounded paint-only exit is allowed for settings folding, not minimization. Restore keyboard focus when controls become hidden.
- Keep icon click/keyboard toggles independent of reader operations and settings folding. Reduced-motion preference cancels active motion. Remove backdrop blur from the nearly opaque toolbar surface to avoid animating a costly blur; preserve three skins, icon, presets and drag.
- Coalesce pointer movement and resize handling to animation frames; flush the final pointer coordinate on release. Store normalized viewport coordinates. Serialize preference writes and coalesce intermediate states. Reconcile delayed storage notifications without re-rendering reading status.
- Keep checked-in raw source and bundled suffix identical; no change to existing language detection or dictionary pins.

## Verification (2026-12-21)
- [Browser HUD QA](https://github.com/Jorgut/pareno/actions/runs/50821035607): success on runtime SHA. The first run [50820703463](https://github.com/Jorgut/pareno/actions/runs/50820703463) exposed narrow 320px overflow from the decorative layer inset; the follow-up fixed the boundary and reran the full HUD suite.
- [Browser Beta package smoke](https://github.com/Jorgut/pareno/actions/runs/50821035588): success. Native installed Chrome registration, transparent mark, pause/resume, real storage theme and minimized drag/reload preference passed.
- Artifact: [hud-v12-evidence](https://github.com/Jorgut/pareno/actions/runs/50821035607/artifacts/17446242234), including `motion-v016.json`, viewport/device evidence and screenshots.
- Controlled Chromium fixture: 23 trusted Enter toggles with 180 ms simulated storage writes. All 23 changed state in the same event; p50 handler elapsed 1.5 ms, p95 1.8 ms, maximum 1.9 ms. Two writes, maximum one in-flight write. Zero observed status/option text mutations and zero article annotation mutations during stress. Immediate inert state, reversal, stale / real external preference notifications, reduced motion passed.
- Legacy click, keyboard, nine presets plus arbitrary drag, resize bounds (320–2560 CSS px), touch emulation, local preferences, language override, pause/resume, regional/mixed language and V0.15 context fixtures passed. Touch targets 44 CSS px minimum in tested emulation. The native suite exercised real Chrome storage and installed extension registration.
- Scope: handler timing is not end-to-end visual latency, frame rate, or a before/after speed ratio. Stress storage is simulated. No physical macOS GPU/device test and no independent multilingual linguistic-quality claim.
- Corpus audits [multilingual](https://github.com/Jorgut/pareno/actions/runs/50821035585) and [bilingual](https://github.com/Jorgut/pareno/actions/runs/50821035592) still fail closed on rolling upstream catalog edition changes, as previously recorded under V0.15. No new archive pin, redistribution or corpus installation approved here.

## Next acceptance gate
Physical macOS Chrome interaction UAT (rapid clicking, scroll, drag, reduced motion, low-resource device), real varied site article fixtures, then resource pin retention and independent multilingual evidence before release. Desktop cross-app reading remains a separate feasibility and permission design task.
