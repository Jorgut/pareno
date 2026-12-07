# V0.4d lightweight offline English starter (research)

This is a fixed, locally generated OEWN subset, not a full mobile dictionary, a published PWA, or an App Store build. The ordinary web prototypes and local desktop service retain existing behavior. No automatic pack download, cache activation, or mobile model installation.

## Actual export evidence
Run 47781700807 passed two deterministic builds. The authored 143 exact headwords yield 1,632 sense records and 193,722 bytes (about 194 KB), SHA-256 8650f5ef783db8e453e279e51a17e92b5e75c7f43549007ee0c235c08333f5b6. Source is pinned Open English WordNet 2025, CC BY 4.0; Open English WordNet Community, derived from Princeton WordNet. Keep source attribution, original sense IDs and pack digest. The list is not frequency-ranked or CEFR-certified. The payload is ignored by Git and not uploaded as a workflow artifact.

## Local setup
1. Use the local runtime guide, or explicitly build OEWN with `python3 scripts/lexical-v04d-data.py --source oewn`.
2. Run `python3 scripts/lexical-v04d-starter-pack.py`; this writes `artifacts/lexical-v04d/oewn-starter-v1.json`. Only the aggregate metadata is suitable for CI reporting. The generated file must match the fixed manifest byte-for-byte.
3. Start the local service or an authorized secure static test origin. Open Reader, Writer or Conversation, expand **Optional offline English starter**, choose the generated JSON, and click Import local starter. No arbitrary manifest acceptance. The browser verifies size and SHA-256 and saves the exact pack in IndexedDB. The same browser origin and profile share the pack; different origins or devices do not.
4. Query one of the fixed English terms (for example bank). Offline starter candidates display source attribution and license. Learning feedback references the pack source/version/digest/sense ID, not the full database identity; no automatic migration of feedback across inventories.
5. Optional: click Cache three lab pages offline, allow cache setup to finish, disconnect, and reopen the exact URLs /reader/index.html, /writer/index.html, /conversation/v03.html relative to the lab root. The service worker allowlists only static page/dependency assets; it does not cache API responses, raw document text, model downloads or personal feedback. Network-first with explicit static fallback, no blanket site caching. Remove offline page cache and reload online to uninstall the worker. Remove local starter deletes the pack, not separately saved sense feedback.
6. If storage is unavailable, evicted, or quota-limited, do not claim persistence. Sample entries and desktop service controls remain independent. No cross-origin or device synchronization.

## Mobile constraints
A laptop's 127.0.0.1 is not accessible from a phone. Actual mobile testing requires an explicitly authorized HTTPS test origin and local file import, or native app packaging. Do not expose the research bridge to LAN/internet. The CI uses a 390px headless browser with offline mode, not a physical iOS/Android device. A general multilingual pack distribution strategy, source rights review and mobile storage/performance verification remain open. This small pack is optional; it adds no model dependency to normal English usage.

## Acceptance
Actual full corpus rerun 47780289196 passed. Latest previous runtime and grading regressions passed. New offline browser workflow 47782108078 and three-browser regression 47782075863 were submitted; check observed conclusions before claiming browser acceptance. No deployment, merge or publication.
