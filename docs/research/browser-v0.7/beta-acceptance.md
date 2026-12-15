# PARENO Browser 0.7.0-beta.1 · private candidate

Status: development branch, not a published or accepted release. PR #35 remains draft.
## Installation for authorized testers
1. Obtain the exact reviewed branch from the private repository (GitHub Code → Download ZIP, or git checkout feat/browser-v0.7-ui-integration). Extract the archive.
2. In desktop Chrome open chrome://extensions, enable Developer mode, choose Load unpacked, and select the extracted browser-extension directory containing manifest.json. Do not load the repository root.
3. Keep previous version files and feedback backups. Chrome extension IDs depend on the unpacked path; a different path/profile may not have prior data. Do not remove the original installation before exporting backups.
4. Open a normal HTTPS article, click the extension, choose English and Simplified Chinese, include ungraded vocabulary, choose density, and explicitly enable automatic reading for the site or annotate once. Check reading status. The built-in 256-entry editorial glossary is limited; no-match may be expected.
5. Optional resources: install the exact pinned ECDICT or CEFR-J study list locally via Resources. No data pack bundled with candidate. Restore original text and disable site access to test cleanup.
## Acceptance
Record actual Chrome version, OS, exact commit and extension ID (locally), article type, aggregate status, expected/observed annotation behavior, and before/after screenshots with private data removed. Test X article, Medium and Substack separately, including navigation within each, page reload, changes in visibility, permission denial/revocation, known feedback, local pronunciation and optional dictionary installation. No personal page text or URLs required in shared reports.
Automated workflow runs current fixtures, synthetic language evaluation, real unpacked extension load in Chromium (native storage, setup, dictionary lookup, no default grants), and deterministic ZIP packaging. Native runner opens extension pages directly, not toolbar or permission dialogs. No actual Chrome Stable/macOS or live website evidence yet. CI does not upload archives or screenshots. To produce local ZIP from checked out source: python3 scripts/package-browser-v07.py.
## Release blockers
- Latest candidate workflow must pass and native Chrome user acceptance must follow; PR #34 lifecycle fix integrated by code adaptation, original PR stays open.
- Issue #33 cannot be closed until user-reported live site issue is verified.
- Real CEFR-J study-list import, independent natural-language corpus, cross-product learning data roundtrip, third-party source rights, and actual website performance are outstanding.
- No Web Store upload or release; no new permissions. Temporary text brand remains.

## Beta 1 follow-up
Run 49613238687 failed at the imported visibility fixture's old expected annotation count (line 14: 12 expected after restoring the initial article, which has 5 known glossary matches). Corrected expected counts to 5 / 2 / 5, retaining all lifecycle assertions. The native extension and packaging jobs were not reached. Split workflow into independent reader-fixture, native-extension (headed Chromium via Xvfb), and beta-package jobs. Native extension discovery reads manifest name and ID from the extensions manager. Latest results remain pending; source archive is not an accepted ZIP package. No uploads.
