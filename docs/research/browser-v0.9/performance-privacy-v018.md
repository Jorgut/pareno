# Browser V0.18 stage 7 — performance and privacy audit

Date: 2026-12-22 (Asia/Almaty). Branch: `feat/dictionary-v0.10-unified`.
Machine-readable measurements are in
[`performance-privacy-v018.json`](performance-privacy-v018.json). This is one
local run on original synthetic prose with the full 80,969-entry research pack,
not a benchmark guarantee or a claim for low-end devices.

## Finding fixed: removal leaked split text nodes

The first audit measured DOM nodes around repeated Pause → Resume cycles on the
360-paragraph article. Each pause left one extra text node per prior
annotation: after pauses node counts went `1292 → 1308 → … → 1420` (16 per
cycle), with scans peaking at `1452`. The cause was plain `mark.remove()` on
nodes inserted with `Text.splitText`; the gloss spans were removed but the
adjacent text-node fragments stayed separate.

`daily-reader.js` now removes a batch of marks, collects their direct parents,
and calls `Node.normalize()` on those connected parents; the same helper is used
for clear/pause, stale-root removal, blocked-root removal and the multilingual
mark cleanup paths. The bundle was regenerated from the source and checked by
`node --check` and the existing bundle/source parity tests.

After the fix, the same real system Chrome run measured:

| Measurement | Before enable | Annotated | Paused | After site off |
| --- | ---: | ---: | ---: | ---: |
| DOM nodes | 729 | 1324 | 1276 | 729 |

All nine scan samples held at 1324 and all nine pause samples at 1276; no
cycle-to-cycle node growth remained. After site off, nodes returned exactly to
baseline. The DOM/heap counters are from Chrome's
`Memory.getDOMCounters` after `HeapProfiler.collectGarbage`.

## Scan timing

The installed headful Google Chrome 159.0.8154.113 (fresh profile, macOS 26.7.1
arm64) loaded the actual unpacked MV3 build and the 80,969-entry bilingual
pack. The controlled article has 360 paragraphs; its bounded scan covered
46,440 characters and produced 16 eligible unique annotations. Enabling the
site to the first annotated status took 229 ms including storage/configuration
and worker round trip. Across nine scans the content script's own `scanMs`
samples were 10.8–16.4 ms; p50 11.3 ms, p95/max 16.4 ms. The eight warm
Pause→Resume control round trips (including CDP/`executeScript`) were
142–159 ms, p50 146.7 ms, p95 159.5 ms. `scanMs` excludes the IPC round trip;
`wallMs` includes it. The page uses the real full research pack, not the
450-row editorial fallback.

JS heap after forced GC was 0.99 MiB before enabling, 1.93 MiB after first
annotation and roughly 2.36–2.53 MiB over later scans (2.30–2.48 MiB on pauses).
After site off it stayed 2.46 MiB. The DOM-node count was stable and returned to
baseline, but heap did not return to the initial value; this short run does not
establish or rule out long-duration memory retention. No CPU or GPU frame-rate,
low-end machine, or multi-hour memory claim is made.

## Privacy audit

The repository manifest lists only `activeTab`, `scripting`, `storage` and
`sidePanel`; there is no mandatory `host_permissions` entry, no `tabs`,
`webRequest`, `history`, `cookies` or broad background page. The only optional
origin grant is `https://*/*`, requested per user-selected site. Its extension
CSP is `script-src 'self'; object-src 'none'`; popup/sidepanel scripts are
localhost extension paths.

A static scan of all runtime `.js`/`.mjs` files found no `XMLHttpRequest`,
`WebSocket`, `sendBeacon` or `EventSource`. At this stage the only four `fetch`
calls were local extension-bundled reads: two
`chrome.runtime.getURL('dictionary.json')` reads (popup, side panel) and two
reads of the bundled `embedded-dictionary-v010/manifest.json`/shard through
`chrome.runtime.getURL`. The later all-language follow-up adds two more
extension-local fetches in `multilingual-zh-v011.mjs` for its bundled
multilingual manifest and language JSON; they also use
`chrome.runtime.getURL`, never an external origin. The reader itself invokes only
`chrome.i18n.detectLanguage` and `chrome.runtime.sendMessage`; it has no
`fetch`, `indexedDB`, `localStorage`, `sessionStorage` or `document.cookie`.
Persistent dictionary data in IndexedDB belongs to the separately pinned
resource modules, not article text.

During nine scan cycles in the isolated profile, the browser request monitor
recorded **zero** requests. A unique sentinel placed in the first paragraph was
absent from request URLs/post-data and from the complete serialized
`chrome.storage.local` snapshot. The snapshot held only keys
`languagePrefs`, `parenoBilingualGenerationV010`, `parenoDailySites` and
`readingPrefs` (245 serialized characters). The fixture was served through
Playwright's local route and only aggregate metadata was written; no article
body was saved.

The test copy alone added a `host_permissions` pattern for `https://example.org/*`;
that grant is not in the repository manifest and the native permission prompt
was not exercised. The test does not inspect browser disk caches, crash dumps,
Chrome sync, user-installed extensions or OS-level memory. No new permissions,
telemetry, auto-download, network request or page-text persistence was added.

## Regression after the DOM fix

`npm test` passed 296 tests with 1 skipped (297 total), including the new
static privacy contract test. The installed V0.18 coverage regression, unified
reading fixture, P07.4 English context test, bilingual real-pack/grade test,
multilingual real-pack/grade/context test and page-language test all passed on
the final bundle. The system Chrome headful HUD check passed again with 30 marks,
exact pause restore, theme/density/drag/reload persistence.

A post-fix repeat of the public-site script again passed the four English pages;
the four multilingual Wikipedia pages then returned HTTP 400 with the body
`Too many requests. Please contact bot-traffic@wikimedia.org` from Wikimedia.
Those four were an external rate-limit failure before any extension action, not
a JS error; no further requests were sent. The original eight-page stage-5 run
remains the recorded site-layout evidence from its earlier build, while the
post-fix multilingual fixture coverage passed. This limitation is recorded
rather than counted as a post-fix site pass.
