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
import subprocess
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

# Screening terms are independent proposals, not installed context rules.
SCREENING = {
 "ja": {
  "高い": [["高","高的","高度高"],["贵","貴","昂贵","昂貴","昂贵的","昂貴的"]],
  "重い": [["重","重的","沉重"],["严重","嚴重","严重的","嚴重的"]],
  "軽い": [["轻","輕","轻的","輕的"],["轻微","輕微","轻微的","輕微的"]],
  "甘い": [["甜","甜的"],["宽松","寬鬆","天真","不严格"]],
  "辛い": [["辣","辣的","辛辣"],["痛苦","难受","難受","痛苦的"]],
  "冷たい": [["冷","冷的","冰冷"],["冷淡","冷漠","冷淡的"]],
  "深い": [["深","深的"],["深刻","深厚","深奥","深奧"]],
  "熱い": [["热","熱","热的","熱的"],["热情","熱情","热烈","熱烈"]],
  "切る": [["切","切断","切斷"],["挂断","掛斷"]],
  "開く": [["打开","打開","开","開"],["召开","召開","举行","舉行"]]
 },
 "ko": {
  "사과": [["苹果","蘋果"],["道歉","谢罪","謝罪","歉意"]],
  "다리": [["腿","腿部","脚","腳"],["桥","橋","桥梁","橋梁"]],
  "시장": [["市场","市場"],["市长","市長"]],
  "기사": [["新闻","新聞","报道","報道","文章"],["司机","司機","驾驶员","駕駛員"],["骑士","騎士"]],
  "연기": [["烟","煙","烟雾","煙霧"],["演技","表演"],["延期","推迟","推遲"]],
  "수도": [["首都"],["自来水","自來水","水道"]],
  "장기": [["器官","脏器","臟器"],["长期","長期"],["象棋"]],
  "이상": [["以上"],["理想"],["异常","異常"]],
  "전기": [["电","電","电气","電氣"],["传记","傳記"]],
  "배우": [["演员","演員"],["学习","學習"]]
 },
 "ru": {
  "лук": [["洋葱","洋蔥","葱","蔥"],["弓","弓箭"]],
  "замок": [["锁","鎖","门锁","門鎖"],["城堡","宫殿","宮殿"]],
  "коса": [["辫子","辮子"],["镰刀","鐮刀"],["沙嘴","沙洲"]],
  "лист": [["叶","葉","叶子","葉子"],["纸","紙","纸张","紙張"]],
  "ручка": [["笔","筆","钢笔","鋼筆"],["把手","手柄"]],
  "мир": [["世界"],["和平"]],
  "мышь": [["老鼠","鼠"],["鼠标","鼠標"]],
  "кран": [["起重机","起重機","吊车","吊車"],["水龙头","水龍頭"]],
  "балка": [["梁","横梁","橫梁"],["沟","溝","山谷"]],
  "клетка": [["细胞","細胞"],["笼子","籠子"],["格子"]]
 },
 "es": {
  "cura": [["治疗","治療","治愈","治癒"],["神父","牧师","牧師"]],
  "carta": [["信","信件","书信","書信"],["菜单","菜單"]],
  "gato": [["猫","貓"],["千斤顶","千斤頂"]],
  "cola": [["尾巴","尾"],["队列","隊列","队伍","隊伍"],["胶水","膠水"]],
  "sierra": [["锯","鋸","锯子","鋸子"],["山脉","山脈"]],
  "ratón": [["老鼠","鼠"],["鼠标","鼠標"]],
  "copa": [["杯","杯子","酒杯"],["树冠","樹冠"]],
  "capital": [["首都","省会","省會"],["资本","資本"]],
  "llave": [["钥匙","鑰匙"],["水龙头","水龍頭"]],
  "mango": [["芒果"],["把手","手柄"]],
  "muñeca": [["娃娃","玩偶"],["手腕"]],
  "vela": [["蜡烛","蠟燭"],["帆"]],
  "pico": [["喙","鸟嘴","鳥嘴"],["峰","山峰"]],
  "bomba": [["炸弹","炸彈"],["泵","水泵"]]
 }
}

def screen_terms(locale, entries):
    proposed = SCREENING[locale]
    results = {}
    for entry in entries:
        term = entry["term"]
        if term not in proposed:
            continue
        glosses = {g.strip() for sense in entry["senses"] for g in sense["glosses"]}
        valid = 2 <= len(glosses) <= 6 and all(0 < len(g.encode("utf-16-le")) // 2 <= 48 and base.HAN.search(g) and not any(unicodedata.category(c).startswith("C") for c in g) for g in glosses)
        matched = [sum(alias in glosses for alias in group) for group in proposed[term]]
        results[term] = {"distinctGlossCount": len(glosses), "boundedCandidate": valid, "matchedAliasGroups": sum(n > 0 for n in matched), "exactUniqueGroups": sum(n == 1 for n in matched), "proposedGroups": len(matched)}
    return results

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--output", type=pathlib.Path, default=ROOT / "artifacts/dictionary-v015-source-candidate/audit.json")
    a = p.parse_args()
    old = next(s for s in json.loads((ROOT / "docs/research/dictionary-v0.10/source-registry.json").read_text())["sources"] if s["id"] == "kaikki-zhwiktionary")
    candidate = {**old, **EDITION}
    candidate["archiveSHA256"] = "037edd53828056d99459b1a0c627acf7136607ca04bf48e1655fa2477e777b93"
    # The old registry remains authoritative for install and normal CI.
    with tempfile.TemporaryDirectory(prefix="pareno-candidate-") as tmp:
        archive = pathlib.Path(tmp) / "candidate.jsonl.gz"
        digest, size, catalog_digest = base.acquire(candidate, archive)
        with gzip.open(archive, "rb") as stream:
            result, expanded = multi.extract(stream)
        with gzip.open(archive, "rb") as stream:
            en_rows, en_stats = base.extract(stream)
        old_pins = json.loads((ROOT / "browser-extension/multilingual-zh-v011.mjs").read_text().split("MULTILINGUAL_PINS=Object.freeze(", 1)[1].split(");", 1)[0])
        runtime_probe_inputs = {}
        report = {"schema": 1, "status": "observed-candidate-digest-verified-not-approved", "edition": EDITION, "source": old["id"],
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
            runtime_terms = {"ja": ["重い", "高い"], "ko": ["사과", "시장", "연기"], "ru": ["лук", "замок", "клетка"], "es": []}[locale]
            runtime_probe_inputs[locale] = {entry["term"]: entry["senses"] for entry in entries if entry["term"] in runtime_terms}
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
                                         "contextProbeCounts": probe_counts, "editorialResearchScreening": screen_terms(locale, entries)}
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
        node_probe = subprocess.run(["node", "scripts/test-v015-context-candidate-evidence.mjs"], input=json.dumps(runtime_probe_inputs), text=True, capture_output=True, check=True, cwd=ROOT)
        report["runtimeContextCandidateEvidence"] = json.loads(node_probe.stdout)
        a.output.parent.mkdir(parents=True, exist_ok=True)
        a.output.write_text(json.dumps(report, indent=2) + "\n")
        print(json.dumps(report))
if __name__ == "__main__":
    main()
