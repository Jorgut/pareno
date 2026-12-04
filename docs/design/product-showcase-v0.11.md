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
