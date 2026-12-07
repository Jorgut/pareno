# V0.4d supplemental Korean and Arabic coverage

## Observed 11-locale baseline
Runs 47751042549 and 47751076104 both passed. Fixed probe counts: en 18 (bank), zh-Hans 1 (电脑), zh-Hant 1 (電腦), ja 1 (日本), es 3 (casa), fr 4 (maison), de 4 (Haus), ru 5 (дом), ko 1 (학교), ar 9 (كتاب), he 7 (ספר). All 33 product-page checks and all 11 unknown-query checks passed. Fixed smoke probes are not a coverage estimate or accuracy benchmark.

## Source review and integration decision
- Korean Basic Dictionary: https://krdict.korean.go.kr/eng/kboardPolicy/copyRightTermsInfo confirms attribution/share-alike text terms and separate multimedia conditions. Archived XML mirror https://github.com/spellcheck-ko/korean-dict-nikl-krdict at e7249562dca526461a347eb2cc5a2e67a17c4488 identifies CC BY-SA 2.0 KR and a 2019-08-02 creation date. Eleven XML Git blobs pinned. This is an historical learner dictionary, not the latest official snapshot. Only English Equivalent definition/lemma and sense ID are extracted. No audio, multimedia URLs or example sentences.
- Arabic-English FreeDict: https://github.com/freedict/fd-dictionaries at 5bdceeac8d0dba3298c1bebe734f60d54dad30f7, ara-eng/ara-eng.tei, blob c58534ff3b79b4db433ce10f519ccc1c0990f49a. TEI header edition 0.6.3, 52996 declared headwords, GPL-2.0-or-later, Arabeyes.org and FreeDict contributors. English translation equivalents are labeled translations, not original definitions. Exact spelling only, no Arabic diacritic stripping or automatic root inference.
- Research import only; distribution review is still required for both sources. No raw or derived dictionary data committed or uploaded. The CI reports counts, source digests and smoke query counts only. Do not combine the licenses or claim that totals across sources are distinct vocabulary.
- Importer scripts/lexical-v04d-supplement.py and workflow multilingual-supplement-v04d.yml. New-source CI results not yet observed at authoring. Unique coverage gain needs a same-run comparison with the pinned baseline; if baseline is absent, newExactForms is not reported. The supplemental database is not yet connected to the product bridge.
- The Arabic missing-definition gap cannot be assumed fixed by translation equivalents; independent bilingual review and a separately sourced coverage set remain necessary.

Keep PR #23 draft, no merge, no deploy.
