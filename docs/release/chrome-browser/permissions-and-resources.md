# Chrome release preflight — reviewed source snapshot d9fef73
## Permission mapping
- activeTab: temporary current-tab access following extension invocation, including explicit selection and manual annotation.
- scripting: local packaged scripts for text assistance, restore, and diagnostic queries.
- storage: local settings, opt-in origins, saved selections, resource metadata and learning feedback.
- sidePanel: local reading and dictionary management UI.
- optional_host_permissions https://*/*: potential HTTPS site eligibility, exact current host requested by explicit user action. Not a default mandatory host grant. Must validate actual native prompt, registration cleanup and revocation. Consider narrower allowlist if sufficient for launch.
- No mandatory host permissions or manifest-declared always-on content scripts in inspected manifest. Verify built manifest, not only source.

## Resource disposition
- Original editorial glossary: 256 entries; independent linguistic quality review and rights sign-off outstanding.
- CEFR-J V1.6: 7801 records, 6864 headwords; 574 conflicting grades; cite Yukio Tono and source terms, verify permission/acknowledgment before bundling. Local import only currently.
- ECDICT: declared MIT upstream; underlying dataset provenance and use/redistribution review outstanding. Do not package raw or derived dataset until approved.
- OEWN, CC-CEDICT, JMdict, Kaikki/Wiktionary: separate rights, attribution, share-alike or other conditions; preserve versions and historical validation, no automatic distribution approval. Chinese archive mismatch unresolved.
- Bundled sample dictionary and any starter resource: inspect actual packaged content and source notices. Root repository license does not automatically cover third-party data.
- Third-party dependencies and icons: require inventory and license notices, lockfile and security checks. No commercial authorization asserted here.

## Official Chrome policy references (checked 2026-12-11)
https://developer.chrome.com/docs/webstore/program-policies/policies
https://developer.chrome.com/docs/webstore/program-policies/limited-use
https://developer.chrome.com/docs/webstore/program-policies/listing-requirements
https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
https://developer.chrome.com/docs/webstore/cws-dashboard-distribution

Use a single reading-assistance purpose, disclose local data handling accurately, minimize permissions, package executable logic locally, ensure truthful listing, and verify privacy declarations against the final package. These notes are internal technical preparation, not legal approval or store acceptance.

## 2026-12-13 rights recheck
The CEFR-J wordlist resource page (https://cefr-j.org/download_eng) allows commercial use with attribution and notes separate consultation for costs. The official contact page (https://cefr-j.org/contact_eng.html) explicitly requires advance commercial permission. Treat the more restrictive interpretation as release-blocking until written clarification for local import, embedding, derivative data, attribution, distribution, free and paid tiers. The Octanove C1/C2 supplement has separate CC BY-SA 4.0 terms in its upstream README; it is not official CEFR-J V1.6. No production bundling approved.
