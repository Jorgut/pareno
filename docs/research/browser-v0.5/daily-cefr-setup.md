# Local grade evidence
CEFR-J Wordlist V1.6: Yukio Tono, Tokyo University of Foreign Studies. Retrieved from https://cefr-j.org/download_eng.html on 11/12/2026. The resources page permits research and commercial use with attribution, but the official contact page requires prior permission for commercial use. Retain citation and obtain written clarification before distribution or commercialization. This increment deliberately uses local research import rather than bundling data. Run the existing pinned grading intake and export from this branch checkout:

```sh
python3 -m pip install openpyxl==3.1.5
python3 scripts/lexical-v04d-grading.py --source cefr
python3 scripts/export-cefr-daily-v052.py
```

Import `artifacts/lexical-v04d/cefr-daily-v052.json` in the CEFR-J reading levels section. Expected digest 500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9, bytes 362610. 7801 rows / 6864 normalized headwords observed in run 48733284736. Conflicting grades abstain; exact headword only, no POS/sense disambiguation; domain terms treated independently as unknown, known feedback wins. Unknown terms not inferred C1/C2. No automatic proficiency assessment. PR #24 was merged independently; new branch from main 6320664, no merge performed by this increment. Issue #33 remains open. New tests pending.
