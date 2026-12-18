# Browser V0.11: direct multilingual Chinese-gloss research
The pinned Chinese Wiktionary Kaikki snapshot from the existing English audit is reused without any archive or license change. Corpus run 50247671020, job 154975112779: two independent extractions of the same SHA-256 verified archive produced identical reports. Only aggregate audit metadata was uploaded. No dictionary data committed or distributed.

| Locale | Exact forms with Han-bearing Chinese-edition candidate glosses | Form/sense links | Surfaces with explicit form-of link | Bytes |
|---|---:|---:|---:|---:|
| ja | 102999 | 133284 | 2295 | 27549266 |
| ko | 226068 | 235426 | 207 | 53398152 |
| ru | 97422 | 122070 | 64233 | 32108282 |
| es | 28744 | 34716 | 240734 | 18306729 |

The 455,233 exact forms are not unique lemmas, verified translations, or grade coverage. Four of five authored headword probes per language had direct matches; this is not an accuracy estimate. Original Chinese glossary scripts are not normalized, and Han-bearing text is not independent proof of Chinese translation quality. Form-of candidates are distinct from direct glosses and can refer to missing or ambiguous lemmas. No guessed stemming.

Reproduction: run `python scripts/dictionary-v011-multilingual-zh.py` from repository root. If the rolling catalog has changed, supply the identical already-verified archive using `--archive PATH`; never substitute a new version without audit. Generated files in artifacts/dictionary-v011/multilingual-zh remain local. In Resources, choose the language and matching JSON. The implementation checks byte count/hash against observed pins and atomically replaces the language's local data; each language is independently removable. The page HUD's Look up selection action accepts up to 256 characters, exact phrase first, then bounded Intl.Segmenter candidates. It uses the local extension worker, no page-wide upload, no translation API. No automatic non-English vocabulary overlays or level filtering. Chinese mixed-script candidate results are always labeled. Language-framework settings stay independent; all these dictionary grades are unknown. No new permissions, release, license clearance, macOS physical tests, or production deployment.

Source: Chinese Wiktionary contributors, Kaikki / Wiktextract, Tatu Ylonen. Per-dump CC BY-SA/GFDL declaration and redistribution review remain pending. Genuine browser integration tests have been added for raw and WXT; check actual run conclusions before claiming acceptance.
