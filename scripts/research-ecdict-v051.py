"""Pinned ECDICT candidate audit; local artifacts only, no redistribution."""
import argparse,csv,hashlib,json,pathlib,re,urllib.request
COMMIT="39cfb9672c0906b63569e0453c2e6abfb9ab182a"
BLOB="0e527e22e0e0d22f012b0ed251a8dddd5891773b"
SIZE=66009548
p=argparse.ArgumentParser();p.add_argument("--csv",type=pathlib.Path);p.add_argument("--output",type=pathlib.Path,default=pathlib.Path("artifacts/browser-v051/ecdict"));a=p.parse_args()
a.output.mkdir(parents=True,exist_ok=True)
source=a.csv or a.output/"ecdict.csv"
if a.csv is None:
 with urllib.request.urlopen("https://raw.githubusercontent.com/skywind3000/ECDICT/"+COMMIT+"/ecdict.csv",timeout=120) as r:
  data=r.read(SIZE+1)
 source.write_bytes(data)
data=source.read_bytes()
if len(data)!=SIZE or hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()!=BLOB:raise ValueError("Pinned Git blob mismatch")
digest=hashlib.sha256(data).hexdigest();del data
han=re.compile(r"[\u3400-\u9fff]")
counts={"rows":0,"eligible":0,"excluded":0};ranked={}
with source.open(encoding="utf-8-sig",newline="") as f:
 reader=csv.DictReader(f)
 if not {"word","translation","frq"}.issubset(reader.fieldnames or []):raise ValueError("Unexpected source schema")
 for row in reader:
  counts["rows"]+=1
  word=(row["word"] or "").strip().lower();gloss=(row["translation"] or "").replace("\\n","; ").replace("\n","; ").strip()
  try:rank=int(row["frq"] or 0)
  except ValueError:rank=0
  # Research frequency ranking, never interpreted as a CEFR grade.
  if not re.fullmatch(r"[a-z][a-z'-]{1,39}",word) or not han.search(gloss) or not 1<=len(gloss)<=160 or rank<1500 or rank>30000:
   counts["excluded"]+=1;continue
  counts["eligible"]+=1
  old=ranked.get(word)
  if old is None or (rank,gloss)<old:ranked[word]=(rank,gloss)
entries=[{"term":word,"gloss":v[1],"frequencyRank":v[0]} for word,v in sorted(ranked.items(),key=lambda x:(x[1][0],x[0]))[:10000]]
out={"schema":1,"source":"ECDICT","commit":COMMIT,"sourceSHA256":digest,"license":"MIT declared upstream; redistribution review pending","scope":"local research; possible meanings, no contextual sense or CEFR claim","entries":entries}
raw=json.dumps(out,ensure_ascii=False,separators=(",",":"),sort_keys=True).encode()
(a.output/"candidate.json").write_bytes(raw)
probes=["provocative","rubric","anecdote","counterargument","nonfiction","fluff","empirical","methodology"]
terms={e["term"] for e in entries}
report={**counts,"uniqueEligible":len(ranked),"candidateCount":len(entries),"candidateBytes":len(raw),"candidateSHA256":hashlib.sha256(raw).hexdigest(),"sourceSHA256":digest,"probeCoverage":{x:x in terms for x in probes}}
(a.output/"audit.json").write_text(json.dumps(report,indent=2))
print(json.dumps(report))
if not entries:raise ValueError("Empty candidate")
