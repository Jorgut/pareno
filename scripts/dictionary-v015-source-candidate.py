#!/usr/bin/env python3
"""Observe a new Kaikki extraction edition without replacing any approved pin.

The raw archive is temporary runner-local data. Only aggregate metadata is
reported; this is not permission to distribute or install a new dictionary.
"""
import argparse
import gzip
import hashlib
import importlib.util
import json
import pathlib
import tempfile
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parents[1]
def load(name, path):
    spec = importlib.util.spec_from_file_location(name, ROOT / path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

base = load("pinned_kaikki_v015", "scripts/dictionary-v010-kaikki-audit.py")
multi = load("multi_v015", "scripts/dictionary-v011-multilingual-zh.py")
# Explicit observation from the publisher's 2026-12-18 catalog; not a pin.
EDITION = {"dumpDate": "2026-12-01", "extractedDate": "2026-12-18",
           "extractorRevisions": ["859b685", "76598f8"]}

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--output", type=pathlib.Path, default=ROOT / "artifacts/dictionary-v015-source-candidate/audit.json")
    a = p.parse_args()
    old = next(s for s in json.loads((ROOT / "docs/research/dictionary-v0.10/source-registry.json").read_text())["sources"] if s["id"] == "kaikki-zhwiktionary")
    candidate = {**old, **EDITION}
    candidate.pop("archiveSHA256", None)
    # The old registry remains authoritative for install and normal CI.
    with tempfile.TemporaryDirectory(prefix="pareno-candidate-") as tmp:
        archive = pathlib.Path(tmp) / "candidate.jsonl.gz"
        digest, size, catalog_digest = base.acquire(candidate, archive)
        with gzip.open(archive, "rb") as stream:
            result, expanded = multi.extract(stream)
        with gzip.open(archive, "rb") as stream:
            en_rows, en_stats = base.extract(stream)
        old_pins = json.loads((ROOT / "browser-extension/multilingual-zh-v011.mjs").read_text().split("MULTILINGUAL_PINS=Object.freeze(", 1)[1].split(");", 1)[0])
        report = {"schema": 1, "status": "first-observation-not-approved", "edition": EDITION, "source": old["id"],
                  "archiveSHA256": digest, "archiveBytes": size, "catalogSHA256": catalog_digest,
                  "previousArchiveSHA256": old["archiveSHA256"], "expandedBytes": expanded,
                  "distributionApproved": False, "independentQualityVerified": False, "locales": {}}
        for locale, (entries, forms, stats) in result.items():
            if not entries:
                raise ValueError("Empty candidate locale " + locale)
            payload = {"schema": 1, "source": old["id"], "archiveSHA256": digest, "sourceLocale": locale, "definitionLocale": "zh",
                       "licenseDeclaration": old["licenseDeclaration"], "attribution": "Chinese Wiktionary contributors; Kaikki / Wiktextract; Tatu Ylonen",
                       "distributionApproved": False, "gradeEvidence": "none", "entries": entries, "forms": forms}
            raw = base.encode(payload)
            # Forensic equality only: compare hash with the previous archive label
            # in memory. Never write, distribute or install this relabelled object.
            comparison_sha = hashlib.sha256(base.encode({**payload, "archiveSHA256": old["archiveSHA256"]})).hexdigest()
            probes = {"ja": ["明るい", "はし"], "ko": ["사과", "다리"], "ru": ["ключ", "лук"], "es": ["banco", "planta"]}[locale]
            probe_counts = {}
            by_term = {entry["term"]: entry["senses"] for entry in entries if entry["term"] in probes}
            for term in probes:
                senses = by_term.get(term, [])
                glosses = {g.strip() for sense in senses for g in sense["glosses"]}
                valid = bool(senses) and all(sense["glosses"] for sense in senses) and 2 <= len(glosses) <= 6 and all(0 < len(g.encode('utf-16-le')) // 2 <= 48 and base.HAN.search(g) and not any(unicodedata.category(c).startswith('C') for c in g) for g in glosses)
                probe_counts[term] = {"exactHeadwordPresent": bool(senses), "distinctGlossCount": len(glosses), "boundedGlossEvidenceCandidate": valid}
            report["locales"][locale] = {**stats, "payloadBytes": len(raw), "payloadSHA256": hashlib.sha256(raw).hexdigest(),
                                         "previousHeadwords": old_pins[locale]["headwords"], "previousPayloadSHA256": old_pins[locale]["digest"],
                                         "comparisonWithPreviousArchiveLabelSHA256": comparison_sha,
                                         "canonicalPayloadEqualExceptArchiveLabel": comparison_sha == old_pins[locale]["digest"],
                                         "contextProbeCounts": probe_counts}
        if not en_rows:
            raise ValueError("Empty English candidate")
        en_payload = {"schema": 1, "source": old["id"], "dumpDate": EDITION["dumpDate"], "archiveSHA256": digest, "sourceLocale": "en",
                      "definitionLocale": "zh", "scope": "extracted candidate glosses; case-folded lookup; source record provenance retained; no independent quality, script or sense grade certification",
                      "licenseDeclaration": old["licenseDeclaration"], "attribution": "Chinese Wiktionary contributors; Kaikki / Wiktextract; Tatu Ylonen",
                      "distributionApproved": False, "entries": en_rows}
        raw = base.encode(en_payload)
        comparison_sha = hashlib.sha256(base.encode({**en_payload, "archiveSHA256": old["archiveSHA256"]})).hexdigest()
        report["locales"]["en"] = {**en_stats, "payloadSHA256": hashlib.sha256(raw).hexdigest(), "payloadBytes": len(raw),
                                     "previousHeadwords": old["observedHeadwords"], "previousPayloadSHA256": old["payloadSHA256"],
                                     "comparisonWithPreviousArchiveLabelSHA256": comparison_sha,
                                     "canonicalPayloadEqualExceptArchiveLabel": comparison_sha == old["payloadSHA256"]}
        report["allPayloadsEqualExceptArchiveLabel"] = all(x["canonicalPayloadEqualExceptArchiveLabel"] for x in report["locales"].values())
        a.output.parent.mkdir(parents=True, exist_ok=True)
        a.output.write_text(json.dumps(report, indent=2) + "\n")
        print(json.dumps(report))
if __name__ == "__main__":
    main()
