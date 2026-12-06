"""Local research ingestion, not a distributable language pack. No raw data uploaded."""
import argparse, gzip, hashlib, json, pathlib, re, sqlite3, time, urllib.request, xml.etree.ElementTree as ET
from collections import defaultdict
ROOT=pathlib.Path("artifacts/lexical-v04d")
SOURCES={
 "oewn":("https://github.com/globalwordnet/english-wordnet/releases/download/2025-edition/english-wordnet-2025.xml.gz","CC-BY-4.0","Open English WordNet Community; derived from Princeton WordNet","https://en-word.net/downloads"),
 "cedict":("https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz","CC-BY-SA-4.0","CC-CEDICT contributors / MDBG","https://www.mdbg.net/chinese/dictionary?page=cc-cedict")
}
def download(name):
 url,*_=SOURCES[name]; path=ROOT/(name+".gz"); h=hashlib.sha256(); n=0
 with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"PARENO-Research/0.4d"}),timeout=90) as r,path.open("wb") as f:
  if not r.geturl().startswith("https://"): raise ValueError("Non-HTTPS redirect")
  while b:=r.read(1024*1024):
   n+=len(b)
   if n>40_000_000: raise ValueError("Compressed size limit")
   h.update(b); f.write(b)
 if name=='oewn' and h.hexdigest()!='9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe': raise ValueError('Upstream release digest mismatch')
 return path,h.hexdigest(),n
def expand(path):
 with gzip.open(path,"rb") as f: b=f.read(250_000_001)
 if len(b)>250_000_000: raise ValueError("Expanded size limit")
 return b
def english(b):
 # WN-LMF, retain lexical sense identifiers rather than guessing from spelling.
 root=ET.fromstring(b)
 def tag(e): return e.tag.rsplit("}",1)[-1]
 defs={}
 for e in root.iter():
  if tag(e)=="Synset":
   d=[x.text.strip() for x in e if tag(x)=="Definition" and x.text and x.text.strip()]
   if d: defs[e.attrib["id"]]=d
 for e in root.iter():
  if tag(e)!="LexicalEntry": continue
  forms=list(dict.fromkeys(x.attrib["writtenForm"] for x in e if tag(x) in ("Lemma","Form") and x.get("writtenForm")))
  for s in e:
   if tag(s)=="Sense" and forms and s.get("synset") in defs:
    yield ("en",s.attrib["id"],forms,defs[s.attrib["synset"]],"")
def chinese(b):
 for line in b.decode("utf-8-sig").splitlines():
  if not line.strip() or line.startswith("#"): continue
  m=re.fullmatch(r"(\S+) (\S+) \[([^\]]+)\] /(.+)/",line)
  if not m: continue
  t,s,p,d=m.groups()
  ident=hashlib.sha256(line.encode()).hexdigest()
  definitions=[x for x in d.split("/") if x]
  if not definitions: continue
  yield ("zh-Hans",ident,[s],definitions,p)
  yield ("zh-Hant",ident,[t],definitions,p)
def build(name,path,digest,size):
 b=expand(path); url,license,attribution,notice=SOURCES[name]
 dest=ROOT/(name+".sqlite"); tmp=dest.with_suffix(".tmp")
 tmp.unlink(missing_ok=True); start=time.perf_counter()
 db=sqlite3.connect(tmp)
 try:
  db.executescript("""CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL);
  CREATE TABLE senses(locale TEXT NOT NULL,id TEXT NOT NULL,definitions TEXT NOT NULL,reading TEXT NOT NULL,PRIMARY KEY(locale,id));
  CREATE TABLE forms(locale TEXT NOT NULL,form TEXT NOT NULL,id TEXT NOT NULL,PRIMARY KEY(locale,form,id),FOREIGN KEY(locale,id) REFERENCES senses(locale,id));""")
  db.execute("PRAGMA foreign_keys=ON")
  meta={"source":name,"url":url,"sha256":digest,"license":license,"attribution":attribution,"notice":notice,"scope":"local research only"}
  db.executemany("INSERT INTO metadata VALUES (?,?)",meta.items())
  for locale,ident,forms,defs,reading in (english(b) if name=="oewn" else chinese(b)):
   db.execute("INSERT OR IGNORE INTO senses VALUES (?,?,?,?)",(locale,ident,json.dumps(defs,ensure_ascii=False),reading))
   db.executemany("INSERT OR IGNORE INTO forms VALUES (?,?,?)",((locale,f,ident) for f in forms))
  db.commit()
  counts={}
  for locale,n in db.execute("SELECT locale,count(*) FROM senses GROUP BY locale"):
   counts[locale]={"senses":n,"uniqueForms":db.execute("SELECT count(DISTINCT form) FROM forms WHERE locale=?",(locale,)).fetchone()[0]}
  expected={"en"} if name=="oewn" else {"zh-Hans","zh-Hant"}
  if set(counts)!=expected or any(x["senses"]<10000 for x in counts.values()): raise ValueError("Unexpected corpus coverage")
  if db.execute("PRAGMA integrity_check").fetchone()[0]!="ok": raise ValueError("Integrity failure")
 finally: db.close()
  # Reopen from disk, verify known smoke queries; timing is runner-specific.
 db=sqlite3.connect(f"file:{tmp}?mode=ro",uri=True)
 probes=[("en","bank"),("en","design")] if name=="oewn" else [("zh-Hans","电脑"),("zh-Hant","電腦")]
 elapsed=[]
 for loc,term in probes*100:
  t=time.perf_counter_ns()
  n=db.execute("SELECT count(*) FROM forms WHERE locale=? AND form=?",(loc,term)).fetchone()[0]
  elapsed.append((time.perf_counter_ns()-t)/1e6)
  if not n: raise ValueError("Missing smoke query "+term)
 db.close()
 tmp.replace(dest)
 return {**meta,"compressedBytes":size,"expandedBytes":len(b),"databaseBytes":dest.stat().st_size,"counts":counts,"buildSeconds":time.perf_counter()-start,"warmLookupP95Ms":sorted(elapsed)[int(.95*len(elapsed))-1]}
def main():
 ROOT.mkdir(parents=True,exist_ok=True)
 report=[]
 parser=argparse.ArgumentParser(); parser.add_argument('--source',choices=list(SOURCES),required=True); args=parser.parse_args()
 for name in [args.source]:
  path,digest,size=download(name)
  report.append(build(name,path,digest,size))
  (ROOT/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__": main()
