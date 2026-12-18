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

Source: Chinese Wiktionary contributors, Kaikki / Wiktextract, Tatu Ylonen. Per-dump CC BY-SA/GFDL declaration and redistribution review remain pending. 

## Final observed acceptance (2026-12-18)
Code commit fa7ef4dfdc36d2562baba4bd64d1a030e96f3f48. All four push workflows completed successfully: multilingual corpus/real raw and WXT browsers 50331305595, HUD 50331305593, Beta package 50331305854, original English-Chinese corpus and integration 50331305596. Both raw and WXT tests confirmed the four verified local resources, real offline worker, short CJK selections and all four native page HUD lookups, explicit morphology, checksum corruption rejection retaining existing data, and independent removal. Korean optional grade import, exact-headword match, conflict abstention, no TOPIK inference, and independent grade removal also passed. Last raw/WXT install samples 713–2,772 ms across locale and environment (raw minimum 750 ms); worker lookup samples 5–10 ms for selected exact/form probes; these are CI samples, not physical device or percentile guarantees. No automatic non-English overlay, contextual grade validation, rights clearance, Store publication or deployment.
