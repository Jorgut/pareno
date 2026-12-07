"""Export nested frequency study lists with separate exact CEFR-J headword/POS records."""
import hashlib,json,pathlib,sqlite3
ROOT=pathlib.Path("artifacts/lexical-v04d")
OUT=ROOT/"v04e"
FREQ_SHA="a51385e10d1f1c663f97eb9094581e9a05ab2cebfda513a7d0c41e0377e793be"
CEFR_SHA="c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a"
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def build(root=ROOT,out=OUT):
 raw=(out/"en-frequency.json").read_bytes()
 if hashlib.sha256(raw).hexdigest()!=FREQ_SHA:raise ValueError("Unrecognized frequency payload")
 rows=json.loads(raw)
 if len(rows)!=50000 or len({r["term"] for r in rows})!=50000 or any(r["rank"]!=i+1 for i,r in enumerate(rows)):raise ValueError("Frequency inventory mismatch")
 with sqlite3.connect((root/"cefr.sqlite").resolve().as_uri()+"?mode=ro",uri=True) as db:
  meta=dict(db.execute("SELECT key,value FROM metadata"))
  if meta.get("sha256")!=CEFR_SHA or meta.get("source")!="https://cefr-j.org/data/CEFRJ_wordlist_ver1.6.zip":raise ValueError("Unrecognized CEFR source")
  grades={}
  for term,pos,level in db.execute("SELECT term,pos,level FROM grades ORDER BY term,pos,level"):
   grades.setdefault(term,[]).append({"pos":pos,"level":level})
 reports=[]
 for n in (5000,20000,50000):
  payload={"schemaVersion":1,"locale":"en","frequency":{"source":"wordfreq","version":"3.1.1","digest":FREQ_SHA,"license":"CC-BY-SA-4.0","attribution":"Robyn Speer / wordfreq; https://github.com/rspeer/wordfreq/blob/master/NOTICE.md"},"grading":{"source":"CEFR-J","version":"1.6","digest":CEFR_SHA,"attribution":meta["attribution"],"scope":"exact headword/POS only; no inferred levels"},"items":[dict(r,grades=grades.get(r["term"],[])) for r in rows[:n]]}
  b=encode(payload);name=f"en-study-{n}.json";(out/name).write_bytes(b)
  count=sum(bool(r["grades"]) for r in payload["items"])
  reports.append({"file":name,"locale":"en","forms":n,"gradedForms":count,"ungradedForms":n-count,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"scope":"frequency study list, not standalone dictionary or CEFR level assignment"})
 (out/"en-study-aggregate.json").write_text(json.dumps(reports,indent=2))
 print(json.dumps(reports,indent=2));return reports
if __name__=="__main__":build()
