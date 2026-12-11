# PARENO Reader V0.12 · Reading Continuity (development)

**Scope:** incremental browser-prototype enhancement stacked on PR #18, via PR #25. No application release, default-branch merge, or public deployment.

## Source of truth

The existing Reader import engine still owns the original `Blob`, sanitized text edition and publication metadata. The V0.11 IndexedDB database (`pareno-reader-v011`) and its existing `books` and `state` stores are retained. No destructive schema migrations, new storage permissions, cloud transmission or publication rewrites.

## Reading lifecycle

1. Import a local publication. SHA-256 identifies the retained source, deduplicating repeat imports.
2. Locate the book through the local library and its stored metadata.
3. Enter a chapter, select a paragraph in the safe extracted text edition, or scroll to it.
4. Record `{version, bookId, chapterIndex, paragraphIndex, start, fingerprint, quote}` in the existing `reading` state.
5. Use **Bookmark paragraph** to save the selected paragraph, or open a saved entry from the library panel; remove entries locally at any time.
6. Reload the same-origin browser page to resume at the saved chapter and paragraph. Legacy `positions` / `lastId` values remain readable.

## Anchor contract and limitations

- Source-aware segmentation uses blank-line-separated paragraphs for TXT/Markdown and single line breaks for extracted EPUB, MOBI/AZW3, FB2 and HTML text editions, including CRLF. Hidden DOM separators preserve the exact extracted chapter text in `textContent`.
- Paragraph fingerprints use normalized text and a non-cryptographic hash to avoid drifting solely with paragraph indices. A short, local-only quote assists recovery when paragraph numbers change. Both are hints, not a cryptographically verifiable identifier.
- **Selected-text anchors (experimental):** within one paragraph, the user selects up to 80 UTF-16 code units, then chooses **Bookmark selected text**. The saved record retains an exact short quote and a source-text offset. Annotation `rt` elements are excluded when computing positions. A word selection is restored using the browser's native `Selection`, without modifying the publication.
- **Recovery:** an exact old offset is checked first. If the text moved inside the paragraph, the nearest matching quote is used. When no match exists, the bookmark safely reverts to its paragraph anchor rather than guessing a word. Multiple identical quotes are inherently ambiguous.
- Bookmarks can jump between chapters of the same local publication. Multiple word bookmarks in one paragraph remain separate. The browser preview does not yet support EPUB CFI, page-accurate typography or matching spans that cross paragraph boundaries.
- Imported publications are rendered as a safe text edition. This is **not** EPUB CFI, a visual page coordinate, image/footnote position, or a native ebook paginator. Selected-text anchors are valid only within the extracted text edition.
- Chapters without blank-line separators yield one paragraph. Different ebook source layouts and font/pagination changes may affect restored positions.
- Maximum 100 local bookmarks, with unknown books / invalid chapter indices discarded. Removing a book removes associated local bookmarks and anchor metadata.
- Local reading state includes short excerpts. The user's browser profile/storage controls access; no account or cross-device synchronization is claimed.
- IndexedDB writes are queued and browser storage may fail or be cleared. Browser/tab shutdown can interrupt the final asynchronous save. User-facing status describes storage errors.

## Acceptance criteria

**Deterministic unit checks** (`scripts/test-reader-reading-state.mjs`):

- Legacy chapter restoration, bounded indices, exact original characters including CRLF, paragraph segmentation, stable fingerprints and quote fallback.
- Stale- and duplicate-bookmark filtering, book removal pruning and invalid position rejection.

**Real browser integration** (`scripts/test-reader-import.mjs`):

- Existing EPUB 2/3, MOBI/AZW3, FB2, TXT, MD and HTML fixtures, including malicious/invalid-file rejections.
- Imported multi-paragraph TXT, original source text fidelity, paragraph selection, bookmark creation, browser reload, selected paragraph restoration, bookmark navigation and local deletion.
- Same-origin requests only and no injected publication script execution.
- Existing full dictionary tests remain in the dedicated full-dictionary job. Third-party published-book download is a separate acceptance track.

## Release gates that remain open

- Real iPhone, iPad and macOS device acceptance including keyboard/VoiceOver and alternate input.
- Native paginated format fidelity, cross-paragraph selections, Unicode grapheme-based caret positioning, and EPUB CFI / independently verified native word-level positioning.
- Larger-file and adversarial performance measurements, robust write-on-unload behavior and independent privacy audit.
- Contextual multilingual dictionary evaluation and real device pronunciation.

A passing CI run proves the specifically tested browser scenarios only, not end-user native device readiness.

## Extended V0.12 acceptance

- Browser test selects real source characters inside a TXT paragraph, creates a word bookmark, reloads, and checks the restored selection and local state.
- Bookmarks are exercised across two separate EPUB chapters. The offline dictionary remains independent and does not affect original source offsets.
- Visual browser screenshots, CI jobs and tests must be reviewed before merge. These are experimental in-browser text-edition features, not native-device release claims.
