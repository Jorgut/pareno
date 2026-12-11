# Reader local multilingual lexicon adapter V0.13 (experimental)

**Scope:** independent Draft PR stacked on Reader V0.12 PR #25. Does not merge experimental PARENO multilingual engine PR #22 or modify the English OEWN dictionary. No production rollout.

## User-controlled import

The Reader supports optional local JSON lexicon packs (up to **2 MB of UTF-8 input**, 10,000 entries). Packs remain **in memory only**, are unloaded on refresh, and are never uploaded or shared with an AI provider. There is no local persistence, sync or background fetch.

Required shape:

```json
{
  "schemaVersion": 1,
  "source": {
    "id": "example-original",
    "version": "1.0",
    "license": "CC-BY-4.0",
    "attribution": "Original test material",
    "sourceLanguage": "zh-Hans",
    "supportLanguage": "en"
  },
  "entries": [
    {"form": "设计", "senseId": "noun", "definition": "The planning of form and function.", "pos": "noun", "reading": "shè jì"},
    {"form": "设计", "senseId": "verb", "definition": "To plan the form or function of something.", "pos": "verb"}
  ]
}
```

The example is **original illustrative test data**, not a CC-CEDICT or JMdict redistribution or a complete vocabulary. Importing a source requires the user to have permission to use it. Metadata is displayed, but the adapter cannot independently establish copyright ownership or the validity of a source license.

## Acceptance rules

- `reader-lexicon.js` validates input length, schema, source metadata, BCP 47 tags, bounded sense IDs, entries and definitions. Duplicate form-plus-sense records are rejected.
- Exact NFC form lookup only. Chinese simplified/traditional conversion, tokenization, lemmatization, stemming, contextual ranking and automatic bilingual annotation are **not** implemented here.
- Multiple meanings are presented separately, **unranked**, with source name, license and sense identifier. Original publication text and reading locators are unchanged. No automatic first-sense choice.
- User-imported content is inserted as DOM **textContent**, not HTML. A malformed replacement pack is rejected without discarding the currently loaded valid pack.
- The existing English OEWN worker continues to provide its prior functionality. A local pack may supply an explicit match for another script or language before English lookup is attempted.
- This is a limited bridge, **not** full Reader integration of PR #22's uncalibrated language classifier, approved CC-CEDICT/JMdict corpus, statistics or language-model morphology.

## Tests

`node scripts/test-reader-lexicon.mjs` covers metadata, exact lookup, distinct senses, alternate orthographies, malformed input and duplicate IDs. The full Reader browser acceptance tests import an original synthetic Chinese pack, query from a local Chinese TXT selection, verify multiple senses, reject invalid JSON without data loss, and confirm no persistence after reload. All existing ebook import/reading-continuity tests remain required.

**Release gates:** explicit source license provenance checks, corpus validation and sense-level benchmarks, real Chinese/Japanese text-selection testing, Safari/iOS device accessibility, UI design review, and full CI acceptance. Keep the PR Draft until completed.
