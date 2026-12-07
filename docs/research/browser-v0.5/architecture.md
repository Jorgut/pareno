# PARENO Browser V0.5-B01
Status: architecture and Chromium feasibility prototype; not released.
Base: 48da1f840610465f1b284d4c4c2e9350ae9c9975 (V0.4d development). Stacked draft, no merge/deploy.
## Product scope
Fourth entry point, shared Language Engine. Selection lookup, explicit user-triggered page reading, adaptive glosses, source-aware sense feedback, local vocabulary; later bilingual rendering and writing. No paywall bypass. No background page collection or automatic uploads. Offline first. Full translation and contextual inference require separately verified providers.
## Platform decision
Production direction WXT + TypeScript (https://wxt.dev/guide/essentials/target-different-browsers); Chromium MV3 first, Firefox/Safari separately tested. Initial dependency-free MV3 feasibility prototype isolates selection and privacy before toolchain setup; not yet WXT build. Chrome activeTab https://developer.chrome.com/docs/extensions/get-started/tutorial/scripts-activetab; MDN https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/activeTab_permission. No host permissions, no remote code. Explicit action, local storage only. No reading passwords, editable controls or private fields. Selection capped 256 chars. Restricted pages fail gracefully.
## Competitor baseline
Readlang https://readlang.com/features offers click translation and vocabulary review; PARENO differentiates by shared language profile and source-specific adaptive annotations, hypothesis not validated.
## Release gates
Actual browser install, selection and restricted-page smoke tests; safe text-only DOM; verified local dictionary source and version; shared profile migration; permissions audit; accessibility and RTL; no fabricated translations; independent language accuracy; real device Safari/Firefox. Store distribution and data licensing approval required.
