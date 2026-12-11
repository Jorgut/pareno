# Morphology & Contextual Intelligence — first experimental stage

Keep original text and exact query as default. Local resource opt-in plus explicit Expand word forms control enables bounded candidate retrieval. Original query, matched form, method, provenance and source-specific IDs remain distinct. No automatic correction, root assertion, CEFR inference or feedback.

- Arabic: optional short vowels, shadda, sukun, superscript alef and tatweel removal for lookup only; hamza, madda, letter distinctions and original source retained. No reverse normalized index, root extraction or clitic segmentation yet.
- Seven Wiktionary locales: explicit one-hop form_of and alt_of relations, with POS evidence. Korean is source-supported candidate retrieval, not a morphological segmenter. Missing relation data yields no guessed stem.
- Spanish: pinned UniMorph local SQLite data; match exact inflected form and return lemma/features. No network or training. Max 16 analyses, eight distinct expanded forms, 100 additional senses, exact results preserved.
- Context: optional user-entered English context is processed only in the browser against English dictionary text. Candidate ordering uses distinct token overlap excluding stop words and query term; requires >=2 matches and unique top score. Otherwise preserve original order. Never select a sense automatically or report numeric confidence. This is not cross-language WSD or a calibrated probability. No raw context stored or transmitted to local service.
- Tests: Arabic normalization, preservation, bounded relation retrieval, source-specific isolation and abstention use synthetic fixtures; CI also imports pinned UniMorph and probes hablo → hablar. Browser privacy and opt-in tests run on three local prototypes using real OEWN/CEFR data. No independent human gold set, morphological accuracy or real-device certification yet.

Prior supplemental fallback contracts and imports passed run 47755058036. Full supplemental coverage run 47754997844 was still running when work began. Keep draft PR #23, no merge or deploy.

Next: review actual morphology CI, verify Arabic and Korean expansion against real indexes, acquire license-reviewed segmenters and root/lemma resources, establish independent context and morphology datasets with ambiguous and negative cases, then evaluate selective precision, coverage and abstention separately by language. Do not tune on held-out results.
