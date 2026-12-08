# PARENO Reader V0.16 · Real-Language Evaluation Gate

**Status:** Evaluation infrastructure on a Draft PR, stacked on Reader V0.15. **No real-world WSD acceptance claim, no main merge, app release, or deployment.**

## What this stage tests

Reader V0.15 displays source-provided context cues for a selected word and **abstains** when cues are absent or conflicting. It does **not** automatically choose a meaning for the user. V0.16 evaluates the *sense evidence suggestion* against independently annotated sense IDs; it is not a benchmark of automatic end-user decisions or a pretrained language model.

The independent evaluator lives at `scripts/evaluate-reader-v016.mjs`, with read-only inputs:

```bash
node scripts/evaluate-reader-v016.mjs \
  --manifest /path/to/dataset-manifest.json \
  --development /path/to/development.jsonl \
  --validation /path/to/frozen-validation.jsonl \
  --lexicon /path/to/compatible-lexicon.json \
  --output /path/to/qa-report-directory \
  --mode release
```

All inputs remain local. No external downloads, AI inference, training, or storage of raw source passages in the results. The output `report.json` contains per-case IDs, chosen sense-ID evidence, gold labels, metric breakdown, and SHA-256 digests of the input files. Its rights assertions are **self-attested** and not proof of legal ownership or independent reviewer identity.

For a structural smoke test, use `node scripts/test-reader-real-eval.mjs`. It exercises **synthetic** examples, demonstrates that synthetic datasets are refused as release evidence, and rejects source-document leakage, reviewer disagreement, and labels absent from the lexicon. Its report appears at `reader-captures/v016/smoke-report.json`, with **pipeline-smoke-only** status.

## Input contract

Manifest: `schemaVersion:1`, `datasetId`, `origin` (`natural` or `synthetic`), `license`, `attribution`, `sourceUrl`, `rightsReview`, `lexiconId`, `lexiconVersion`, `requiredLanguages`, `minCasesPerLanguage`, `validationFrozen`. Release also requires `developmentSha256`, `validationSha256`, `lexiconSha256`.

Each line of the development and validation JSONL files must include `id`, `sourceDocumentId`, BCP-47-like `language` matching the manifest, `term`, `context`, `origin`, `goldSenseId` (or `null` when genuinely unresolvable), `labels` with two different reviewer IDs and matching sense labels, and `provenance` containing `sourceUrl`, `license`, with release-only `rightsReview` and `annotationReview`.

Example structure, **synthetic only**:

```json
{
  "id": "original-synthetic-001",
  "sourceDocumentId": "independent-original-test-text-001",
  "language": "en",
  "term": "bank",
  "context": "The bank approved my loan after checking my account.",
  "origin": "synthetic",
  "goldSenseId": "finance",
  "labels": [
    {"reviewer": "synthetic-label-A", "senseId": "finance"},
    {"reviewer": "synthetic-label-B", "senseId": "finance"}
  ],
  "provenance": {"sourceUrl": "urn:pareno:original-synthetic", "license": "CC0-1.0"}
}
```

The held-out set must be source-document-disjoint from the development set. Matching contexts and case IDs across splits are rejected. Both reviewers must agree before the data can be used; disagreement requires upstream adjudication **outside** the evaluator and a new reviewed file. Do not use the frozen set to revise V0.15 cue rules or thresholds.

## Fixed release gates

Release mode requires all of:

1. `origin: natural` and explicit, documented `approved-for-commercial-evaluation` rights review; only CC0-1.0, CC-BY-4.0 or PDM-1.0 are accepted by this conservative automated gate. This is **not** a legal opinion. Per-passage provenance requires an HTTPS source URL, license and stated independent annotation review.
2. At least two target languages, each with **100 or more frozen, independently reviewed examples**. V0.15 is English/Chinese-oriented, but choosing actual target languages needs product validation.
3. SHA-256 of development, frozen validation and sense-inventory pack match the manifest.
4. For **every** target language, 50% or greater *evidence coverage*, 95% or greater *precision among answered cases*, and **zero proposed senses when gold is genuinely ambiguous**.
5. No split-document reuse, matching paragraph reuse, mismatched sense IDs, missing annotated provenance, or incompatible lexicon inventory.

These thresholds are **provisional acceptance-policy targets**, not empirically calibrated decision thresholds. A passing result does not automatically satisfy privacy, license, device or linguistic-quality acceptance. Source rights, annotation independence and the official meaning inventory require independent audit beyond metadata. No metric has been established from a real annotated multilingual corpus yet.

## Dataset research and licensing matrix

| Candidate | Language coverage | Benchmark task | Verified rights consideration | Decision |
|---|---|---|---|---|
| English WiC | English | Paired same/different sense | CC BY-NC 4.0 according to official site | Research-only candidate, **do not bundle commercially** |
| MCL-WiC / SemEval-2021 Task 2 | English, Chinese, Arabic, French, Russian | Paired same/different sense | Official project states CC BY-NC 4.0 | Research-only candidate, **do not bundle commercially** |
| XL-WiC | 12 languages including Chinese and Japanese | Paired same/different sense | Rights for each downloaded file need additional check | Do not ingest until license verified |
| USAS-WSD | English, Chinese, Finnish, Welsh | Token labels tied to USAS sense inventory | Official dataset card states CC BY-NC-SA 4.0 | Research-only candidate, **do not bundle commercially** |
| SweWiC 2.0 | Swedish | Paired same/different sense | Resource card lists CC BY 4.0 for dev/test | Different language and task, unsuitable as direct PARENO sense-ID ground truth |

Official sources: https://pilehvar.github.io/wic/ ; https://github.com/SapienzaNLP/mcl-wic ; https://pilehvar.github.io/xlwic/ ; https://huggingface.co/datasets/ucrelnlp/USAS-WSD ; https://spraakbanken.gu.se/en/resources/swewic

**Critical mismatch:** WiC, XL-WiC, and MCL-WiC contain binary *same-sense versus different-sense* labels across sentence pairs. Reader V0.15 requires a **specific sense ID from its imported local lexicon**. They cannot be converted to Reader label IDs or used as if they scored Reader disambiguation without an independent, legally reviewed label-alignment process. The new evaluator intentionally rejects unknown lexicon sense IDs.

## Separate native-device acceptance

No physical-device work can be certified from headless GitHub CI. Complete a device-specific evidence sheet before release:

| Device / host | Required checks | Status |
|---|---|---|
| macOS Safari, macOS Reader host | Real EPUB/TXT import, system VoiceOver, keyboard selection, word sense drawer, local storage recovery | Not performed |
| iPhone Safari / native container | Touch text selection, small-screen dictionary panel, reading anchor restoration, VoiceOver, local pronunciation availability | Not performed |
| iPad Safari / native container | Portrait/landscape layout, external keyboard, touch pencil selection, split view and VoiceOver | Not performed |
| Offline/network-denied | Imported book and optional session lexicon load without requests, privacy and persistence policy | CI browser covers local use only, not native |
| Licensed complete dictionary | Actual officially licensed corpus, separate source digest, memory/time footprint and source attribution review | Not performed |

Record OS version, host version, device model, screen recording/screenshot hash, actual outcomes and failed cases for each run. Simulated browser widths and Swift builds do **not** count as physical-device results.

## What is next

Obtain rights-cleared, independently labeled **Reader sense-ID** data, not merely WiC pairwise labels; freeze source-document-disjoint validation sets; verify multilingual scripts and annotations; then run the release evaluator. Repair failures on a development set without tuning against frozen validation. After independent licensing and native-device evidence, assess release readiness.

The Reader V0.16 workflow keeps PR #22's multilingual classifier independent. No bundled licensed dataset, no background fetching, no claimed calibrated semantic confidence, and no deployment.
