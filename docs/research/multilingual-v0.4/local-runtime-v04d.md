# PARENO V0.4d local research runtime / 本地运行指南

Status: research candidate only. Use the existing draft branch `feat/multilingual-v0.4d`; no production deploy, merge, release, or corpus redistribution. The launcher never installs packages or downloads by default.

## 1. Start with the smallest profile

Use Python 3.12 in a dedicated virtual environment. Run commands from the checked-out PARENO repository.

macOS/Linux:

```sh
python3.12 -m venv .venv-pareno
source .venv-pareno/bin/activate
python -m pip install openpyxl==3.1.5 et-xmlfile==2.0.0
python scripts/pareno-local-v04d.py plan
python scripts/pareno-local-v04d.py prepare --allow-download
python scripts/pareno-local-v04d.py status
python scripts/pareno-local-v04d.py serve
```

Windows PowerShell: create with `py -3.12 -m venv .venv-pareno` and use `.\.venv-pareno\Scripts\python.exe` in place of `python`. Do not change execution-policy settings solely to activate an environment.

With the server running:
- Reader: http://127.0.0.1:8765/reader/index.html
- Writer: http://127.0.0.1:8765/writer/index.html
- Conversation: http://127.0.0.1:8765/conversation/v03.html

Enable the local research dictionary control explicitly and query bank. The source-preserving result should include multiple WordNet candidates and separate CEFR-J wordlist records. Stop with Ctrl+C. The native desktop and Obsidian desktop client use fixed port 8765, not arbitrary custom ports.

## 2. Profile selection and reuse
| Profile | Required resources |
|---|---|
| english (default) | OEWN, CEFR-J |
| standard | english + CC-CEDICT (Hans/Hant), JMdict |
| all | standard + pinned seven-locale Wiktionary corpus, KRDict, FreeDict, Spanish UniMorph |

Example: `python scripts/pareno-local-v04d.py prepare --profile standard --allow-download`, followed by `status --profile standard` or `serve --profile standard` with the same script. The profile identifies required resources; the bridge may also see other valid installed indexes. It does not enforce a license entitlement. Existing resources are checked against source pins and fixed smoke probes before reuse; this is not a full database integrity or accuracy certification. Use the evaluation byte-lock for controlled assessment.

The all profile uses an approximately 3.08 GB compressed Wiktionary snapshot, with a minimum 9 GB free-space guard at build time. Expanded data are streamed. CPU/RAM, duration and disk usage depend on the host. Do not choose all for ordinary English usage. Concurrent launcher builds are refused. If interrupted and the lock remains, verify the builder is stopped before removing the empty `artifacts/lexical-v04d/.prepare.lock` directory. Do not delete existing indexes casually.

Upstream rolling URLs (particularly CC-CEDICT and Kaikki) might no longer serve the frozen snapshot. A changed hash or snapshot is an intentional blocker, not a reason to disable verification. Supply known-good exact source archives with `--archive-dir /absolute/path`: oewn.gz, cedict.gz, jmdict.zip, cefr.zip, spa.tsv, raw.jsonl.gz. The launcher uses these when present; otherwise explicit prepare permission authorizes upstream retrieval. This is not a fully offline installer for every resource; KRDict, FreeDict and optional model acquisition still use separate source downloads. Local archives are never deleted by the importer. Do not share third-party data without rights clearance.

## 3. Optional models (research)
In the same venv, install the reviewed versions:
```sh
python -m pip install kiwipiepy==0.24.1 kiwipiepy-model==0.24.0 camel-tools==1.6.0
python scripts/pareno-local-v04d.py prepare --profile all --advanced --allow-download
```
For E5, explicitly install PyTorch 2.6.0 (platform-specific wheels), transformers 4.51.3, huggingface-hub 0.30.2, sentencepiece 0.2.0. Then run `python scripts/lexical_v04d_semantic.py` to acquire and verify the pinned model, and set PARENO_E5_DIR to the resulting snapshot directory. Do not fetch models at runtime. Use `serve --profile all --advanced --semantic` only after all requested resources are ready. The E5 model is a CPU research implementation, not a supported mobile app package. A complete transitive dependency lock for every OS remains unverified.

## 4. Native desktop and Obsidian
- Build macOS executable on macOS: `swift build --package-path desktop`; while server is on 8765, `swift run --package-path desktop ParenoDesktop --lexical-selftest`. Native result-panel book icon opens the opt-in research dictionary. This does not certify installation, accessibility or signed app distribution.
- Build the Obsidian plugin with `npm ci && npm run typecheck && npm test && npm run build`; install the local build in a separate test vault per existing plugin instructions. Select a word, invoke “Look up selected word in local dictionary (research)”, choose language, and explicitly look up. Only the term and options are sent to loopback. No automatic note mutation.

The loopback service intentionally binds only 127.0.0.1. A phone cannot reach a laptop's localhost. Do not expose the service on the LAN or internet to simulate mobile acceptance. Real mobile offline resources or a separately authorized secure test distribution remain necessary. Browser prototype regression and native CI are not physical-host evidence.

## 5. Actual acceptance evidence
Run 47780623026 passed five runtime contracts and built real standard resources; re-running prepare reused OEWN, CEFR-J, CC-CEDICT and JMdict, with identical status output. Service launched and returned en 18, zh-Hans 1, zh-Hant 1, ja 1 candidate records for fixed probes. Run 47780232878 passed real dictionary/product integration after strict archive pins. Run 47777411439 passed strict six-file semantic model and database-lock regression. Latest launcher regression 47780811044 and grading/morphology audit 47780792776 passed. The full-corpus rebuild 47780289196 was still running at the time of this update; the explicit local archive branch has a wrong-digest rejection contract, not a demonstrated full local-file rebuild. No independent gold, physical device, audio, commercial data rights, or release approval implied.
