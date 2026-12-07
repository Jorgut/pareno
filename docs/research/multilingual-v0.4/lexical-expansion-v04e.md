# PARENO V0.4e lexical expansion and language pack infrastructure
Research candidate, separate branch stacked on V0.4d. No production deployment, no source redistribution, no merge.

## Verified prior evidence
V0.4d 47791470637 passed full English actual import (24,689,369 shard bytes, 131,798 forms), offline lookup (33–87 ms render time in Chromium CI), repair and removal. 47791803743 passed 30 non-English starter locale/channel checks. These are browser CI results, not physical-device performance.

## Complete language resources (observed)
V0.4e real builds 47794380621 and 47794480277. Fixed manifest hashes in full-pack-registry-v04e.mjs.
| Locale | Exact NFC forms | Form/sense links | Shard bytes | Shards |
| --- | ---: | ---: | ---: | ---: |
| en | 131798 | 196425 | 26850008 | 28 |
| zh-Hans | 121450 | 125215 | 23155098 | 24 |
| zh-Hant | 122635 | 125215 | 23165381 | 24 |
| ja | 466838 | 594487 | 81220387 | 83 |
| es | 775381 | 878803 | 141109136 | 143 |
| fr | 391262 | 460515 | 72906418 | 74 |
| de | 353019 | 634004 | 106648814 | 108 |
| ru | 428203 | 492633 | 92767072 | 94 |
| ko | 79224 | 145515 | 33092287 | 35 |
| ar | 75797 | 145203 | 16558752 | 17 |
| he | 14395 | 23918 | 3596810 | 4 |
| Sum across locale variants | 2960002 | 3821933 | 621070163 | 634 |

Counts are per-locale exact forms and form/sense links, not independent lemmas or accuracy. English/Japanese use frozen originals. Chinese uses separate CC-CEDICT historical candidate (2026-10-07 archive pin 00e6c188df0056c42c0448386d0b4f532aa805d9fdd87aef139f72b421ace2f4) and does not replace previous baseline. Korean and Arabic include supplemental source records with distinct identities; Arabic translation equivalents remain labeled as such. Largest shard 999913 bytes. All source archives, SQLite and generated packs stay out of Git.

UTF-8 ordered range shards preserve normalized exact forms and source sense IDs. Browser verifies complete manifest plus every shard before atomic install; lookup reads and hashes a single range shard. Separate locale stores; source and pack identity preserved. Status means manifest installed, not permanent storage or all shards intact. Existing V0.4d starter and full English v1 retained. Browser displays first 100 candidates if more, full inventory retained. Offline shell v5 includes new code only.

Initial actual full-pack browser acceptance 47794948215 passed English, Japanese and Chinese across all three channels. Later expanded repair test exposed a reversed generation condition in UI error handling (47795968254); fixed in 4e22b83. Latest run 47796411993: standard English, Japanese and Chinese jobs passed, including all 12 locale/channel checks, explicit single-shard repair, feedback preservation, independent removal and English starter/cache-v5 regression. English 230 ms import and 75–91 ms lookup/render; Chinese 225/232 ms import and 68–105 ms lookup/render; Japanese 849 ms import and 78–93 ms lookup/render. CI Chromium runner only. Actual repair: English required 989630 bytes, reused 25860378; simplified Chinese required 989331, reused 22165767; Japanese required 987499, reused 80232888. Corpus job remains in progress at handoff; no claim for seven remaining full-pack browser/frequency checks. Single-shard repair reuses byte-verified existing shards, validates supplied files, and atomically commits target inventory. Current registry only contains one version per locale; cross-version incremental updates remain unvalidated.

## Frequency and grading
wordfreq 3.1.1 code Apache 2.0, data CC BY-SA 4.0, Robyn Speer and source credits: https://github.com/rspeer/wordfreq/blob/master/NOTICE.md. Real English 47794352197 matched 50,000 inventory forms; exact matched rank is not overall population frequency rank, lemma rank, proficiency or CEFR.
47795118830 passed study list builds: 5000 forms (3575 exact CEFR-J grade records by form), 20000 (6078), 50000 (6336); list bytes 396571, 1314127, 3053262. CEFR-J 1.6 headword/POS grades preserve all exact source levels and ungraded items. Official terms https://www.cefr-j.org/download.html. No inferred C1/C2 or non-English grade. Separate study list IndexedDB keyed by term, explicit import/remove. Initial browser test 47795717161 had incorrect nested locator; repaired 4dde9bc. Latest run 47796368066 passed all three tiers, disconnected Reader/Writer/Conversation lookup, checksum rejection, ungraded preservation and removal; zero lexical API requests. Chinese and Japanese frequency assessment still pending. No frequency-tier standalone definitions subset yet: lists augment complete dictionary.

## Professional vocabulary
Real deterministic source topic extraction 47795305677 passed. WordNet domain_topic/has_domain_topic relation documentation https://globalwordnet.github.io/gwadoc/index.en.html. Candidate senses by domain (overlap possible): architecture/urban 88, interior/landscape 3, HCI/UX 100, software/AI 373, business/finance 166, academic 463, law/medicine 1043. These are source-linked candidates, NOT reviewed terminology, not translated glosses or professional learning levels. Results are sparse for architecture/interior/HCI; further domain-specific licensed sources and independent expert review required. Preserve existing 50 editorial drafts. Proposed 27000 professional terms are targets, not achieved count.

## Reproduction
Python 3.12, existing local runtime setup. Build pinned OEWN/JMdict or full corpus plus KRDict/FreeDict per prior guides, then `python scripts/lexical-v04e-pack.py --locale en` (or chosen supported locale). Chinese candidate uses `python scripts/lexical-v04e-chinese.py`, separate archive/index. Complete manifests/shards live in artifacts/lexical-v04d/v04e/<locale>/, no public payloads. In shared panel, select complete language dictionary, import all generated JSON files from that locale folder. Cache lab shell explicitly then disconnect. For repair, select approved manifest, check reusable shards, select manifest plus required shard files, apply verified shard repair. No network download of packs in UI.
English study lists: install wordfreq==3.1.1, build OEWN and pinned CEFR-J, run lexical-v04e-frequency.py --locale en then lexical-v04e-study-lists.py. Import en-study-5000.json / 20000 / 50000 explicitly; lists do not contain definitions. Professional candidates: build OEWN then run lexical-v04e-professional.py; generated candidate data for private reviewer use only.

## Gates not passed
Seven-language full-pack browser/frequency regression remains in progress; standard full-pack/repair and English study-list regressions passed; independent language quality, physical device install/storage/latency/audio, third-party host tests, native mobile packaging, multilingual grade standards, broader professional corpora and review, genuine cross-version update and rights clearance are open. No automatic release. Source metadata and hashes validate research inputs, not independent human correctness or production security.
