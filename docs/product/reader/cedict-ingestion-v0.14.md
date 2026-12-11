# Reader V0.14 · CC-CEDICT local ingestion (experimental)

**Status:** Development. Stacked on Reader V0.13; no distribution of dictionary corpus, main merge, native app release, or deployment.

## Verified source and licensing boundary

CC-CEDICT is maintained and distributed through MDBG and the CC-CEDICT community under Creative Commons Attribution-ShareAlike 4.0. Download the dictionary **manually in your browser** from its official page. MDBG's website states that automated/scripted access is prohibited. This project does not use an automated MDBG downloader, and CI tests run only on original synthetic rows:

- Official source: https://www.mdbg.net/chinese/dictionary?page=cc-cedict
- Source/editor information: https://cc-cedict.org/editor/editor.php?handler=Download
- License: https://creativecommons.org/licenses/by-sa/4.0/

The PARENO converter retains the source URL, CC-BY-SA-4.0 identifier, attribution to CC-CEDICT community contributors/MDBG, source SHA-256 digest, and an explicit adaptation notice. **Converted packs are adaptations:** redistribution of adapted material requires compliance with attribution, license, and share-alike conditions. This development PR does **not** commit the original dictionary, converted packs, or a packaged dictionary release.

The user-provided source SHA-256 is an **integrity pin for local input**, not an official signed-source authenticity proof. The generated manifest is also unsigned: its per-shard hashes detect accidental or isolated file modification but cannot prove that the pack was derived from an authentic upstream release. Compare the downloaded file's source and provenance independently; no claim of independent source authentication is made.

## How to run locally

Download the official CC-CEDICT **v1** UTF-8 text source or its gzip. For gzip, decompress locally first. Do not point the converter at a ZIP, gzip stream or v2-only file.

```bash
gzip -dc cedict_1_0_ts_utf-8_mdbg.txt.gz > cedict-original.txt
shasum -a 256 cedict-original.txt
node scripts/convert-reader-cedict.mjs \
  cedict-original.txt ./local-cedict-packs YOUR_64_CHARACTER_SHA256 SOURCE_RELEASE_ID
```

The output directory **must not already exist**. The converter refuses overwrites and does not access the network. Output:

- `manifest.json`: source identity, observed source digest, number of skipped lines, total entries, shard file names, sizes and **individual shard SHA-256 checksums**
- `cc-cedict-001.json` through `cc-cedict-NNN.json`: bounded local Reader source packs (no more than 2 MB each, at most 8,000 records per shard)

In Reader, select **Import lexicon JSON pack(s)**, then select **`manifest.json` together with all `cc-cedict-NNN.json` files**. The browser checks matching source metadata, complete 1..N sequence, unique sense IDs, byte sizes and each shard's SHA-256 digest against the supplied manifest before activating the pack. All uploaded files stay in the browser session's memory. The Reader does not transmit source text, save dictionary shards to IndexedDB, or fetch dictionary content remotely. The import limit is 80 files and 80 MB total; full-source compatibility with specific official releases must be validated, not presumed.

## What the converter preserves

- CC-CEDICT v1: traditional form, simplified form, pinyin, and each slash-separated definition
- Both written forms indexed **as supplied**. No simplified/traditional guessing is performed; if both written forms are identical, they are indexed only once.
- Every distinct definition remains a separate **unranked** sense candidate; source row and definition number identify its sense.
- Valid UTF-8 is required. Files larger than 40 MB, malformed archives, unknown variants and grossly malformed sources are refused rather than being passed to the Reader.
- Definition contents are inserted into the page as text, not interpreted as HTML. No code execution.

## Deliberate limitations and acceptance gate

This stage is a licensed **source ingestion pipeline**, not an automatic morphology engine, Chinese segmentation system, sense disambiguator, bilingual pronunciation provider, or certified Chinese-English lexicon release. The current Reader has exact-form **manual lookup**, and may reject source files outside the supported format.

Do not infer a correct meaning just because a definition shares a word with the sentence. Future contextual assistance requires an independently labeled Chinese dataset, calibrated abstention, user override and explicit error evaluation. PR #22 multilingual classifier and its dictionary import experiments remain independent.

Unit test: `node scripts/test-reader-cedict.mjs`. It generates entirely **original synthetic** v1 rows, intentionally exceeds one shard, checks source hashing, source attribution, traditional/simplified exact forms, multiple definitions, incomplete parts, altered digests and overwrite resistance.

Browser regression: `scripts/test-reader-import.mjs` imports complete 2-part synthetic Chinese packs, queries both form variants, rejects missing shards while preserving an already valid pack, and checks absence of persistence after reload. Other EPUB/MOBI/FB2 and reading-location tests remain required.

**Before release:** official source snapshot and license audit, actual full-corpus size/performance measurement, accurate bilingual typography and accessibility, mobile Safari and native device testing, source-specific legal review and UI/UX validation.
