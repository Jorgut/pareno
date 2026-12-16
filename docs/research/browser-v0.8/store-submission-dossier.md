# Chrome Web Store submission dossier — draft, 2026-12-16
Baseline R06 3359b5c, standard CI 49751673926 and Browser QA 49751673930 all seven jobs passed. This is a preparation dossier, not approval or permission to submit.

## Single purpose / proposed listing
Name: PARENO Browser (working name; branding pending).
Short description: Local English reading assistance with Simplified Chinese vocabulary hints and learning feedback.
Long description: Read English articles with optional local vocabulary hints, inspect possible meanings, listen with available on-device voices, and record word familiarity. Choose a reading preference and annotation limit, enable automatic reading on a selected HTTPS website or annotate once, and restore the original article at any time. Optional research dictionaries and study lists require local import. Built-in vocabulary is limited; the extension does not translate whole pages, assess proficiency or guarantee contextual accuracy. Site compatibility varies. No claim of universal coverage, AI inference, offline operation of third-party websites, or live-site acceptance.
Category candidate: Education (confirm in dashboard).
Distribution candidate: private trusted testers first, then unlisted/public only after approval and acceptance. No duplicate store listings.

## Permission justifications
| Manifest permission | Purpose | Review status |
|---|---|---|
| activeTab | User-triggered selection lookup and page annotate/restore | Required by current UI |
| scripting | Inject packaged reader into explicitly authorized pages | Required; no remote code |
| storage | Preferences, enabled origins, local learning and resources | Required |
| sidePanel | Dictionary/learning/settings interface | Required |
| optional https://*/* | User-selectable HTTPS origins, request exact origin only, persistent registration for automatic reading | Explain broad optional pattern; review whether narrower target scope is preferable before submission |
No mandatory host_permissions, tabs, history, cookies, webRequest or downloads permission in current manifest. Recheck packaged manifest and actual behavior before dashboard certification. Site origin is user data even when local. Do not simply select "no user data" without reviewing dashboard definitions and actual behavior.

## Policy and assets
Official references consulted 2026-12-16:
- https://developer.chrome.com/docs/webstore/program-policies/policies (single purpose, privacy, Limited Use, truthful metadata)
- https://developer.chrome.com/docs/webstore/cws-dashboard-privacy (permission and data disclosures)
- https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements (packaged executable code)
- https://developer.chrome.com/docs/webstore/images/ (icon, screenshots, promotion assets)
- https://developer.chrome.com/docs/webstore/register (developer registration)
- https://developer.chrome.com/docs/webstore/prepare (package and submission)
Developer account registration, fee, two-step verification and dashboard ownership must be completed/confirmed by publisher. Privacy policy must be accurate and reachable at a public HTTPS URL; draft is separate. Confirm exact dashboard fields. Prepare original product icon (manifest 16/32/48/128 as applicable), 128px store icon, actual screenshots in accepted dimensions (1280x800 or 640x400), small promo 440x280; verify current dashboard requirements. Use real screenshots of final installed extension with original/sanitized fixture content, not concept mockups or misleading claims. Placeholder P. is not final brand artwork.

## Resource rights ledger
- Repository MIT License (ArchIntera 2026): include original notice in distributed code; does not automatically cover external dictionaries.
- PARENO editorial and professional drafts: verify authorship and explicit distribution approval, independent human review pending.
- ECDICT pinned 39cfb967...: upstream MIT declared; verify underlying dataset provenance/redistribution rights; local research import only, no bundling.
- wordfreq 3.1.1: code Apache-2.0, data CC BY-SA 4.0, underlying attribution and derivative obligations to review; local research tiers only.
- CEFR-J 1.6: confirm terms and commercial/distribution permissions directly from source; no inferred level.
- Open English WordNet 2025-1: CC BY 4.0 attribution/derivative notices; local import only.
- CC-CEDICT: CC BY-SA 4.0; attribution/share-alike obligations; local import only.
- JMdict: CC BY-SA 4.0 / EDRDG conditions; verify exact release terms.
- English Wiktionary/Kaikki/Wiktextract sharded resources: source attribution/share-alike/GFDL and distribution review pending; local research only.
Resource adapters and local user import are not proof of a distribution license; review whether each research feature remains suitable in the store build. Never bundle research payloads merely because code is MIT.

## Release gates
R01–R06 automated acceptance passed on historical commit only. Current candidate requires fresh CI. Live Mac Chrome native toolbar/permission and X, Medium, Substack acceptance; issue #33 remains open. Independent natural-language review and source rights pending. Accessibility human review/screen reader, memory measurements, brand asset approval, actual store screenshots, public support and privacy URLs, publisher identity, developer account, policy signoff and final explicit submission approval pending. No release until gates resolved. Draft PR remains stacked; no merge/deployment/upload. Gate script audits limited structural invariants and reports blockers, never certifies policy/legal compliance.
