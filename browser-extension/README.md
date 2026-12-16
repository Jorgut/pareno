# PARENO Browser · 0.9.0-beta.1 (private candidate)
Install only from the exact tested Git commit. Extract the repository source archive and select its browser-extension directory in chrome://extensions → Developer mode → Load unpacked. Existing unpacked installs should be backed up before changing paths; a different extension ID can have separate storage. No Chrome Web Store release.
Optional local English–Simplified Chinese automatic reading, individual HTTPS site grant, one-time annotations, vocabulary familiarity and local resource import. Bundled 256 editorial terms; optional pinned bilingual resource and separate CEFR-J evidence. No proficiency or contextual accuracy guarantee. Restore original text and disable site access separately. No remote code or automatic resource download; external documentation/download links are user-triggered.
For a deterministic private candidate ZIP, from a real Git checkout run python3 scripts/package-browser-v07.py then python3 scripts/preflight-browser-store-v08.py artifacts/browser-v09/PARENO-Browser-0.9.0-beta.1.zip. Source archives without .git can be loaded unpacked directly but cannot run the tracked-file packaging script.
See docs/research/browser-v0.9/private-beta.md. Real Chrome website acceptance, privacy/public support, source rights and final brand approval are pending. Do not submit or distribute publicly.

## Create an extension-only ZIP without Git (Mac / Linux)
From the exact extracted GitHub source archive, open Terminal at the project root, with Python 3 installed. Run:

```sh
python3 scripts/package-browser-v07.py --source-archive
python3 scripts/preflight-browser-store-v08.py artifacts/browser-v09/PARENO-Browser-0.9.0-beta.1.zip
```

The result is the independent ZIP at `artifacts/browser-v09/PARENO-Browser-0.9.0-beta.1.zip`. Extract it, select the folder containing manifest.json in Chrome Load unpacked. The inventory lists exactly 59 extension files. Source archive mode rejects extras, omissions, unexpected extensions and symlinks; it is not a cryptographic authentication of an untrusted source archive. Download the exact reviewed commit from GitHub. CI compares bytes between a Git checkout build and a clean source archive build. No automatic artifact upload, no public release, no quota change. For users without Python, select the original browser-extension subfolder directly.
