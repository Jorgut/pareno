# Local PARENO daily reading setup

Use the latest successful WXT development artifact, extract it, and reload the existing unpacked extension at chrome://extensions. Keep the same unpacked directory if retaining local data. Do not remove the existing extension before backing up settings/learning records. Reload the article after extension reload.

## First test
Choose English (en) and Simplified Chinese (zh-Hans), keep Include ungraded vocabulary checked. Click Annotate this page for a document-only reading session, or Enable automatic reading and grant only the current site's permission. Check reading status reports actual annotations and coverage. Restore original text pauses this document. Reload resumes automatic mode only for opted-in sites. This is a pilot, not verified CEFR or contextual translation.

## Optional 10,000-entry local research resource
New browser-local CSV import (pending latest CI): open Manage bilingual dictionary, use the pinned upstream CSV link (66 MB), save ecdict.csv, select it and install. The converter verifies original SHA-256 and requires byte-for-byte identity with the audited candidate before saving. No Python or automatic download. The following Python method remains an independent fallback and requires Python 3 and a network connection for the pinned upstream CSV. No resource is bundled or redistributed by PARENO. From a terminal in a directory where you want the files, run:

```sh
curl -fL https://raw.githubusercontent.com/Jorgut/pareno/11ac7cf5e63b6643d21f24a0d889b7309a955020/scripts/research-ecdict-v051.py -o research-ecdict-v051.py
python3 research-ecdict-v051.py
```

The script verifies the upstream Git blob and generates `artifacts/browser-v051/ecdict/candidate.json`. Expected SHA-256: `5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed`. Open Manage bilingual dictionary in the extension, select that exact candidate.json and click Install bilingual candidate. The candidate is user-generated, possible meanings only, upstream licensing/provenance review remains open. No automatic transfer. Check status on the article again. Do not upload the corpus or candidate to issue trackers.

## QA
Issue #33 remains open pending real X/Mac validation. Report only aggregate status, browser version, and redacted screenshot. No page text, login data or raw corpus.
