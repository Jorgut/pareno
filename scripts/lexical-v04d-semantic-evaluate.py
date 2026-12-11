"""Offline development calibration and frozen held-out evaluation. Never upload gold text."""
import argparse, hashlib, importlib.util, json, math, pathlib, re, subprocess, unicodedata
from collections import defaultdict
from lexical_v04d_semantic import rank, REVISION, PINS
ROOT=pathlib.Path("artifacts/lexical-v04d").resolve()
LOCALES={"en","zh-Hans","zh-Hant","ja","ko","ru","es","fr","de","ar","he"}
STOP=set("a an and are as at be been being by for from had has have in into is it its of on or that the their them these they this to was were will with you your can could should would not than then there which who what when where".split())
def sha(b):return hashlib.sha256(b).hexdigest()
INVENTORY_FILES=["oewn.sqlite","cedict.sqlite","jmdict.sqlite","cefr.sqlite","krdict.sqlite","freedict.sqlite"]+["corpus/"+l+".sqlite" for l in ("es","fr","de","ru","ko","ar","he")]
def inventory_lock(root=ROOT):
 result={}
 for name in INVENTORY_FILES:
  path=root/name
  if not path.is_file():result[name]=None;continue
  # Read the exact compiled database bytes, not only importer metadata.
  if any(path.with_name(path.name+s).exists() for s in ("-wal","-journal","-shm")):raise ValueError("Mutable database sidecar present")
  with path.open("rb") as f:result[name]=hashlib.file_digest(f,"sha256").hexdigest()
 return result
def norm(s):return " ".join(unicodedata.normalize("NFKC",s).casefold().split())
def fp(r):return sha(json.dumps([r["locale"],norm(r["term"]),norm(r["context"])],ensure_ascii=False).encode())
def key(row):return tuple(row[k] for k in ("source","version","digest","id"))
def load_manifest(path,split,commit):
 raw=pathlib.Path(path).read_bytes();m=json.loads(raw)
 if m.get("split")!=split or m.get("frozenCommit")!=commit or m.get("reviewStatus")!="independently-reviewed" or not all(isinstance(m.get(k),str) and m[k].strip() for k in ("reviewerRef","reviewDate","origin","license")):raise ValueError("Independent review metadata and exact frozen commit required")
 source=m["data"];b=pathlib.Path(source["path"]).read_bytes()
 if sha(b)!=source["sha256"]:raise ValueError("Gold dataset digest mismatch")
 rows=json.loads(b);validate(rows)
 return m,rows,sha(raw)
def validate(rows):
 if not isinstance(rows,list) or not rows:raise ValueError("Empty evaluation")
 ids=set();fingerprints=set()
 for r in rows:
  if not all(isinstance(r.get(k),str) and r[k].strip() for k in ("id","group","term","context")) or r.get("locale") not in LOCALES or len(r["term"])>256 or len(r["context"])>2000:raise ValueError("Invalid gold record")
  if r.get("target") not in {"sense","abstain"} or not isinstance(r.get("expected"),list):raise ValueError("Invalid gold target")
  if any(not isinstance(k,list) or len(k)!=4 or not all(isinstance(x,str) and x for x in k) for k in r["expected"]):raise ValueError("Expected source/version/digest/id keys")
  if bool(r["expected"])!=(r["target"]=="sense"):raise ValueError("Explicit abstain cases must have empty gold")
  if len({tuple(k) for k in r["expected"]})!=len(r["expected"]):raise ValueError("Duplicate gold sense keys")
  f=fp(r)
  if r["id"] in ids or f in fingerprints:raise ValueError("Duplicate gold case")
  ids.add(r["id"]);fingerprints.add(f)
def ensure_disjoint(dev,val):
 if {r["id"] for r in dev}&{r["id"] for r in val} or {norm(r["group"]) for r in dev}&{norm(r["group"]) for r in val} or {fp(r) for r in dev}&{fp(r) for r in val}:raise ValueError("Development / validation leakage")
def tokens(s):return {w for w in re.findall(r"[a-z]+",unicodedata.normalize("NFC",s).lower()) if len(w)>=3 and w not in STOP}
def lexical_top(senses,context,term):
 ctx=tokens(context)-tokens(term)
 scores=[len(ctx&tokens(" ".join(s["definitions"])+ " "+(s.get("gloss") or ""))) for s in senses]
 order=sorted(range(len(scores)),key=lambda i:(-scores[i],i))
 if not order or scores[order[0]]<2 or (len(order)>1 and scores[order[0]]==scores[order[1]]):return None
 return order[0]
def evaluate_rows(rows,lookup,ranker=rank):
 results=[]
 for r in rows:
  data=lookup(r["term"],r["locale"],ROOT);senses=data["senses"];keys=[key(s) for s in senses];gold={tuple(k) for k in r["expected"]}
  lex=lexical_top(senses,r["context"],r["term"])
  row={"locale":r["locale"],"target":r["target"],"retrieved":bool(gold&set(keys)),"baselineAccepted":lex is not None,"baselineCorrect":lex is not None and keys[lex] in gold,"semanticCorrect":False,"margin":None,"inventoryIncomplete":bool(data.get("sensesTruncated") or data.get("rejected") or set(data.get("unavailable",[]))-{"cefr"})}
  if 2<=len(senses)<=100 and not row["inventoryIncomplete"]:
   pred=ranker(r["term"],r["context"],senses);order=pred["order"];scores=pred["scores"]
   if len(order)==len(senses) and sorted(order)==list(range(len(senses))) and len(scores)==len(senses) and all(math.isfinite(x) for x in scores):
    row["margin"]=scores[order[0]]-scores[order[1]];row["semanticCorrect"]=keys[order[0]] in gold
  results.append(row)
 return results
def summarize(rows,threshold):
 n=len(rows);positive=sum(r["target"]=="sense" for r in rows);negative=n-positive
 accepted=[r for r in rows if threshold is not None and r["margin"] is not None and r["margin"]>0 and r["margin"]>=threshold]
 correct=sum(r["semanticCorrect"] for r in accepted);false_abstain=sum(r["target"]=="abstain" for r in accepted)
 lex_accepted=sum(r["baselineAccepted"] for r in rows);lex_correct=sum(r["baselineCorrect"] for r in rows)
 return {"n":n,"incompleteInventory":sum(r.get("inventoryIncomplete",False) for r in rows),"positive":positive,"abstainGold":negative,"retrievalRecall":sum(r["retrieved"] for r in rows)/positive if positive else None,"accepted":len(accepted),"correct":correct,"selectivePrecision":correct/len(accepted) if accepted else None,"coverage":len(accepted)/n if n else 0,"falseAcceptOnAbstain":false_abstain/negative if negative else None,"lexicalBaseline":{"accepted":lex_accepted,"correct":lex_correct,"coverage":lex_accepted/n if n else 0,"selectivePrecision":lex_correct/lex_accepted if lex_accepted else None}}
def gate(m):
 return m["incompleteInventory"]==0 and m["retrievalRecall"] is not None and m["retrievalRecall"]>=.90 and m["positive"]>=30 and m["abstainGold"]>=10 and m["accepted"]>=20 and m["selectivePrecision"] is not None and m["selectivePrecision"]>=.95 and m["falseAcceptOnAbstain"] is not None and m["falseAcceptOnAbstain"]<=.05
def calibrate(rows):
 groups=defaultdict(list)
 for r in rows:groups[r["locale"]].append(r)
 result={}
 for locale,items in groups.items():
  choices=[(t,summarize(items,t)) for t in (.01,.02,.03,.05,.075,.10,.15,.20)]
  passed=[(t,m) for t,m in choices if gate(m)]
  result[locale]=max(passed,key=lambda x:(x[1]["coverage"],x[0]))[0] if passed else None
 return result
def main():
 p=argparse.ArgumentParser();p.add_argument("--development",required=True);p.add_argument("--validation");p.add_argument("--calibration",required=True);p.add_argument("--out",required=True);a=p.parse_args()
 commit=subprocess.check_output(["git","rev-parse","HEAD"],text=True).strip()
 if subprocess.check_output(["git","status","--porcelain","--untracked-files=no"],text=True).strip():raise ValueError("Tracked source tree must match frozen commit")
 _,dev,dev_sha=load_manifest(a.development,"development",commit)
 inventory=inventory_lock()
 spec=importlib.util.spec_from_file_location("bridge",pathlib.Path(__file__).with_name("lexical-v04d-local-bridge.py"));bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
 if not a.validation:
  thresholds=calibrate(evaluate_rows(dev,bridge.query))
  report={"scope":"development-only margin thresholds, not calibrated probabilities","commit":commit,"modelRevision":REVISION,"developmentManifestSHA256":dev_sha,"inventory":inventory,"modelFiles":PINS,"thresholds":thresholds,"releaseApproved":False}
  if inventory_lock()!=inventory:raise ValueError("Inventory changed during calibration")
  pathlib.Path(a.calibration).write_text(json.dumps(report,indent=2))
 else:
  _,val,val_sha=load_manifest(a.validation,"validation",commit);ensure_disjoint(dev,val)
  c=json.loads(pathlib.Path(a.calibration).read_text())
  if c.get("commit")!=commit or c.get("modelRevision")!=REVISION or c.get("developmentManifestSHA256")!=dev_sha or c.get("inventory")!=inventory or c.get("modelFiles")!=PINS:raise ValueError("Calibration provenance mismatch")
  # Recompute the development-only thresholds before evaluating holdout; do not trust an edited threshold file.
  thresholds=calibrate(evaluate_rows(dev,bridge.query))
  if c.get("thresholds")!=thresholds:raise ValueError("Calibration thresholds mismatch")
  groups=defaultdict(list)
  for r in evaluate_rows(val,bridge.query):groups[r["locale"]].append(r)
  metrics={l:summarize(rs,thresholds.get(l)) for l,rs in groups.items()}
  report={"scope":"held-out exact-inventory sense ranking; model margin is not probability","commit":commit,"modelRevision":REVISION,"developmentManifestSHA256":dev_sha,"validationManifestSHA256":val_sha,"inventory":inventory,"modelFiles":PINS,"thresholds":thresholds,"metrics":metrics,"passedLocales":[l for l,m in metrics.items() if gate(m)],"releaseApproved":False}
 if inventory_lock()!=inventory:raise ValueError("Inventory changed during evaluation")
 pathlib.Path(a.out).write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":main()
