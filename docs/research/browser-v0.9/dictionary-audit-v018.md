# Browser V0.18 stage 2 — source audit and offline dictionary installation

Date: 2026-12-21. Branch: `feat/dictionary-v0.10-unified`. This is a research
source revalidation and a research-only pin roll-forward. It is **not** a
redistribution approval or a linguistic-quality claim. Machine-readable counts,
digests and check outcomes are in
[`dictionary-audit-v018.json`](dictionary-audit-v018.json).

## Current source edition

The official [`zhwiktionary` raw-data page](https://kaikki.org/zhwiktionary/rawdata.html)
still identifies the 2026-12-01 Wiktionary dump, extracted 2026-12-18 with
`wiktextract` revisions `859b685` and `76598f8`. The live compressed archive at
the documented URL was 230,375,114 bytes and SHA-256
`037edd53828056d99459b1a0c627acf7136607ca04bf48e1655fa2477e777b93`.
The catalog page SHA-256 in the same observation was
`168b6a237f8d7547f770ef1cb299b6c399a8abea270203a97f8259d9a2971d71`.
The archive matches the V0.15 candidate observation; no publisher signature was
available or claimed. The archive was kept only in the ignored local research
cache, not committed or uploaded.

The existing `dictionary-v015-source-candidate.py` was run again against the
live catalog. It reproduced the archive digest and reported
`allPayloadsEqualExceptArchiveLabel: true`. After the archive label is held
constant, the English and four multilingual payload SHA-256 values match the
previous pins. This is what permits a research-only roll-forward while keeping
the separate rights approval closed. Previous and new payload digests:

| Payload | Previous digest | V0.18 digest | Headwords / links |
| --- | --- | --- | --- |
| English → Chinese | `b9798cef…bbe9a` | `c83626de…c20108` | 69,656 / 102,071 sense links |
| Japanese → Chinese | `7b1d5d35…766709` | `2f63ba3f…c20108` | 102,999 / 133,284 |
| Korean → Chinese | `f3fd773e…6be6a3` | `1890f39a…7a25a` | 226,068 / 235,426 |
| Russian → Chinese | `0c6707b3…57ded3` | `3140d8be…873c` | 97,422 / 122,070 |
| Spanish → Chinese | `012c7018…28a030` | `b7e33303…415d2` | 28,744 / 34,716 |

Full digests are in the JSON and source registry. The new English and
four-language outputs have exactly the same counts and source relations as the
old extraction. There are 102,106 eligible English senses, 69,656 distinct
headwords, 80,969 headwords after Editorial + FreeDict + Kaikki union, and
84,445 if the separately pinned ECDICT research candidate is included for
comparison only.

## Rights, attribution and retention review

- Kaikki's catalog [`index.html`](https://kaikki.org/zhwiktionary/index.html)
  states the data is under Wiktionary's CC-BY-SA and GFDL terms. The
  [Wikimedia Wiktionary copyrights](https://en.wiktionary.org/wiki/Wiktionary:Copyrights)
  page confirms dual CC-BY-SA 4.0 / GFDL licensing and requires attribution and
  share-alike. The [CC BY-SA 4.0 deed](https://creativecommons.org/licenses/by-sa/4.0/)
  permits reuse and adaptation, including commercially, with attribution,
  change indication and the same-license condition. Individual Wiktionary
  entries can contain third-party material under other exceptions; these were
  not cleared here.
- FreeDict's [reuse documentation](https://freedict.org/documentation/) says
  each dictionary's TEI header holds its license. The pinned eng-zho source
  header was re-read by the audit and declares CC BY-SA 4.0 and the Wiktionary
  contributors, Karl Bartel / WikDict and DBnary attribution. The source
  archive SHA-512 and TEI payload hash matched their existing pins.
- ECDICT remains the exact `39cfb967…` Git blob, 77,0611 CSV rows, 25,611
  eligible and a 10,000-row local candidate. Its upstream MIT declaration is
  recorded, but data provenance review remains open.

All payloads retain `distributionApproved: false`; the source registry,
multi-language descriptors and index manifest also keep the pending/unapproved
labels. No raw corpus or full dictionary is committed. The raw archive stayed
local for these audits; only aggregate metadata is committed. No automatic
download continues at runtime. Existing feedback is not discarded: the
previous archive-label digests remain readable as fallback for English and
four-language lookups, while a new decision writes the new edition key and an
explicit reset removes both. Backups accept both digest families. The test
suite covers the fallback and a clean reset.

## Full audits and real local packs

The audits ran from the verified archive with no network bypasses: local-archive
mode still requires the explicit SHA-256 and rejects a mismatch. The catalog
check also remains in the normal network path. No mismatch check was removed.

- English audit: 3,242,715 source records, 97,472 English records, 125,749
  English senses, 23,518 reference-only senses excluded, 69,656 distinct
  headwords, 102,071 headword–sense links, 103,031 gloss links. The 18,686,092
  byte payload digest is the new `c83626de…` value.
- Japanese, Korean, Russian and Spanish audits produced 102,999 / 226,068 /
  97,422 / 28,744 headwords and 2,295 / 207 / 64,233 / 240,734 explicit form
  surfaces. The
  [multilingual audit](../dictionary-v0.10/README.md) boundaries remain:
  Chinese-script candidates, not verified context grades.
- FreeDict: 19,345 TEI entries, 17,938 eligible headwords, 24,504 translation
  links, 942,101-byte payload `b5d9c8a0…`. OpenCC 1.1.9 normalization again
  produced 2,286,011 bytes, digest `1f111535…`, with the previously reported
  collisions and 135 round-trip differences; human script review stays false.
- ECDICT: 770,611 CSV rows, 25,611 eligible, 10,000 candidate entries,
  1,043,871 bytes, digest `5d43a4b2…`; probe coverage remains the same and is
  not a CEFR/accuracy result.
- Rebuilt index: 80,969 forms, 120,459 source links, 27 shards,
  26,452,623 shard bytes, 6,141-byte manifest SHA-256
  `b9c8d003d59fbd4afb1f54499539e2c7006cb523cf35c59f5cf708e26dfc3b32`.
  The new single-file `.pareno-dict` is 26,458,776 bytes, SHA-256
  `c48ba5d68291cb8020027efa44d63154c52176d4ca65f30e981b778f8d7188a3`.
  Morphology audit remains 9,359 surfaces / 10,906 explicit relations.

Installation tests ran in an unpacked MV3 extension in Chrome for Testing
159.0.8154.112 on macOS 26.7.1 arm64 (headless new mode via a local test
harness). This is not the later physical system-Chrome acceptance. Passed:

- 27-shard unified import (80,969), exact lookup and source labels, 6 real
  worker hits, 4 real phrase hits, bounded cache, corrupt/incomplete reimport
  preserved, worker removal and side-panel removal; install 206 ms, cold p95
  12.5 ms, warm p95 1.1 ms, worker batch 34.7 ms in this run.
- Official single-file pack loaded from the newly rebuilt index; a same-size
  corrupted copy was refused without damaging the valid installation.
- Offline panel reload retained the installed IndexedDB inventory and exact
  lookup; the side-panel lookup after reload returned the expected sources.
  This reload assertion was added to the native test rather than inferred from
  a fresh in-memory read.
- FreeDict original and normalized packs both installed, script variants and
  source labels checked, feedback preserved, corrupt input rejected, removed.
- ECDICT candidate installed through the real side panel, used to annotate the
  fixture, removed and restored. Its seven-term probe coverage is unchanged.
- Four multilingual packs installed independently (102,999 / 226,068 / 97,422
  / 28,744), survived an offline panel reload, returned exact and explicit-form
  worker lookups, then passed preview, density, source-restoration, independent
  removal and checksum-failure preservation. A previous-digest Japanese
  feedback record was honored and cleared cleanly in this run.
- `npm test`: 293 passed, 1 skipped, 0 failed after the pin migration. The
  installed V0.18 coverage regression and the unified-reading bridge fixture
  also passed after the migration.

## Missing or not approved at this gate

- No public package, store release or redistribution is approved; every
  generated full resource remains under ignored local artifacts.
- KRdict native Korean bands, CEFR-J and Octanove grade resources were not
  installed in these runs; they are separate stage 3 independent-grade work.
- No independent linguistic accuracy, human rights sign-off, signed upstream
  archive or real-site acceptance is claimed.
