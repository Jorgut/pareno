# Observed benchmark / 实测结果
Date 2026-12-06. [CI run 47640572066](https://github.com/Jorgut/pareno/actions/runs/47640572066), source commit 24c316bd0a56d6b9b6c063c332c76d17e93eb631. Benchmark job completed successfully. Machine-readable aggregate copied from BENCHMARK_RESULT log; no raw corpus redistributed. 14 x 102 = 1428 unique examples, two engine passes over the same examples. 1122 in-scope, 306 open-set rejection examples. For open-set rows correct abstention counts as accuracy, not language classification.
| FLORES code | n | Heuristic accuracy | franc adapter accuracy | franc correct label | wrong label | abstained |
|---|---:|---:|---:|---:|---:|---:|
| eng_Latn | 102 | 84.3% | 36.3% | 37 | 0 | 65 |
| spa_Latn | 102 | 93.1% | 53.9% | 55 | 0 | 47 |
| fra_Latn | 102 | 58.8% | 97.1% | 99 | 0 | 3 |
| deu_Latn | 102 | 77.5% | 91.2% | 93 | 0 | 9 |
| rus_Cyrl | 102 | 39.2% | 61.8% | 63 | 0 | 39 |
| jpn_Jpan | 102 | 87.3% | 100.0% | 102 | 0 | 0 |
| kor_Hang | 102 | 85.3% | 100.0% | 102 | 0 | 0 |
| arb_Arab | 102 | 73.5% | 100.0% | 102 | 0 | 0 |
| heb_Hebr | 102 | 44.1% | 100.0% | 102 | 0 | 0 |
| zho_Hans | 102 | 14.7% | 14.7% | 15 | 0 | 87 |
| zho_Hant | 102 | 12.7% | 12.7% | 13 | 0 | 89 |
| ukr_Cyrl | 102 | 100.0% | 100.0% | 0 | 0 | 102 |
| pes_Arab | 102 | 100.0% | 100.0% | 0 | 0 | 102 |
| por_Latn | 102 | 83.3% | 100.0% | 0 | 0 | 102 |

In-scope: heuristic 684/1122 = 60.96%, one wrong, 437 abstentions. franc adapter 783/1122 = 69.79%, zero wrong, 339 abstentions in this specific run. No confidence calibration; do not generalize zero errors. 306/306 open-set samples abstained by franc; heuristic Portuguese falsely labelled 17/102. Chinese script guard blocks most examples. English and Spanish coverage deteriorate. Do not make franc default. Next: compare hybrid and script disambiguation on development split; lock settings; evaluate a separate held-out corpus, length bins and natural code-switching, confidence/coverage tradeoff. No tuning on this reported devtest sample.
## Mixed spans
- eng_Latn+zho_Hans: 22.4% (742/3318 UTF-16 units)
- rus_Cyrl+eng_Latn: 35.9% (1796/5007 UTF-16 units)
- arb_Arab+heb_Hebr: 98.5% (4102/4165 UTF-16 units)
- jpn_Jpan+eng_Latn: 45.1% (1577/3498 UTF-16 units)
- eng_Latn+fra_Latn: 63.1% (3264/5175 UTF-16 units)
## Actual resource imports
- cc-cedict: 125552 parsed entries/sense rows, 198888 indexed forms, 1 known-form match; parsed; uncompressed SHA-256 cbc9a934f50228ddf25648e44ba689195369cb209b46175de27aa1b5cab9dbc8
- jmdict-eng: 254738 parsed entries/sense rows, 466838 indexed forms, 1 known-form match; parsed; uncompressed SHA-256 a075f476a96685aa0062d45d0f971fdbbd481121c26ad1c27d8de5f51e1c2672
MIT version and full license-text build gate passed for four packages. FLORES and dictionary archive hashes recorded in aggregate JSON. CC-CEDICT current snapshot is mutable; re-run may differ. JMdict release fixed. No runtime download or raw dictionary committed. Parsed counts do not establish sense accuracy, morphology, mobile memory use or commercial distribution readiness.
## 中文结论
franc 实验方案较本地规则整体覆盖提高，但英语、西语及简繁中文不能达标，不切换默认引擎。两个真实词典解析和索引成功；词形变化、自动词义消歧、真机语音和第三方用户试验未验收。当前只证明上述固定 CI 条件下的执行结果。保留现有产品与独立 PR。
