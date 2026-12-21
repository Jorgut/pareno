# Browser V0.18 stage 1 — long-article annotation coverage

Date: 2026-12-21. Branch: `feat/dictionary-v0.10-unified`. Handoff baseline: `c3373eb8c2511c374dee176fe926b0ee05c2ca39`.

## Result

The existing reader passed the new controlled coverage gate without a change to
`browser-extension/daily-reader.js` or `daily-reader-bundle.js`. This stage adds
installed-extension regression evidence rather than changing reading behavior.
The baseline was measured after adding the assertions and before any reader
change; the complete installed test then passed with the same runtime bundle.

The new V0.18 block in `scripts/test-daily-extension-registration-v051.mjs`
uses the real MV3 build, real Chrome extension storage and the editorial glossary.
It creates a 360-paragraph English article of 38,009 text characters (including
the excluded controls) and seeds six distinct known terms at the beginning
(paragraph 0), middle (paragraph 180), and last paragraph (paragraph 359).

Measured results ([`reading-v018.json`](reading-v018.json); CI also uploads the
`artifacts/hud-v12/` copy):

- 6 of 6 eligible seeded terms were annotated at their exact locations; all
  three seeded locations were covered (6 terms at each of three scroll positions
  remained equal, with no duplicate term marked).
- Scroll at 25%, 50%, 95% and the bottom left all six marks unchanged; the last
  paragraph's `architecture` mark was visible in the viewport at the bottom.
- Appending a late paragraph received the two new terms, bringing the total to
  eight unique marks without duplicates.
- Replacing the article (60 paragraphs) without a manual rescan cleared the old
  marks and annotated the two terms at the new first and last paragraphs.
- Pausing restored the exact `article.textContent` and textarea value; six
  excluded locations (`textarea`, `code`, button, link, hidden paragraph,
  contenteditable region) had zero marks and unchanged text.
- With the explicit Low · 10 density and 15 distinct candidates, exactly ten
  marks appeared and `budgetReached` was true. A repeated scan still produced
  ten marks. Marking one shown term `known` excluded that term (known skipped:
  1) while another eligible candidate filled the ten-slot budget.

## Reproduction

```sh
PARENO_HEADLESS=1 \
PARENO_CHROME_EXECUTABLE="$PWD/.cache/chrome-for-testing-141/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing" \
node scripts/test-daily-extension-registration-v051.mjs
```

The test now accepts `PARENO_CHROME_EXECUTABLE` and `PARENO_HEADLESS` for
portable local runs. On macOS, selecting the Theme used the trusted `i`
typeahead key instead of `End`, because `End` does not change that collapsed
select on every macOS Chrome build. CI's default headed/Chromium path is
unchanged. The run used Chrome for Testing 141.0.7390.37 (Playwright 1.56.1's
Chromium release); system Chrome 159 is reserved for the later physical-device
check. A first headed run timed out on the pre-existing hover step before the
V0.18 block; an immediate rerun passed it and the full script passed headless.
The CI workflow still uses Xvfb and its pinned Chromium path.

## Scope and limits

This is a deterministic, original synthetic fixture with editorial sample terms.
It establishes per-location annotation coverage, density exhaustion, exclusions,
absolute source restoration and late-dynamic updates for this fixture. It does
not establish broad vocabulary recall, contextual sense accuracy, exam-level
validity, real-site compatibility, or physical macOS GPU/performance. No natural
corpus or full dictionary source was redistributed, and no permission, release,
`main` merge or store publication was changed.
