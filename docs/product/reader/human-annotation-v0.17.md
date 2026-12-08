# PARENO Reader V0.17 · Independent Human Sense Annotation

**Status:** research implementation, stacked on V0.16. No actual external reviewer recruited, no naturally occurring labeled corpus collected, no physical device acceptance, no release, no deployment.

## Purpose

Collect reviewer judgments for **Reader sense IDs** (not WiC same/different sentence-pair labels) using a local, blind annotation interface. A task can be English or Chinese. Reviewers see only the source passage, word and all senses from an explicitly loaded compatible Reader lexicon. They do **not** see another reviewer's judgments, language-model suggestions, or a gold label.

The workflow is local-first and source-provenance-aware. Browser state exists only in memory; exported reviews contain task IDs, selected sense IDs, optional reviewer notes, a SHA-256 pin of the original task file and an entered reviewer ID. The exported file does **not** copy source passages. Neither interface nor compiler fetches external sources. All sample texts in automated tests are original synthetic examples.

## Run the reviewer UI

From the development branch:

```bash
python3 -m http.server 8767 --bind 127.0.0.1
```

Open `http://127.0.0.1:8767/examples/reader-annotation/` in your browser. This local HTTP origin is preferred to a `file://` URL because ES modules and Web Crypto can be restricted by browser file-origin rules.

**Immediately usable demo:** Load `examples/reader-annotation/demo-lexicon.synthetic.json` as the sense inventory and `examples/reader-annotation/demo-tasks.synthetic.jsonl` as tasks. The four records contain **original English and Chinese synthetic passages with no answers**. They are for UI demonstrations only, not real-language evaluation or product release.

1. The coordinator prepares one compatible Reader lexicon (JSON) and a tasks JSONL file **without labels or model suggestions**.
2. Reviewer A imports both files, enters a declared reviewer ID, reads each passage, chooses one sense or **Abstain**, and exports the completed private review JSON. The page does not store work between refreshes.
3. Reviewer B independently repeats the same steps using the **identical original task bytes**, without viewing Reviewer A's exported file. Do not share the other reviewer's choices during the first pass.
4. The coordinator runs the offline compiler after both files are complete. It **does not** automatically declare that reviewer identities, language competence, annotations or source license claims have been independently verified.
5. Exact agreement between Reviewer A and B becomes an **unverified research label**, and disagreement is excluded from the V0.16 evaluator. The compiler exports a separate list of disputed task IDs plus a third-review task JSONL.
6. A distinct third reviewer can import `adjudication-tasks.jsonl` and submit an independent adjudication review. The compiler records that separately, never overwrites the original two labels, and **never fabricates two-person consensus**.

## Task JSONL schema

Each line:

```json
{
  "id": "synthetic-example-001",
  "datasetId": "original-synthetic-pilot",
  "sourceDocumentId": "original-document-001",
  "language": "zh-Hans",
  "term": "行",
  "context": "我们沿着小路步行。",
  "split": "development",
  "origin": "synthetic",
  "provenance": {
    "sourceUrl": "urn:pareno:original-synthetic",
    "license": "CC0-1.0"
  }
}
```

Allowed `split` values are `development` and `validation`. The coordinator assigns split membership before review, at the **source-document level**, with no passage duplication between splits. The annotation interface refuses task records with `labels`, `goldSenseId`, `answer`, or `modelSuggestion` fields to prevent leakage. Reviewer decisions must use an existing `senseId` from the imported Reader inventory or explicit `null` (abstain).

A task file can contain up to 10,000 tasks / 8 MB. The sense pack must fit the existing Reader single-pack parser. Only the coordinator handles both completed reviews.

## Compile the independent reviews

```bash
node scripts/compile-reader-annotations.mjs \
  --tasks /private/tasks.jsonl \
  --lexicon /private/reader-senses.json \
  --review-a /private/reviewer-A.json \
  --review-b /private/reviewer-B.json \
  --output /private/v017-collation-001
```

The output directory **must not already exist**, preventing accidental overwrite of earlier evidence. Output contains:

- `development.jsonl` and `validation.jsonl`: only records with exact two-reviewer agreement, in the V0.16 evaluator's format.
- `manifest.json`: source-permission metadata, lexicon identity, split metadata and file digests. Rights review remains `unverified`, and `validationFrozen` is always `false`.
- `review-report.json`: task count, agreement rate, separate development/validation counts and explicit caveats.
- `disagreements.json`: disputed IDs and independent original decisions.
- `adjudication-tasks.jsonl`: only the unresolved passages for a separately declared third reviewer. **This file does contain source passages** and is private.

After the third reviewer exports the adjudication file, run the same command with:

```bash
  --adjudicator /private/reviewer-C.json \
  --output /private/v017-collation-with-adjudication
```

A new `adjudication-report.json` records third-party decisions but does **not** put disputed records into agreement-based evaluation exports.

### Verify compatibility with V0.16

```bash
node scripts/evaluate-reader-v016.mjs \
  --manifest /private/v017-collation-001/manifest.json \
  --development /private/v017-collation-001/development.jsonl \
  --validation /private/v017-collation-001/validation.jsonl \
  --lexicon /private/reader-senses.json \
  --output /private/v017-evaluation-smoke \
  --mode smoke
```

The resulting evaluation is **pipeline smoke only**. Synthetic examples and self-declared annotations **cannot** pass a real-language release gate. The coordinator must obtain actual documented rights, independently audit reviewer competence and identity, freeze validation provenance and hashes, meet real-language per-language counts, then separately run `--mode release` with the V0.16 requirements. None of that is automated or claimed here.

## Privacy, ethics and dataset controls

- Never ingest private or identifying book passages without appropriate consent and rights. Manually remove personally identifiable information before task distribution.
- Do not place private tasks, human labels or adjudicator files in the Git repository or public issue comments. Use access-controlled local storage, a documented deletion schedule and limited reviewer access.
- Two reviewer-ID strings do not independently verify two humans. A person could submit both files; real researcher oversight remains required.
- No model-generated labels, unlicensed WiC/USAS examples, or purported authentic CC-CEDICT source snapshots are included.
- Review reports may contain private reviewer IDs and disputed notes; they must remain local.
- Exact string agreement does not establish annotation correctness. Disagreements remain separate and must be explicitly investigated.
- Never tune V0.15 algorithms against the frozen validation set. Only development data should guide changes; independent review can re-freeze validation after protocol changes.

## CI evidence and release gates

`node scripts/test-reader-annotations.mjs` generates original synthetic English and Chinese tasks, deliberately conflicting reviewer results, third-review isolation, SHA-256 mismatch rejections, sense-inventory validation, leakage rejection, non-overwrite protection and a V0.16 smoke round trip. It writes a synthetic-only summary into `reader-captures/v017/annotation-smoke-report.json`.

`node scripts/test-reader-annotation-ui.mjs` exercises actual Chromium reviewer interaction, local file inputs, bilingual senses, abstention, review export, mobile 390px and desktop 1440px layouts, page-error checks and no external network requests. Its screenshots are browser evidence, **not** actual iPhone/macOS screenshots.

**Not accepted:** real annotator collection, authentic rights-cleared English/Chinese datasets, independent reviewer identity checks, adjudication correctness, calibrated contextual confidence, Safari/iOS/macOS physical-device behavior and App Store readiness. All remain separate gates.
