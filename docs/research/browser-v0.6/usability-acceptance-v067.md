# V0.6.7 usability acceptance (development gate)
2026-12-14. Scope: English → Simplified Chinese Chrome pilot. Not public or unlisted beta authorization.

## Latest observed results
- 49330555797: four design/brand contracts, responsive navigation and light/dark fixture passed.
- 49330556069: seven grade contracts and reading fixture passed.
- 49330555770: frozen language-quality evaluation executed; execution is not a quality pass.
- 49330555657: 21 unit tests passed; previous review, profile, concurrency, integrity UI operations passed; new bounded session NOT accepted because screenshot timed out. Fix commit 52bfd25869387470f41763e8ab06838a08b8da46 pending rerun.
- 49142757213: first-use guide and real pinned ZIP import/removal passed; no native permission dialog.
- Issue #33 open: actual site annotation failure not independently resolved.

## Regression coverage gap
Legacy installed-extension CSV/registration, full English/Japanese and prototype UI workflows still targeted only feat/browser-v0.5 after branch migration. Expand triggers to feat/browser-v0.5.2-grade and workflow_dispatch; rerun actual old assertions on new navigation, no reduction of checks. Run package preflight on changes to extension/build inputs as well as release docs. New runs pending. No source data embedded in release artifact.

## Independent moderated tasks (not yet performed)
Use fresh Chrome profile, record exact build commit, Chrome/OS, screen size and resource scope, never account details or article text. Test without coaching first; note intervention, time, result, severity and reproducibility. Recruit at least five English learners across self-selected support preferences for exploratory qualitative evidence, not statistical accuracy. Test accessible keyboard path separately.
T01 install unpacked development build; identify supported reading pair and use once on an English article without installing resources.
T02 enable automatic reading on a permitted real X article, approve native prompt, reload, inspect counts and actual visible marks. Repeat with optional pinned ECDICT on same article, compare coverage not proficiency. Record diagnostic state if zero. Test separate Substack and Medium articles.
T03 change support level and density; explain difference between grade evidence and translations; verify observed changes, no automatic grade assessment.
T04 hover original word, open annotation by keyboard, dismiss with Escape, use local voice; only report audible playback if heard on device.
T05 mark unfamiliar, start review, reveal, answer, skip and finish; verify next due date and no write on skip.
T06 export selected profile, import in clean test profile, review conflicts, preserve old decisions. Never send private files externally.
T07 restore article, disable site, reload, verify no annotations and native site grant withdrawn. Retry denied permission and interrupted setup without data loss.
T08 inspect empty states, malformed import, narrow width, dark theme, missing resource and storage failure. Record actionability and focus.

## Exit
All mandatory engineering checks green on the same candidate SHA; no open P0 (including #33); independent real-site/permission/voice/first-use outcomes recorded. Keep public store legal/privacy/security/package/publisher gates separate. Do not treat CI, synthetic records or this plan as human usability results. If unavailable, state blocked and preserve evidence. No merge, deployment, submission or publication.
