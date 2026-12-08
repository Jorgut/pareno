# PARENO Reader V0.18 · Rights-Gated English/Chinese Corpus Intake

**Stage:** developer-only, offline local ingestion. **No independently licensed natural corpus is committed, scraped, purchased, collected from users, annotated, frozen, or certified by this PR.** The implementation prepares *candidate excerpts* for V0.17 blind double review and V0.16 independent language validation. Its automated tests use original synthetic English/Chinese content only.

## Why this gate exists

Reader cannot claim real-world word-sense accuracy from the 20 synthetic examples in V0.15, nor from WiC-style sentence-pair similarity labels. Real Reader evaluation needs meaning identifiers from the **same sense inventory** that the product uses, naturally occurring passages with documented rights, independent reviewers and fully separate source-document validation sets.

The corpus collector is intentionally **manual-source only**. It never downloads, crawls, translates, scrapes, or derives passage text from URLs. Passing schema validation **does not** establish authenticity, copyright status, consent or the independence of a rights reviewer.

## Source candidate register (do not ingest automatically)

| Source | Verified public terms | Project action |
|---|---|---|
| Project Gutenberg | Most items are US public domain or permission-based; the official site warns users outside the US to verify local copyright status, and separately regulates Gutenberg branding | Conditional, work-by-work and jurisdiction-by-jurisdiction review only. **No auto approval** |
| Tatoeba | Default sentence contribution license is CC BY 2.0 France, with author attribution required; some contributors offer CC0 | Per-sentence legal review required. **Default CC BY 2.0 FR is not on the conservative V0.18 allowlist** |
| English Wikisource / Wikisource | Some individual items are public domain, other site material is under CC BY-SA 4.0; per-work terms differ | Source-level evidence necessary; **not approved by default** |
| Publication with explicit CC0-1.0, CC-BY-4.0 or PDM-1.0 | The license is a candidate, not proof a given webpage or quotation is correctly licensed | Manually confirm this particular work, author, derivative restrictions, country, notices and appropriate reuse rights |

Primary rights pages reviewed 2026-12-08:

- https://www.gutenberg.org/policy/terms_of_use
- https://www.gutenberg.org/policy/license.html
- https://tatoeba.org/en/terms_of_use
- https://en.wiki.tatoeba.org/articles/show/cc0-contributions
- https://en.wikisource.org/wiki/Wikisource:Reusing_Wikisource_content

Do not infer that an open webpage is a licensed evaluation dataset. Never commit bulk source passages or private reviewer output to the repo. Seek permission when rights, jurisdiction, or privacy are uncertain.

### Higher-priority source-policy leads

A separately maintained, text-free source candidate register now records four named sources for article-level rights review: **PLOS** and **Journal of Donghua University (English Edition)** for English, and **《海南大学学报（自然科学版中英文）》** plus **《创新与发展学报》** for Chinese. Their sites state CC BY 4.0 policies for some or all recent publications; publication dates, legal provenance and third-party materials still need **per-article verification**.

See `docs/product/reader/real-corpus-source-candidates-v0.18.json`. Every entry remains `actualArticleStatus: not-selected`, with zero corpus passages or human annotations collected by this branch.

Official policy links: https://journals.plos.org/plosone/s/licenses-and-copyright ; https://dhdy.cbpt.cnki.net/portal/journal/portal/client/news/8edb69a96fa512075abff0d698ee469a ; https://nshu.hainanu.edu.cn/open-access-and-copyright ; https://journal.apsiri.com/JID/zh_Hans/OpenAccess/index .

## Input format

Each line is an individual selected passage with one exact UTF-16 text span. Keep **source documents** separate from passages so assignments cannot leak between development and validation.

```json
{
  "id": "candidate-001",
  "datasetId": "rights-reviewed-corpus-proposal",
  "sourceDocumentId": "publisher-work-001",
  "language": "en",
  "term": "bank",
  "termStart": 4,
  "context": "The bank reviewed the account request.",
  "origin": "synthetic",
  "provenance": {
    "sourceUrl": "https://publisher.example.org/article-001",
    "rightsEvidenceUrl": "https://publisher.example.org/licenses",
    "author": "Attributed author",
    "attribution": "Author, work title, source and edition",
    "license": "CC-BY-4.0",
    "rightsReviewerId": "research-rights-reviewer",
    "rightsReview": "self-attested-commercial-evaluation",
    "personalDataReview": "manually-screened",
    "reviewedAt": "2026-12-08",
    "collectedAt": "2026-12-08"
  }
}
```

This example is **an original synthetic schema illustration**, not a real passage and not an instruction to copy a named publisher. Replace `origin: synthetic` with `origin: natural` only for independently verified, naturally occurring excerpts. A selected term's `termStart` must match its exact UTF-16 character offset in `context`. Multiple word occurrences require the collector to choose an explicit occurrence. The form must exist in the compatible Reader sense inventory.

Current source languages: `en`, `zh-Hans`, `zh-Hant`. Maximum 5,000 candidate passages and 8 MB per local input, with a maximum 4,000 characters per excerpt. **CC0-1.0, CC-BY-4.0, PDM-1.0** are the intentionally narrow provisional allowlist. Works under CC BY-SA, CC BY-NC, CC BY 2.0 France, unclear jurisdictional public-domain status or contract restrictions require a separate reviewed intake policy, not a guessed license relabel.

Simple regex tripwires reject apparent email addresses, some phone numbers, US social-security-number patterns and 18-character Chinese resident ID numbers. This is **not comprehensive personal-data detection**. The intake process still requires manual consent, personal-data minimization and removal of identifiers.

## Run local intake

Use only an authorized local corpus inventory you have already collected and documented. No real works are bundled.

```bash
node scripts/intake-reader-corpus.mjs \
  --candidates /private/source-candidates.jsonl \
  --lexicon /private/reader-compatible-lexicon.json \
  --output /private/pareno-v018-intake-001 \
  --split-seed rights-approved-split-2026-01 \
  --mode intake
```

`--mode intake` explicitly refuses input marked synthetic. **It does not verify that an item labeled natural was written by a real author.** The source rights evidence and reviewer identity are *self-declared* until independent audit.

`--mode smoke` is restricted to local test runs, including synthetic data.

The output directory **must not already exist**. The tool creates:

- `blind-tasks.jsonl`: private rights-attributed excerpts without ground-truth labels, in V0.17 reviewer-compatible format.
- `intake-report.json`: metadata, input and inventory SHA-256 digests, source-document split fingerprints, counts per language, acceptance limitations, no raw passage text.
- `TASKS_ARE_PRIVATE.txt`: reminder that the raw annotation tasks contain quotations and require restricted access.

The deterministic 25% validation allocation occurs at the **source-document level** within each language, never at the sentence level. Requires at least two distinct source documents per language. All passages from the same source document belong to the same split. The collector also canonicalizes article URLs (removing common tracking parameters) and rejects multiple document IDs for the same canonical publication URL. Different legitimate URLs pointing to the same source may still require independent manual deduplication. This is a *preliminary*, documented split, **not a frozen validation set**. Once human annotations and rights reviews are complete, document the final holdout, freeze hashes and enforce V0.16 release gates independently. Do not tune lexical rules against validation passages.

## Handoff to V0.17 and V0.16

1. Rights coordinator independently reviews every source and may reject it. Do not forward tasks until this review is complete.
2. Give **identical** `blind-tasks.jsonl` plus compatible sense inventory to independent first-pass reviewers A/B using `examples/reader-annotation/`.
3. Compile and audit reviewers with `scripts/compile-reader-annotations.mjs`, preserving disagreements and separate third-review evidence.
4. V0.17 export defaults to `rightsReview: unverified`, `validationFrozen: false`; it cannot be used to declare release readiness.
5. Once reviewer independence, legal permissions, genuine natural language and dataset provenance are separately checked, enforce the V0.16 `--mode release` requirements. **No real-world acceptance evidence currently exists.**

No automatic collection, training, language model inference, external network calls, reading position changes or private corpus data included in this PR.

## Automated acceptance

`node scripts/test-reader-corpus-intake.mjs` uses **eight wholly original synthetic samples**, four English and four Simplified Chinese. It verifies exact source term offsets, source-document-disjoint deterministic holdout, compatible V0.17 task format, permission/provenance fields, privacy tripwires, duplicate rejection, label leakage rejection, non-overwriting output, and explicit refusal to pass synthetic input as real corpus.

This proves the collector's bounded input contract only. It does **not** prove actual Chinese or English sense accuracy, rights compliance, non-PII status, independence of reviewers, corpus coverage or native-device readiness.
