# PARENO V0.11 homepage and Reader V1.0 identity acceptance

**Scope:** Visual and structural acceptance of the independent homepage/showcase draft in PR #20. **Not** an application release, native device test, or production deployment.

## Approved identities

- Parent PARENO brand: `brand/pareno-app-icon.svg`, unchanged.
- Reader V1.0: `brand/pareno-reader-icon.svg`; mirrored exactly at `website/public/pareno-reader-icon.svg`.
- Reader bowl and stem remain separate. The gold period's outer-right edge aligns with the bowl's outer-right edge.
- Full geometry and palette: [Reader Icon V1.0](reader-icon-v1.0.md).

## Automated acceptance in CI

The **Website build** job in `.github/workflows/ci.yml` builds the real Astro static output and serves it locally without deployment. `scripts/qa-homepage-v0.11.py` uses headless system Chromium with Python Playwright and Pillow.

- Render homepage at **1440×900**, **834×1112**, **390×844**, **320×700**.
- Assert the Reader card and approved SVG load at each width, are not clipped, and do not trigger horizontal page scrolling.
- Verify local resources return HTTP 200 and Reader's prototype navigation reaches the correct route.
- Raster-check background, ivory stem, gold bowl and gold dot at 112px against the V1.0 tokens.
- Capture 16, 32, 64, 112 and 256px browser-rendered size samples for manual optical review.
- Navigate Reader prototype and check its six browser layout modes for horizontal overflow and JavaScript page errors.
- Assert release status remains Development and do not confuse the static browser Reader Lab with the full PR #18 multi-format engine.

**Files produced by CI:** `website/homepage-qa/qa-report.json`, `homepage-desktop.png`, `homepage-tablet.png`, `homepage-mobile.png`, `homepage-small-mobile.png`, `reader-icon-112.png`, `reader-icon-scale-review.png`, and `reader-mobile.png`. The CI artifact is named `pareno-reader-homepage-qa`.

## Run locally on the development branch

```bash
npm ci --prefix website
npm run build --prefix website
python3 -m pip install playwright==1.51.0 Pillow==11.1.0
python3 -m http.server 8767 --bind 127.0.0.1 --directory website/dist &
python3 scripts/qa-homepage-v0.11.py
```

System Google Chrome or Chromium must be installed. The QA script writes evidence into `website/homepage-qa/` (untracked build output, not published content).

## Manual review before merge

1. Open all four viewport captures at original dimensions and inspect typography, navigation, internal spacing, image cropping and consistency with established PARENO design.
2. Review `reader-icon-scale-review.png` especially at 16/32px. Do not assume unit tests certify human perception or accessibility.
3. Check actual interactive Reader/Conversation flows and keyboard operation, not only visual screenshots.
4. Confirm the latest GitHub CI run finished successfully; review failures or cancelled checks explicitly.
5. Check the broader PR #20 diff, website provenance statements, dependencies, privacy and licenses separately before approval.

**Gate:** Keep PR #20 as Draft; do not merge into main, publish or deploy until review is explicitly approved. The Reader product itself continues through its own functional and device acceptance work.
