#!/usr/bin/env python3
"""D02.1: original-preserving OpenCC conversion audit, local artifacts only."""
import argparse, hashlib, json, pathlib, importlib.metadata
from opencc import OpenCC
PIN='b5d9c8a042d766e02c027c3db2c5bfc29498b792f5c50ace27b2decab7a12771'
def main():
 p=argparse.ArgumentParser();p.add_argument("candidate",type=pathlib.Path);p.add_argument("--output",type=pathlib.Path,default=pathlib.Path("artifacts/dictionary-v010/d02"));a=p.parse_args()
 raw=a.candidate.read_bytes()
 if hashlib.sha256(raw).hexdigest()!=PIN:raise ValueError("Original candidate digest mismatch")
 if importlib.metadata.version("OpenCC")!="1.1.9":raise ValueError("Unexpected OpenCC edition")
 t2s=OpenCC("t2s.json");s2t=OpenCC("s2t.json")
 assert t2s.convert("繁體中文與學習")=="繁体中文与学习"
 assert s2t.convert("繁体中文与学习")=="繁體中文與學習"
 source=json.loads(raw);rows=[];changed_s=changed_t=collisions_s=collisions_t=roundtrip_diff=links=0
 for e in source["entries"]:
  variants=[]
  for v in e["translations"]:
   simplified=t2s.convert(v);traditional=s2t.convert(v);links+=1
   changed_s+=simplified!=v;changed_t+=traditional!=v
   roundtrip_diff+=s2t.convert(simplified)!=traditional
   variants.append({"original":v,"zh-Hans":simplified,"zh-Hant":traditional})
  collisions_s+=len(variants)-len({v["zh-Hans"] for v in variants})
  collisions_t+=len(variants)-len({v["zh-Hant"] for v in variants})
  rows.append({"term":e["term"],"translations":variants})
 assert len(rows)==17938 and links==24504
 payload={"schema":1,"source":"freedict-eng-zho","version":"2026.12.07","originalSHA256":PIN,"converter":"OpenCC 1.1.9","license":"CC-BY-SA-4.0","attribution":"Wiktionary contributors; Karl Bartel / WikDict via DBnary and FreeDict; OpenCC conversion","conversionIsNotHumanVerified":True,"distributionApproved":False,"entries":rows}
 encoded=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
 a.output.mkdir(parents=True,exist_ok=True);(a.output/"normalized-candidate.json").write_bytes(encoded)
 report={"status":"script-conversion-candidate-audit","headwords":len(rows),"translationLinks":links,"simplifiedChanged":changed_s,"traditionalChanged":changed_t,"simplifiedCollisions":collisions_s,"traditionalCollisions":collisions_t,"roundtripDifferences":roundtrip_diff,"payloadBytes":len(encoded),"payloadSHA256":hashlib.sha256(encoded).hexdigest(),"humanVerified":False,"distributionApproved":False}
 (a.output/"audit.json").write_text(json.dumps(report,indent=2));print(json.dumps(report))
if __name__=="__main__":main()
