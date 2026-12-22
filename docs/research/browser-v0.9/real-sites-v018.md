# Browser V0.18 stage 5 — real public-site compatibility

Date: 2026-12-21. Branch: `feat/dictionary-v0.10-unified`. Full aggregate data is
in [`real-sites-v018.json`](real-sites-v018.json). No page body text was saved.

## Execution

The new `scripts/test-browser-real-sites-v018.mjs` ran the actual unpacked MV3
build in an isolated Chrome for Testing 159.0.8154.112 profile (macOS 26.7.1
arm64, headless). The profiles were fresh, had no logged-in accounts and used
only public article pages. A temporary copy of the manifest granted host
permissions for exactly the tested origins and registered the real
`daily-reader-bundle.js` content script; the repository manifest was not
changed. This bypasses the native Chrome permission dialog, so this is real-site
compatibility evidence, not native permission-prompt acceptance or a store
review.

The full local `d03.pareno-dict` (80,969 bilingual headwords) and four rebuilt
local multilingual packs were installed through the side panel first. Default
density was 30 and grade preference was unset. For the four non-English pages,
the per-locale research candidate-preview option was explicitly enabled; this
is the existing opt-in, tentative-gloss path, not automatic translation.

## Observed results

Eight current public pages were opened, detected, annotated and reloaded. The
status was read from the actual content script after enabling the site; pause
and resume used the real extension-world controls. All entries recorded:

- `annotations > 0`, unique marked headwords equal to the mark count (no
  duplicates), and zero marks in `nav`, `aside`, `header`, `footer`, `a`,
  `button`, `textarea` or contenteditable elements;
- HUD header fully within the viewport before and after scrolling to 25% and
  75%;
- `__parenoDailyControl('paused')` removed every mark and restored the captured
  root `textContent` exactly, then `auto` re-annotated;
- a real page reload re-annotated automatically with the same count.

| Page (public URL) | Source / basis | Root | Scanned chars | Marks | Reload |
| --- | --- | --- | ---: | ---: | ---: |
| en.wikipedia.org/wiki/Vocabulary | en · chrome-i18n | main | 20,592 | 30 | 30 |
| MDN HTML anchor reference | en · chrome-i18n | main | 12,147 | 30 | 30 |
| GitHub README at the tested branch | en · lexical-cues | article | 21,188 | 30 | 30 |
| drfeifei.substack.com/p/worldlabs-joining-amd | en · chrome-i18n | substack-post | 7,111 | 30 | 30 |
| ja.wikipedia.org/wiki/読書 | ja · chrome-i18n | main | 4,747 | 30 | 30 |
| ko.wikipedia.org/wiki/독서 | ko · script | main | 2,141 | 30 | 30 |
| ru.wikipedia.org/wiki/Чтение | ru · chrome-i18n | main | 8,563 | 24 | 24 |
| es.wikipedia.org/wiki/Lectura | es · chrome-i18n | main | 31,925 | 30 | 30 |

The English rows used the full bilingual pack; the four multilingual rows
reported `multiInline: preview`, `state: multi-annotated` and their independent
resource counts (102,999 / 226,068 / 97,422 / 28,744). Seven pages reached the
default 30-mark density ceiling; Russian had 24. Scanned characters are the
reader's bounded scan count, not page length or a recall estimate.

## Boundaries

This covers four different English layouts and four real language sites. It
does not cover X long-form posts, Medium (the anonymous home request returned
HTTP 403), logged-in content, paywalls, SPA route changes, native permission
prompts, physical macOS GPU performance, or universal compatibility. The
`ko` sample was detected by script/word evidence rather than Chrome's detector;
`github-readme` used the conservative lexical fallback. These observations
are page-specific and can change as sites evolve. Test screenshots remain local
under the session evidence cache, not in Git.

## Post-fix recheck note

After the stage-7 DOM cleanup fix, the real-site script passed the four English
pages again with the same counts and restoration. The four multilingual
Wikipedia pages then returned HTTP 400 with Wikimedia's `Too many requests`
message before any extension code ran. No further automated requests were sent.
That second run is a rate-limit limitation, not a post-fix site acceptance; the
eight-page results above remain the stage-5 evidence, and the multilingual
fixture tests passed after the fix.
