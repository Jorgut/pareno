# Browser V0.18 stage 3 — independent per-language grade evidence

Date: 2026-12-21. Branch: `feat/dictionary-v0.10-unified`. Scope: audit the
explicit, optional lexical-grade evidence already exposed by the browser; do not
convert exam preferences or cross-language comparisons into grade claims.
Machine-readable results are in
[`grade-evidence-v018.json`](grade-evidence-v018.json).

## Outcome

The browser has real, source-backed **headword/POS** evidence for English and
Korean, and does not yet have a license-verified, defensible lexical-grade pack
for Japanese, Russian or Spanish. That limitation is now recorded explicitly
instead of inferred from the `JLPT`, `TOPIK`, `TORFL` or `CEFR / DELE`
preference selectors. The four language preference values remain independent and
still do not activate automatic annotations on their own (verified by the
installed Chromium regression after changing its native-select interaction to
work on macOS).

| Source locale | Preference shown | Actual independent lexical evidence | State |
| --- | --- | --- | --- |
| English | CEFR | CEFR-J 1.6 A1–B2 and Octanove C1/C2 1.0, separate optional headword/POS packs | installed on demand; not sense-specific |
| Korean | TOPIK | KRDict source-native beginner / intermediate / advanced bands | installed on demand; never TOPIK 1–6 |
| Japanese | JLPT | none | preference only; no verified pack integrated |
| Russian | TORFL | none | preference only; no verified pack integrated |
| Spanish | CEFR / DELE | none | preference only; no verified pack integrated |
| Other Latin-script locales | CEFR preference | none | preference only |

## Re-run source audits

- **CEFR-J 1.6**: re-downloaded the pinned official archive; its SHA-256 is
  `c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a`. The
  export again has 7,801 POS/level rows across 6,864 normalized headwords
  (A1 1,166; A2 1,411; B1 2,445; B2 2,779), 362,610 bytes, SHA-256
  `500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9`.
  Imported in the real extension it handled strict A1/B1 selection, corrupt
  replacement refusal, removal, and exact headword/POS evidence. No C1/C2 is
  inferred from this A1–B2 list.
- **Octanove Vocabulary Profile C1/C2 1.0**: the pinned CSV matched
  `18c33a407f2f89f7b8de9671c6d45fe3ea0bce45e7d2d7dcaab48d73e0f7b380`.
  It has 2,136 source rows; two malformed POS rows are quarantined; 2,095
  headword/POS/level rows represent 1,954 headwords (C1 1,110; C2 1,024).
  Combined with the English dictionary (80,969 forms): 5,348 forms have
  consistent evidence, 669 conflict, and 74,952 remain ungraded. Installing
  Octanove in the real extension preserved the dictionary when a corrupt file
  was rejected, respected C1 preference versus unknown words, and removed
  independently.
- **KRDict**: re-audited the pinned 2019-08-02 Korean XML mirror. 54,827 parsed
  entries yielded 11,026 labeled POS records (beginner 1,940; intermediate
  3,982; advanced 5,104). There are 10,022 exact headwords, 9,739 consistent,
  283 conflicting and 40,921 eligible ungraded identity records; one malformed
  XML record was quarantined. Candidate payload is 1,052,283 bytes, SHA-256
  `af4c9ac96fddd4e4c4ff55bcca0169e518522827429b2c385b807781c1252137`.
  The real extension test confirmed source-band thresholding, unknown/conflict
  abstention, independent removal/reinstallation, and that a saved TOPIK 1–6
  preference is retained without assigning TOPIK to any lexical record.
- **Japanese**: the [JLPT FAQ](https://www.jlpt.jp/sp/e/faq/) states no official
  post-2010 vocabulary/kanji/grammar list is published. OpenJLPT is a promising
  CC BY-SA 4.0 community dataset, but it is an approximation, not an official
  JLPT list, and no pin/license/quality audit or installed-pack test was done
  in this stage; it is not integrated or claimed as evidence.
- **Russian**: no license-verified TORFL lexical-minimum corpus is present;
  the [HSE TORFL overview](https://preparatory.hse.ru/en/torfl) describes the
  exam levels, not a redistributable word list.
- **Spanish**: [ELELex](https://cental.uclouvain.be/cefrlex/elelex/download/)
  is CC BY-NC-SA 4.0 and was already excluded from a commercial pack; no
  licensed lexical DELE/CEFR source was newly acquired.

## Verification and boundaries

The installed-extension tests used Chrome for Testing 159.0.8154.112
(headless new mode on macOS) with actual grade files: English CEFR-J/Octanove
in the unified bilingual test, and KRDict in the multilingual test. The
page-language test was adjusted for macOS native `<select>` typeahead (native
arrow keys do not change a closed select there) and passed the independent
JLPT/TOPIK/TORFL/CEFR-DELE preference checks. `npm test` passed 293 with 1
skipped; the reading-support test passed against the real CEFR-J export and
80,969-form index. These are source/policy and installed-import checks, not
independent human lexical accuracy or learner proficiency measurement.

No new raw grade payload was committed, no automatic download or linkage was
added, and no Japanese/Russian/Spanish grade was fabricated. The ungraded and
conflicting entries stay unknown; preference labels never become grades.
