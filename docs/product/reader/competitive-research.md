# Competitive research · 2026-12-04
Method: first-party documentation review; no app installation, subscription purchase, device timings or market-share estimates. Feature availability may vary by platform, title, plan and version. A dash means not established in reviewed material, not absence.

| Product | Documented import/content | Reading assistance | Learning / research | Decision |
|---|---|---|---|---|
| EarEye 听阅 | EPUB, MOBI, PDF, RTF, TXT; other formats via conversion | word hints, POS-based dictionary, MDict imports, paragraph translation for text books | word management, listening | primary benchmark for unobtrusive hints and dictionaries |
| Kindle | Kindle store titles; Send to Kindle accepts EPUB, PDF, DOCX, TXT, HTML etc (conversion, not native EPUB promise) | above-word Word Wise for enabled titles, alternative meanings | Vocabulary Builder / review | primary pattern for continuous text and adjustable hints |
| LingQ | PDF, EPUB, DOCX, MOBI, TXT, links and media imported as lessons | tap words, audio, phrases | known/learning words and review; 7.0 reader/library redesign | explicit feedback and longitudinal vocabulary |
| Readwise Reader | EPUB, PDF, articles, RSS, newsletters | lookup, TTS, Ghostreader | tags, notes, highlights, export | primary benchmark for research library and reading workflow |
| Immersive Translate | web pages, EPUB/MOBI reading, PDF translation | bilingual display and EPUB export | translation-oriented workflow | separate source and translations; optional, not core MVP |

## Comparison dimensions
| Feature | EarEye | Kindle | LingQ | Readwise | Immersive Translate | Reader target |
|---|---|---|---|---|---|---|
| Word hints adjacent to text | documented | enabled titles | tap / marked words | selection lookup | bilingual text | above-word Ruby, P0 |
| Bring own ebook | documented | conversion | lesson import | DRM-free EPUB | documented | original file retained P0 |
| Dictionary import | MDict | — | — | — | — | existing CSV/JSON/WNDB/CMU P0; MDict P1 |
| Explicit vocabulary progress | documented | Vocabulary Builder | documented | — | — | sense-specific P0 |
| Research collection & notes | — | highlights | lessons | documented | — | notes P1 |
| PDF fixed layout | PDF import | PDF import | lesson import | documented PDF workflow | PDF bilingual | P1 separate spike |
| User-specific language profile shared with writing/chat | — | — | — | — | — | hypothesis; explicit consent, no sync promise |

## Source register
- EarEye: https://www.eareyereading.com/help/book-imports.html ; https://www.eareyereading.com/help/word-wise.html ; https://www.eareyereading.com/help/dict-imports.html ; https://www.eareyereading.com/help/fulltext-translation.html ; https://www.eareyereading.com/
- Kindle official user guide: https://d1ergij2b6wmg5.cloudfront.net/kug/kindle_2026/v1/en-US/html/kug.html ; https://d1ergij2b6wmg5.cloudfront.net/kug/kindle_all_new_paperwhite/v1/en-US/html/kug.html ; transfer help https://digprjsurvey.amazon.com/csad/help/node/TCUBEdEkbIhK07ysFu
- LingQ: https://www.lingq.com/blog/lingq-7/ ; https://www.lingq.com/blog/complete-guide-importing-lingq/
- Readwise: https://docs.readwise.io/reader/docs ; https://docs.readwise.io/reader/docs/faqs/adding-new-content ; https://docs.readwise.io/reader/guides/ghostreader/quick-lookup
- Immersive Translate: https://immersivetranslate.com/en/docs/features/epub/ ; https://immersivetranslate.com/en/docs/features/pdf/ ; https://immersivetranslate.com/en/docs/usage/

## Hypothesis and next field study
Primary segment: non-native English-speaking knowledge workers and students who already need to read original material. Secondary: original-language book readers. Test 8–12 consenting users across A2–C1 self-reported reading settings, not formal ratings. Randomize matched passages with hints off/adaptive; record correct comprehension questions, reading time, lookup interruptions per 1000 words, incorrect glosses, task completion, preferences. Conduct repeat use at day 7. Compare same lawful DRM-free passages on EarEye/Kindle/LingQ/Readwise/Immersive when supported; distinguish unsupported formats and cloud vs offline. No fabricated demand or competitor scores. Target hypothesis: fewer disruptive lookups without lower comprehension; investigate user willingness to return before pricing.
