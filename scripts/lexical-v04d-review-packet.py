"""Prepare local blinded candidate review packets; never commit/export third-party texts without permission."""
import argparse,hashlib,importlib.util,json,pathlib,unicodedata
ROOT=pathlib.Path("artifacts/lexical-v04d").resolve()
LOCALES={"en","zh-Hans","zh-Hant","ja","ko","ru","es","fr","de","ar","he"}
def prepare(cases,lookup):
 if not isinstance(cases,list) or not cases:raise ValueError("Expected nonempty case array")
 result=[];ids=set()
 for r in cases:
  if not all(isinstance(r.get(k),str) and r[k].strip() for k in ("id","group","term","context")) or r.get("locale") not in LOCALES or len(r["term"])>256 or len(r["context"])>2000 or r["id"] in ids:raise ValueError("Invalid review case")
  ids.add(r["id"])
  data=lookup(r["term"],r["locale"],ROOT)
  candidates=[]
  for s in data["senses"]:
   candidates.append({"key":[s[k] for k in ("source","version","digest","id")],"term":s["term"],"definitions":s["definitions"],"kind":s.get("kind","dictionary candidate"),"license":s["license"],"attribution":s["attribution"]})
  # Stable blinded ordering, independent of either ranker; no scores or suggested gold.
  candidates.sort(key=lambda s:hashlib.sha256(json.dumps([r["id"],s["key"]],ensure_ascii=False).encode()).hexdigest())
  result.append({k:r[k] for k in ("id","group","locale","term","context")}|{"candidates":candidates,"truncated":bool(data.get("sensesTruncated")),"inventoryIncomplete":bool(data.get("rejected") or set(data.get("unavailable",[]))-{"cefr"}),"review":{"target":None,"expected":[],"notes":""}})
 return result
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--cases",required=True);p.add_argument("--out",required=True);a=p.parse_args()
 spec=importlib.util.spec_from_file_location("bridge",pathlib.Path(__file__).with_name("lexical-v04d-local-bridge.py"));bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
 rows=prepare(json.loads(pathlib.Path(a.cases).read_text()),bridge.query)
 pathlib.Path(a.out).write_text(json.dumps({"scope":"private reviewer packet, no predicted rankings; local use only","records":rows},ensure_ascii=False,indent=2))
 print("Prepared",len(rows),"private review records. Do not commit the packet.")
