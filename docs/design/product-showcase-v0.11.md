# Product Showcase V0.11
Independent documentation / static website preview. Base main b444c50f9bdb26117b4c4be052827cea3c228729; official icon byte-for-byte retained, copyright © 2026 ArchIntera; palette #12100D #1A1814 #F4EFE4 #D8BC78. No deployment, releases, or existing PR changes.

| PR | Reviewed head | Evidence |
|---|---|---|
| #12 | d31c154047f72119fd2a3546107ca4588f2108e9 | Dictionary and visual jobs passed; general CI overall failed because desktop job cancelled. |
| #16 | 20f66cc3afa17458dba6c01b01b433dc53b0138d | CI passed; six recorded GIFs and HTML copied from exact reviewed snapshot. |
| #17 | 27814460dd0c2bf3e986119957092814681569fc | Browser and CI passed; TXT only; sample annotations; responsive simulations. |
| #18 | 4aa5437f087be12de8473d3ce6efdcb7f01ff09e | Earlier import job 47190130260 passed 8 formats, five rejection fixtures, full English dictionary, chapter restore, six layouts. Latest published Moby-Dick job passed, latest import regression cancelled (47196713853). |
| #19 | 073aaca2bf932ea4353759a6bd19b34f00175417 | 105/105 automated tests, plugin/website build passed; desktop queued at audit; visual workflow failed downloading OEWN. 13 docs, no live external model runs. |

Six original editable SVG designs (hero + five diagrams), not screenshots. Existing six GIFs are exact verified artifacts from PR #16, source HTML copied with only icon URL changed. See [capture report](../../website/public/lab/assets/capture-report.json). Reader HTML copied from PR #17 with only icon URL changed. Conversation Lab uses exact protocol.mjs from PR #19; fixed sample spans, host negotiation, local UI comparison and consented sample envelope validation. No live models, no audio claim. The static Reader page is not the full importer. Full engine requires build and local server from PR #18.

Run python3 -m http.server 8000 --directory website/public and visit http://localhost:8000/lab/ . Website index and static previews are staged on this branch only. Native/Enhanced are local example renders, not vendor certifications.

## New actual Chromium recordings
Capture workflow: https://github.com/Jorgut/pareno/actions/runs/47435915251 (passed). Python 3.12, Playwright 1.51.0, Pillow 11.1.0, installed Chrome and Noto CJK. First attempt failed dependency installation with Python 3.14; fixed by pinning 3.12. Six SVG text bounding-box checks and narrow 390px overflow checks passed. These are automated geometry checks, not a manual visual review of every frame.

| GIF | Frames | Seconds | Bytes | Provenance |
|---|---:|---:|---:|---|
| conversation-tiers.gif | 3 | 6 | 77431 | Conversation Lab, exact PR #19 protocol, local examples |
| profile-consent-export.gif | 3 | 6 | 86441 | Conversation Lab, synthetic sample; actual download validated |
| reader-annotation-modes.gif | 3 | 6.9 | 158879 | PR #17 reader prototype except icon URL, sample dictionary |
| reader-device-layouts.gif | 6 | 10.2 | 438447 | PR #17 six browser layouts, not native device or hardware |
| reader-txt-import.gif | 2 | 4.8 | 145866 | PR #17 real local TXT file, session-only |
| reader-epub-import.gif | 3 | 7.3 | 192651 | PR #18 f3ad488e619b0fb59e6d86439a5f32eed352313c, real generated DRM-free EPUB3, dictionary pack not bundled in this capture |

The EPUB capture ran a real generated DRM-free EPUB3 through the pinned earlier PR #18 commit f3ad488e619b0fb59e6d86439a5f32eed352313c, built in a separate worktree with Foliate and without the full dictionary pack. Import title, author, text and chapter navigation were asserted. It is not the latest persistence regression or an installed native app. The capture script is retained; the temporary write-enabled workflow is removed from the final PR diff. No external preview or production deployment.

## Full chat comparison extension
Three new full-interface SVG design illustrations and a responsive interactive comparison page using the pinned PR #19 protocol. No live host UI, audible audio, or external model claim. The historical 12 GIFs remain unchanged and retain their original capture provenance. User-reported field testing in progress for Muse, Grok, Perplexity and DeepSeek; no evidence received; see [field-test sheet](conversation-field-tests.md). Muse/Perplexity are candidate additions; 13 documented surfaces unchanged. Explicitly separate visual concepts, running local demo, and external host acceptance.
