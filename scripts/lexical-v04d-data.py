"""Local research ingestion, not a distributable language pack. No raw data uploaded."""
import zipfile, argparse, gzip, hashlib, json, pathlib, re, sqlite3, time, urllib.request, xml.etree.ElementTree as ET
from collections import defaultdict
ROOT=pathlib.Path("artifacts/lexical-v04d")
SOURCES={
 "jmdict":("https://github.com/scriptin/jmdict-simplified/releases/download/3.6.2%2B20261201004531/jmdict-eng-3.6.2+20261201004531.json.zip","CC-BY-SA-4.0 / EDRDG conditions","James William Breen and EDRDG; scriptin/jmdict-simplified","https://www.edrdg.org/edrdg/licence.html"),
 "oewn":("https://github.com/globalwordnet/english-wordnet/releases/download/2025-edition/english-wordnet-2025.xml.gz","CC-BY-4.0","Open English WordNet Community; derived from Princeton WordNet","https://en-word.net/downloads"),
 "cedict":("https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz","CC-BY-SA-4.0","CC-CEDICT contributors / MDBG","https://www.mdbg.net/chinese/dictionary?page=cc-cedict")
}
PINS={"oewn":"9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe","jmdict":"2fcb30973bd818c0202c445f8206901375a1f574a829a350a27c1d5c7688fc3f","cedict":"464fc64fbd78ce9f8b0278451ff009530f64a88a9171f533921c5f48473dd77b"}
def download(name,local=None):
 url,*_=SOURCES[name]; path=ROOT/(name+(".zip" if name=="jmdict" else ".gz"))
 def inspect(p):
  if p.suffix!=path.suffix or p.stat().st_size>40_000_000:raise ValueError("Invalid source archive")
  with p.open("rb") as f:digest=hashlib.file_digest(f,"sha256").hexdigest()
  if digest!=PINS[name]:raise ValueError("Unrecognized source snapshot; use the exact pinned archive")
  return p,digest,p.stat().st_size
 if local is not None:return inspect(local)
 if path.is_file():return inspect(path)
 part=path.with_name(path.name+".part");h=hashlib.sha256();n=0
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"PARENO-Research/0.4d"}),timeout=90) as r,part.open("wb") as f:
   if not r.geturl().startswith("https://"):raise ValueError("Non-HTTPS redirect")
   while b:=r.read(1024*1024):
    n+=len(b)
    if n>40_000_000:raise ValueError("Compressed size limit")
    h.update(b);f.write(b)
  if h.hexdigest()!=PINS[name]:raise ValueError("Upstream snapshot changed; supply the pinned local archive")
  part.replace(path)
  return path,h.hexdigest(),n
 finally:part.unlink(missing_ok=True)
def expand(path):
 if path.suffix==".zip":
  with zipfile.ZipFile(path) as z:
   members=[m for m in z.infolist() if m.filename.endswith(".json") and not m.is_dir()]
   if len(members)!=1 or members[0].file_size>150_000_000: raise ValueError("Unexpected archive")
   return z.read(members[0])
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
def japanese(b):
 data=json.loads(b)
 for w in data["words"]:
  for i,s in enumerate(w["sense"]):
   defs=[g["text"] for g in s["gloss"] if g["lang"]=="eng" and g.get("text")]
   def allowed(items,field):
    restrictions=s.get(field,[])
    return [x["text"] for x in items if "*" in restrictions or x["text"] in restrictions]
   kana=allowed(w["kana"],"appliesToKana")
   forms=sorted(set(kana+allowed(w["kanji"],"appliesToKanji")))
   if forms and defs: yield ("ja",str(w["id"])+":"+str(i),forms,defs," / ".join(kana))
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
  for locale,ident,forms,defs,reading in ({"oewn":english,"cedict":chinese,"jmdict":japanese}[name](b)):
   db.execute("INSERT OR IGNORE INTO senses VALUES (?,?,?,?)",(locale,ident,json.dumps(defs,ensure_ascii=False),reading))
   db.executemany("INSERT OR IGNORE INTO forms VALUES (?,?,?)",((locale,f,ident) for f in forms))
  db.commit()
  counts={}
  for locale,n in db.execute("SELECT locale,count(*) FROM senses GROUP BY locale"):
   counts[locale]={"senses":n,"uniqueForms":db.execute("SELECT count(DISTINCT form) FROM forms WHERE locale=?",(locale,)).fetchone()[0]}
  expected={"oewn":{"en"},"cedict":{"zh-Hans","zh-Hant"},"jmdict":{"ja"}}[name]
  if set(counts)!=expected or any(x["senses"]<10000 for x in counts.values()): raise ValueError("Unexpected corpus coverage")
  if db.execute("PRAGMA integrity_check").fetchone()[0]!="ok": raise ValueError("Integrity failure")
 finally: db.close()
  # Reopen from disk, verify known smoke queries; timing is runner-specific.
 db=sqlite3.connect(f"file:{tmp}?mode=ro",uri=True)
 probes=[("en","bank"),("en","design")] if name=="oewn" else ([("ja","日本"),("ja","設計")] if name=="jmdict" else [("zh-Hans","电脑"),("zh-Hant","電腦")])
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
 parser=argparse.ArgumentParser(); parser.add_argument('--source',choices=list(SOURCES),required=True); parser.add_argument('--archive',type=pathlib.Path,help='Exact pinned local archive; no download'); args=parser.parse_args()
 for name in [args.source]:
  path,digest,size=download(name,args.archive)
  report.append(build(name,path,digest,size))
  (ROOT/(name+"-aggregate.json")).write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__": main()
