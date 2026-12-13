# PARENO Browser V0.6.1 UX audit and acceptance baseline

## Verified engineering baseline
V0.5.3 commit 3725484313c7ffc6031bab0ad5e1d5a3063e575c. Learning acceptance 49140850334: 17 unit tests, installed extension round trip, concurrent writes and read-only integrity diagnostics passed. Grade acceptance 49140850377: 7 tests passed. Frozen quality evaluation 49140850343 executed successfully, but is NOT a language quality release pass: bundled 27/48 matched, expanded 36/48 matched (35 gloss proxy), terminology 8/14 in both; park forbidden annotation and tentative proxy failure remain. Fixed evaluation labels unchanged. No claim of independent learner evaluation.

## Source-level inventory (before redesign)
Popup 11 buttons, 5 fields, 22 IDs, 0 disclosure sections; side panel 42 buttons, 29 fields, 18 disclosure sections, 112 IDs. No duplicate source IDs. Observations from actual popup.html, sidepanel.html, popup.css, sidepanel.css, popup.js, sidepanel.js, daily-site.mjs:
- P1 IA-01: side panel mixes lookup, five dictionary research resources, learning, backups, preferences and parallel text. Context input/results sit after resource controls, separated from lookup.
- P1 ON-01: no first-use sequence. Four optional daily resources require separate pinned file choices; bilingual coverage and grade filtering are distinct. No silent downloads permitted.
- P1 COPY-01: popup says V0.5.2 terminology pilot and panel says local demo/no automatic reading despite opt-in automatic reading and V0.5.3. Different manual lookup and daily resource scopes are not sufficiently clear.
- P1 CTRL-01: enable/disable/check are separate buttons with possible overlapping actions; native permission prompt, toolbar and site revocation remain unverified. Do not replace permission flow with a simulated toggle.
- P1 A11Y-01: sidepanel.css applies width:100%, display:block and padding:10px to every input including checkboxes. Popup uses width:350px and no responsive max-width. Control sizes and overflow need measurement. Not a certified accessibility audit.
- P2 LEARN-01: review queue sits after search/list and advisory/backup/health disclosure controls. User's primary daily task should be easy to find. Legacy and full backup are both visible; retain compatibility, distinguish scopes.
- P2 STATE-01: manual lookup result appears below many collapsed resources; status strings are developer-oriented and resource installation guidance is dispersed.
- P2 BRAND-01: text header P. is a placeholder, not verified final Reader or Browser brand artwork. Preserve approved marks, do not invent replacement.

## V0.6 information architecture decision (implementation follows)
Popup: current-site state and actions first; Read once / Restore; reading preference summary and controls; open Dictionary / Learning / Resources destinations. Keep selection and saved selections as secondary, explicitly user-triggered. Do not remove functionality.
Side panel: three destinations Dictionary, Learning, Resources plus settings access. Dictionary keeps term, target/support, context, lookup, results and pronunciation together. Learning prioritizes due review then vocabulary, advice, backups and diagnostics. Resources groups daily bilingual/grade/morphology and separate advanced multilingual research packs; source, scope, installation and removal remain available. Existing DOM IDs and storage keys preserved wherever possible. Existing #daily-dictionary deep link must still open resource destination and its section. Native Chrome gestures, no extra permissions, no automatic network or data uploads. No new cloud account.
First-use: show bundled reading available; explain optional coverage pack, optional grade evidence, advanced optional; guide site-specific opt-in. No claim all languages share same coverage. No commercial release before licensing review.

## Measurement and acceptance
New CI captures actual built extension documents at 350x600 popup and 280/360/480/768x800 panel, first run, lookup, learning, portable profile, expanded disclosures. Synthetic data only, no real pages or credentials. Record first viewport controls, document height, overflow, labels, dimensions, duplicate IDs and page errors. 24px/44px flags are diagnostic, not WCAG conformance certification. Baseline screenshots and metrics must be retained for comparison after IA changes. Baseline run pending. Do not assert visual review before screenshots inspected.
Next: preserve functionality, verify every existing route/action, responsive 280px+, keyboard navigation and focus; real-site issue #33, native permissions, actual macOS TTS, commercial rights, privacy and store gates remain open. No merge/deploy/publish.
