#!/usr/bin/env python3
"""Assemble the V0.18 Chrome Beta research kit from audited local artifacts.

No network access. The extension is the complete WXT build with the embedded
80,969-entry bilingual research index; optional language/grade packs are copied
beside it for explicit side-panel import. The kit is not a public release.
"""
import argparse
import datetime as dt
import hashlib
import json
import pathlib
import shutil
import tempfile
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
PACKAGE = "PARENO-Browser-v0.18-Chrome-Beta"
EXPECTED = {
    "manifest": "b9c8d003d59fbd4afb1f54499539e2c7006cb523cf35c59f5cf708e26dfc3b32",
    "ja": "2f63ba3f84164207a2558a0d09bc8082f1200ae4b5c231fe2415bce4b0c20108",
    "ko": "1890f39a11acf3ea951818e1af508f7fc34a628e234d4552613831dded67a25a",
    "ru": "3140d8bed39b3d66dd4889a76d32b87aace904619d58f6b0229b6b68d686873c",
    "es": "b7e33303ba5ed7668d8608492d605c3f5c2948502335ef374a8951f6c23415d2",
    "cefr": "500c7f5bbe73f6f21afcf563f986fd6244b2b4121de654393c07fb9adeecd4f9",
    "octanove": "18c33a407f2f89f7b8de9671c6d45fe3ea0bce45e7d2d7dcaab48d73e0f7b380",
    "ecdict": "5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed",
    "freedict": "b5d9c8a042d766e02c027c3db2c5bfc29498b792f5c50ace27b2decab7a12771",
    "freedict_normalized": "1f11153515d8263bf470f45cef88a94f6c7fbf8d76248b528fe947cbad719d7a",
    "krdict": "af4c9ac96fddd4e4c4ff55bcca0169e518522827429b2c385b807781c1252137",
    "morphology": "5ed6908ce9694c8d2b536566a4aac3704d118930519ca8a924336030bb8ef2ac",
}
RESOURCE_ROWS = []


def sha256(path):
    h = hashlib.sha256()
    with pathlib.Path(path).open("rb") as stream:
        for chunk in iter(lambda: stream.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def read_json(path):
    return json.loads(pathlib.Path(path).read_text(encoding="utf-8"))


def require_file(path, digest, label):
    path = pathlib.Path(path)
    if not path.is_file():
        raise ValueError(f"Missing {label}: {path}")
    actual = sha256(path)
    if actual != digest:
        raise ValueError(f"Unexpected {label} SHA-256: {actual}")
    return path


def add_resource(stage, dest, source, label, attribution, license_name, expected_hash, count=None):
    source = require_file(source, expected_hash, label)
    target = stage / dest
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)
    RESOURCE_ROWS.append({
        "path": str(dest),
        "role": label,
        "bytes": source.stat().st_size,
        "sha256": expected_hash,
        "attribution": attribution,
        "license": license_name,
        "entries": count,
    })


def placeholder_escape(value):
    return str(value).replace("`", "'")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--extension", type=pathlib.Path, required=True)
    ap.add_argument("--krdict", type=pathlib.Path, required=True)
    ap.add_argument("--cefr", type=pathlib.Path, required=True)
    ap.add_argument("--octanove", type=pathlib.Path, required=True)
    ap.add_argument("--ecdict", type=pathlib.Path, required=True)
    ap.add_argument("--freedict", type=pathlib.Path, required=True)
    ap.add_argument("--freedict-normalized", type=pathlib.Path, required=True)
    ap.add_argument("--morphology", type=pathlib.Path, required=True)
    ap.add_argument("--revision", required=True)
    ap.add_argument("--output", type=pathlib.Path, required=True)
    args = ap.parse_args()

    ext = args.extension.resolve()
    manifest = read_json(ext / "manifest.json")
    if manifest.get("manifest_version") != 3 or manifest.get("name") != "PARENO Browser (Beta)" or manifest.get("version_name") != "0.9.0-beta.1":
        raise ValueError("Unexpected WXT extension identity")
    if sorted(set(manifest.get("permissions", []))) != sorted(["activeTab", "scripting", "storage", "sidePanel"]):
        raise ValueError("Unexpected WXT permissions")
    if manifest.get("host_permissions") or manifest.get("optional_host_permissions") != ["https://*/*"]:
        raise ValueError("Unexpected WXT host permissions")
    if manifest.get("content_scripts"):
        raise ValueError("Unexpected static content scripts")
    embedded = ext / "embedded-dictionary-v010"
    embedded_manifest = require_file(embedded / "manifest.json", EXPECTED["manifest"], "embedded dictionary manifest")
    em = read_json(embedded_manifest)
    if em.get("forms") != 80969 or em.get("distributionApproved") is not False or len(em.get("shards", [])) != 27:
        raise ValueError("Unexpected embedded dictionary inventory")
    for shard in em["shards"]:
        data = embedded / shard["file"]
        if data.stat().st_size != shard["bytes"] or sha256(data) != shard["sha256"]:
            raise ValueError("Embedded shard checksum mismatch: " + shard["file"])
    if not (ext / "background.js").is_file() or not (ext / "daily-reader-bundle.js").is_file():
        raise ValueError("Incomplete WXT build")
    bundled = ext / "bundled-multilingual"
    bm = read_json(bundled / "manifest.json")
    if bm.get("schema") != 1 or sorted((bm.get("locales") or {}).keys()) != ["es", "ja", "ko", "ru"]:
        raise ValueError("Unexpected bundled multilingual manifest")
    for locale, headwords in (("ja", 102999), ("ko", 226068), ("ru", 97422), ("es", 28744)):
        record = bm["locales"][locale]
        data = require_file(bundled / (locale + ".json"), EXPECTED[locale], "bundled multilingual " + locale)
        if record.get("bytes") != data.stat().st_size or record.get("digest") != EXPECTED[locale] or record.get("headwords") != headwords:
            raise ValueError("Bundled multilingual pin mismatch: " + locale)
    output = args.output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    output_tmp = output.with_suffix(".tmp")
    with tempfile.TemporaryDirectory(prefix="pareno-v018-package-") as td:
        stage = pathlib.Path(td) / PACKAGE
        shutil.copytree(ext, stage / "extension")
        resources = [
            ("resources/korean/krdict-native-bands-2019-08-02.json", args.krdict, "KRDict native Korean vocabulary bands (research)", "National Institute of Korean Language", "CC BY-SA 2.0 KR", EXPECTED["krdict"], 11026),
            ("resources/english/cefr-j-1.6.json", args.cefr, "CEFR-J 1.6 A1-B2 headword/POS evidence", "The CEFR-J Wordlist Version 1.6. Compiled by Yukio Tono, Tokyo University of Foreign Studies.", "research-use source; redistribution review pending", EXPECTED["cefr"], 7801),
            ("resources/english/octanove-c1-c2-1.0.csv", args.octanove, "Octanove C1/C2 1.0 headword/POS evidence", "Octanove Labs / Open Language Profiles", "CC BY-SA 4.0", EXPECTED["octanove"], 2136),
            ("resources/english/ecdict-10000-candidate.json", args.ecdict, "ECDICT 10,000-entry English-Chinese research candidate", "ECDICT contributors; upstream data provenance review pending", "MIT declared upstream; provenance review pending", EXPECTED["ecdict"], 10000),
            ("resources/english/freedict-eng-zho-2026.12.07.json", args.freedict, "FreeDict English-Chinese original 2026.12.07", "Wiktionary contributors; Karl Bartel / WikDict via DBnary and FreeDict", "CC BY-SA 4.0", EXPECTED["freedict"], 17938),
            ("resources/english/freedict-eng-zho-2026.12.07-normalized-opencc-1.1.9.json", args.freedict_normalized, "FreeDict OpenCC 1.1.9 script-variant candidate; human review false", "Wiktionary contributors; Karl Bartel / WikDict via DBnary and FreeDict", "CC BY-SA 4.0; machine conversion not human verified", EXPECTED["freedict_normalized"], 17938),
            ("research/english-explicit-morphology-candidate.json", args.morphology, "Explicit English form_of relationship candidate; research only, no UI importer", "Chinese Wiktionary contributors; Kaikki / Wiktextract", "CC BY-SA and GFDL; distribution approval pending", EXPECTED["morphology"], 10906),
        ]
        for row in resources:
            add_resource(stage, row[0], row[1], row[2], row[3], row[4], row[5], row[6])
        if sha256(stage / "extension/daily-reader-bundle.js") != sha256(ROOT / "browser-extension/daily-reader-bundle.js"):
            raise ValueError("Built extension reader differs from the tested source bundle")
        file_rows = []
        for path in sorted(stage.rglob("*")):
            if not path.is_file():
                continue
            rel = path.relative_to(stage).as_posix()
            if rel != "inventory.json":
                file_rows.append({"path": rel, "bytes": path.stat().st_size, "sha256": sha256(path)})
        inventory = {
            "schema": 1,
            "package": PACKAGE,
            "createdAt": dt.datetime.now(dt.timezone.utc).isoformat(),
            "sourceRevision": args.revision,
            "release": "research beta; not for public distribution",
            "extension": {
                "manifest": manifest,
                "forms": 80969,
                "embeddedManifestSHA256": EXPECTED["manifest"],
                "shards": 27,
                "requiredImport": False,
            },
            "resources": RESOURCE_ROWS,
            "files": file_rows,
            "notes": [
                "The complete WXT extension already embeds the audited 80,969-form English-Chinese index.",
                "All optional resources are explicit local imports; no runtime auto-download or telemetry.",
                "Previous Kaikki-label feedback remains readable; distributionApproved is false throughout.",
                "Japanese, Russian and Spanish lexical grade packs are not included: no verified licensed source is available.",
            ],
        }
        (stage / "inventory.json").write_text(json.dumps(inventory, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        (stage / "NOTICES.md").write_text(
            "# V0.18 Chrome Beta research kit — notices\n\n"
            "This is an internal research test package, not a Chrome Web Store distribution and not a rights clearance. "
            "The extension and scripts are PARENO project files (see the license included with the unpacked extension). "
            "Bundled and optional data remain attributed to their sources below; distributionApproved is false on every source-derived payload.\n\n"
            "- Kaikki / Wiktextract Chinese-edition Wiktionary: https://kaikki.org/zhwiktionary/rawdata.html — CC BY-SA and GFDL; attribution to Chinese Wiktionary contributors and Tatu Ylonen. Extract 2026-12-18 from 2026-12-01 dump.\n"
            "- FreeDict eng-zho 2026.12.07: https://freedict.org/documentation/ — TEI declares CC BY-SA 4.0; Wiktionary contributors, Karl Bartel / WikDict via DBnary. The normalized pack is an OpenCC 1.1.9 machine conversion, not human verified.\n"
            "- ECDICT research candidate: MIT declared by upstream; provenance review remains pending. Candidate is specifically https://github.com/skywind3000/ECDICT at the pinned source commit record.\n"
            "- KRDict Korean native bands, 2019-08-02 snapshot: National Institute of Korean Language, CC BY-SA 2.0 KR. These are source-native bands, not TOPIK levels.\n"
            "- CEFR-J Wordlist Version 1.6: compiled by Yukio Tono, Tokyo University of Foreign Studies; https://cefr-j.org/download.html. Research-use source; redistribution approval pending.\n"
            "- Octanove Vocabulary Profile C1/C2 1.0: Octanove Labs / Open Language Profiles, CC BY-SA 4.0; pinned commit d4e45b75b38f27b30dfc5c44d8c571aec7e7092f.\n\n"
            "No copyright or linguistic-quality claim beyond the recorded source metadata. Do not redistribute this bundle without a separate rights and quality review.\n",
            encoding="utf-8",
        )
        (stage / "README.md").write_text(
            f"# PARENO Browser V0.18 Chrome Beta — research test kit\n\n"
            f"Built from branch `feat/dictionary-v0.10-unified`, extension code revision `{placeholder_escape(args.revision)}`. "
            "This is an unpacked internal research build, not a published Chrome Web Store extension or a main merge.\n\n"
            "## Load the extension\n\n"
            "1. Extract this ZIP into a folder you can keep. Open `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked**.\n"
            "2. Select the `extension` folder from this kit (the folder that contains `manifest.json`). The browser reports **PARENO Browser (Beta)**, version **0.9.0-beta.1**.\n"
            "3. Open a normal public English article. Use the PARENO popup to enable automatic reading for that site, or use the one-time page action. A per-origin permission prompt is still required by Chrome; this kit has not pre-granted a site.\n"
            "4. The complete WXT build already embeds the audited **80,969-form English–Chinese research index**: no separate English dictionary import is needed. When offline, open a word or let the reader annotate; the embedded manifest and all 27 shards are checked by the extension.\n\n"
            "5. The audited Chinese-gloss dictionaries for **Japanese (102,999 headwords), Korean (226,068), Russian (97,422) and Spanish (28,744)** are also bundled inside the extension. On the first page where that language is detected, the extension installs the matching dictionary into local IndexedDB and automatically enables **Candidate glosses** — no file selection or HUD mode change is needed. The first detection may pause briefly while it verifies and indexes locally. This is ungraded research candidate glossing, not JLPT/TOPIK/TORFL/DELE grading; a stored **Off** choice in the Multilingual inline control is respected.\n\n"
            "## Click a word to mark it unfamiliar and reveal its meaning\n\n"
            "With reading enabled, click any dictionary word in the readable article. The local prompt offers four states: **不认识**, **比较模糊**, **感觉熟悉** and **认识**, saved as `unfamiliar`, `unsure`, `familiar` and `known`. Choosing the first three updates only the clicked word's inline Chinese gloss in place; choosing **认识** removes only that word's gloss (and adds none to an unannotated word). No full-page rescan occurs; other marks and scroll stay fixed, though the inserted text may naturally rewrap its paragraph. Side panel → Learning → My words groups the four states and moving a word changes its group. Clicking an existing gloss opens the same four states plus meaning, source/context evidence, Speak, Reset and Close. Selections, links, forms, code, contenteditable regions and modified clicks are not intercepted; this adds no permission, network request or new storage key.\n\n"
            "## Optional grade and research resources (explicit import)\n\n"
            "The five language dictionaries are embedded above and need no import. Open the PARENO side panel → Resources for the remaining optional grade/research files. Choose the matching section and select one local file, then click its Install button. Nothing is downloaded automatically.\n\n"
            "| Side-panel section | File in this kit | Notes |\n"
            "| --- | --- | --- |\n"
            "| Korean lexical bands · KRDict (research) | `resources/korean/krdict-native-bands-2019-08-02.json` | Source-native beginner/intermediate/advanced only; never TOPIK 1–6. |\n"
            "| English study list · CEFR-J evidence (research) | `resources/english/cefr-j-1.6.json` | A1–B2 headword/POS evidence only. |\n"
            "| Advanced English grades · C1/C2 (research) | `resources/english/octanove-c1-c2-1.0.csv` | C1/C2 headword/POS evidence only; conflicts remain ungraded. |\n"
            "| FreeDict English–Chinese (research) | `resources/english/freedict-eng-zho-2026.12.07.json` or the `-normalized-opencc-1.1.9.json` file | Original or machine-normalized script variant; the normalized file is not human-verified. |\n"
            "| Daily English Chinese dictionary (research) | `resources/english/ecdict-10000-candidate.json` | Optional 10,000-entry ECDICT research candidate; not part of the embedded index. |\n\n"
            "`research/english-explicit-morphology-candidate.json` is research evidence only and has no side-panel installer. Japanese, Russian and Spanish lexical grade packs are not included because no verified, licensed lexical-grade source was acquired; their UI level choices are preferences only, not grading. Each optional pack can be removed independently after import.\n\n"
            "## Privacy and provenance\n\n"
            "The extension manifest requests only `activeTab`, `scripting`, `storage` and `sidePanel`; it has no mandatory host permission. Host access is optional and chosen per site. Its CSP allows extension-self scripts only. The reader makes no network requests for a page scan and does not persist article text in `chrome.storage.local`; all optional dictionaries are local research packs with pinned hashes. Read `NOTICES.md` and `inventory.json` for attribution, exact file sizes and SHA-256 values. Every source-derived payload still carries distribution approval = false.\n\n"
            "## Evidence and limits\n\n"
            "`inventory.json` lists every file and checksum. The build is from the same source row as the V0.18 regression results committed under `docs/research/browser-v0.9/`: real Chrome for Testing / headful macOS Google Chrome checks, full-pack offline reload and removal, source audits, 300-test suite (299 passed, 1 skipped), the replaced DOM-node cleanup, and the four-level in-place feedback regression in `click-unfamiliar-v018.md`. Known limits: no verified lexical grades for Japanese/Russian/Spanish; no native permission-prompt or real-OS-voice test; live-site evidence is page-specific; the dataset is research-only and no public release is authorized.\n\n"
            "Keep the archive and these notices together. Do not upload this kit or publish a Chrome Web Store listing.\n",
            encoding="utf-8",
        )
        # Include the kit documentation in the final complete file inventory.
        file_rows = []
        for path in sorted(stage.rglob("*")):
            if not path.is_file():
                continue
            rel = path.relative_to(stage).as_posix()
            if rel != "inventory.json":
                file_rows.append({"path": rel, "bytes": path.stat().st_size, "sha256": sha256(path)})
        inventory["files"] = file_rows
        (stage / "inventory.json").write_text(json.dumps(inventory, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        # Zip after README/inventory/NOTICES because they are part of the kit.
        with zipfile.ZipFile(output_tmp, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            for path in sorted(stage.rglob("*")):
                if path.is_file():
                    archive.write(path, (pathlib.PurePosixPath(PACKAGE) / path.relative_to(stage).as_posix()).as_posix())
        output_tmp.replace(output)
    print(json.dumps({
        "output": str(output), "bytes": output.stat().st_size, "sha256": sha256(output),
        "extensionFiles": sum(1 for x in inventory["files"] if x["path"].startswith("extension/")), "resourceFiles": len(RESOURCE_ROWS),
        "resources": [{"path": x["path"], "bytes": x["bytes"], "sha256": x["sha256"]} for x in RESOURCE_ROWS],
    }, indent=2))


if __name__ == "__main__":
    main()
