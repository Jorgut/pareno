"""Independent candidate-retrieval evaluation for actual local morphology providers."""
import argparse,hashlib,json,pathlib,subprocess,unicodedata
from collections import defaultdict
from lexical_v04d_advanced import advanced
from lexical_v04d_morphology import arabic_lookup_form
def norm(s,locale):
 s=unicodedata.normalize("NFC",s.strip())
 return arabic_lookup_form(s) if locale=="ar" else s
def validate(rows):
 if not isinstance(rows,list) or not rows:raise ValueError("Empty morphology gold")
 ids=set();forms=set()
 for r in rows:
  locale=r.get("locale")
  if locale not in {"ko","ar"} or not all(isinstance(r.get(k),str) and r[k].strip() for k in ("id","group","term")) or len(r["term"])>256:raise ValueError("Invalid morphology case")
  if r["id"] in ids or (locale,norm(r["term"],locale)) in forms:raise ValueError("Duplicate query")
  ids.add(r["id"]);forms.add((locale,norm(r["term"],locale)))
  if r.get("target") not in {"lemma","abstain"} or not isinstance(r.get("expected"),list) or not all(isinstance(x,str) and x.strip() for x in r["expected"]) or bool(r["expected"])!=(r["target"]=="lemma"):raise ValueError("Invalid lemma gold")
def evaluate(rows,provider=advanced):
 validate(rows);groups=defaultdict(list)
 for r in rows:
  locale=r["locale"];raw=provider(r["term"],locale)
  pred={norm(a["lemmaCandidate"],locale) for a in raw if isinstance(a.get("lemmaCandidate"),str) and a["lemmaCandidate"].strip()}
  gold={norm(s,locale) for s in r["expected"]}
  groups[locale].append((pred,gold))
 result={}
 for locale,pairs in groups.items():
  pos=[(p,g) for p,g in pairs if g];neg=[p for p,g in pairs if not g]
  tp=sum(len(p&g) for p,g in pairs);predicted=sum(len(p) for p,g in pairs);expected=sum(len(g) for p,g in pairs)
  recall=tp/expected if expected else None
  precision=tp/predicted if predicted else None
  false_positive=sum(bool(p) for p in neg)/len(neg) if neg else None
  result[locale]={"n":len(pairs),"positive":len(pos),"abstainGold":len(neg),"candidatePrecision":precision,"candidateRecall":recall,"positiveHitRate":sum(bool(p&g) for p,g in pos)/len(pos) if pos else None,"falsePositiveOnAbstain":false_positive,"passed":len(pos)>=30 and len(neg)>=10 and recall is not None and recall>=.90 and precision is not None and precision>=.90 and false_positive is not None and false_positive<=.05}
 return {"scope":"independent candidate lemma set retrieval; Arabic optional marks normalized; not root or context accuracy","metrics":result,"releaseApproved":False}
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--manifest",required=True);p.add_argument("--out",required=True);a=p.parse_args()
 raw=pathlib.Path(a.manifest).read_bytes();m=json.loads(raw)
 commit=subprocess.check_output(["git","rev-parse","HEAD"],text=True).strip()
 if subprocess.check_output(["git","status","--porcelain","--untracked-files=no"],text=True).strip():raise ValueError("Dirty tracked source")
 if m.get("split")!="validation" or m.get("frozenCommit")!=commit or m.get("reviewStatus")!="independently-reviewed" or not all(isinstance(m.get(k),str) and m[k].strip() for k in ("reviewerRef","reviewDate","origin","license")):raise ValueError("Independent frozen review required")
 data=pathlib.Path(m["data"]["path"]).read_bytes()
 if hashlib.sha256(data).hexdigest()!=m["data"]["sha256"]:raise ValueError("Data digest mismatch")
 report=evaluate(json.loads(data));report["commit"]=commit;report["manifestSHA256"]=hashlib.sha256(raw).hexdigest()
 pathlib.Path(a.out).write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
