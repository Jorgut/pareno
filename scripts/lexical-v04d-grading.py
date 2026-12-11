"""Research-only source audit; no raw third-party data published."""
import argparse, hashlib, json, pathlib, sqlite3, urllib.request, zipfile, io, collections
ROOT=pathlib.Path("artifacts/lexical-v04d")
SPA="https://raw.githubusercontent.com/unimorph/spa/b9655efb0e5ce0f99809badaa7f4e93017ab8430/spa"
CEFR="https://cefr-j.org/data/CEFRJ_wordlist_ver1.6.zip"
CEFR_SHA256="c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a"
def fetch(url,limit):
 with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"PARENO-Research/0.4d"}),timeout=90) as r:
  if not r.geturl().startswith("https://"): raise ValueError("HTTPS required")
  b=r.read(limit+1)
 if len(b)>limit: raise ValueError("Download limit")
 return b
def spa(b,db):
 if len(b)!=50335761 or hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()!="715b9b2e8120a824ef5653a9d7fbf872fc02924d": raise ValueError("Pinned Git blob mismatch")
 db.execute("CREATE TABLE morphology(lemma TEXT,form TEXT,features TEXT,PRIMARY KEY(form,lemma,features)) WITHOUT ROWID")
 malformed=0
 for line in b.decode("utf-8").splitlines():
  if not line.strip(): continue
  fields=line.split("\t")
  if len(fields)!=3 or not all(fields): malformed+=1; continue
  db.execute("INSERT OR IGNORE INTO morphology VALUES (?,?,?)",fields)
 n=db.execute("SELECT count(*) FROM morphology").fetchone()[0]
 if n<100000 or malformed>100: raise ValueError("Unexpected morphology coverage")
 if not db.execute("SELECT 1 FROM morphology WHERE form='hablo' AND lemma='hablar'").fetchone(): raise ValueError("Smoke lookup failed")
 return {"analyses":n,"lemmas":db.execute("SELECT count(DISTINCT lemma) FROM morphology").fetchone()[0],"forms":db.execute("SELECT count(DISTINCT form) FROM morphology").fetchone()[0],"malformed":malformed,"license":"CC-BY-SA-3.0","attribution":"UniMorph Spanish / English Wiktionary contributors"}
def cefr(b,db):
 import openpyxl
 with zipfile.ZipFile(io.BytesIO(b)) as z:
  members=[m for m in z.infolist() if m.filename.lower().endswith(".xlsx") and not m.filename.startswith("__MACOSX") and not pathlib.PurePosixPath(m.filename).name.startswith("~")]
  if not members or len(members)>10 or sum(m.file_size for m in members)>40_000_000: raise ValueError("Unexpected workbook archive")
  db.execute("CREATE TABLE grades(term TEXT,pos TEXT,level TEXT,PRIMARY KEY(term,pos,level)) WITHOUT ROWID")
  for m in members:
   book=openpyxl.load_workbook(io.BytesIO(z.read(m)),read_only=True,data_only=True)
   for sheet in book:
    level=sheet.title.strip().upper()
    if level not in {"A1","A2","B1","B2"}: continue
    rows=iter(sheet.values)
    for row in rows:
     header=[str(x or "").strip().lower() for x in row]
     if "headword" in header and "pos" in header: break
    else: continue
    h,p=header.index("headword"),header.index("pos")
    for row in rows:
     if len(row)>max(h,p) and isinstance(row[h],str) and row[h].strip() and isinstance(row[p],str) and row[p].strip(): db.execute("INSERT OR IGNORE INTO grades VALUES (?,?,?)",(row[h].strip(),row[p].strip(),level))
   book.close()
 counts=dict(db.execute("SELECT level,count(*) FROM grades GROUP BY level"))
 if set(counts)!={"A1","A2","B1","B2"} or sum(counts.values())<4000: raise ValueError("Workbook schema/coverage not accepted")
 return {"levels":counts,"entries":sum(counts.values()),"scheme":"CEFR-J 1.6","attribution":"The CEFR-J Wordlist Version 1.6. Compiled by Yukio Tono, Tokyo University of Foreign Studies.","terms": "https://cefr-j.org/download.html"}
def main():
 p=argparse.ArgumentParser();p.add_argument("--source",choices=["spa","cefr"],required=True);p.add_argument("--archive",type=pathlib.Path,help="Exact pinned local source file; no download");a=p.parse_args()
 ROOT.mkdir(parents=True,exist_ok=True)
 url=SPA if a.source=="spa" else CEFR
 if a.archive:
  if not a.archive.is_file() or a.archive.stat().st_size>65_000_000:raise ValueError("Invalid local source file")
  b=a.archive.read_bytes()
 else:b=fetch(url,65_000_000)
 if a.source=="cefr" and hashlib.sha256(b).hexdigest()!=CEFR_SHA256: raise ValueError("CEFR-J archive digest changed; review source before regrading")
 dest=ROOT/(a.source+".sqlite");tmp=dest.with_suffix(".tmp");tmp.unlink(missing_ok=True)
 with sqlite3.connect(tmp) as db:
  report=(spa if a.source=="spa" else cefr)(b,db)
  db.execute("CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT)")
  meta={"source":url,"sha256":hashlib.sha256(b).hexdigest(),"attribution":report["attribution"],"scope":"research only"}
  db.executemany("INSERT INTO metadata VALUES (?,?)",meta.items())
  if db.execute("PRAGMA integrity_check").fetchone()[0]!="ok": raise ValueError("Integrity failure")
 tmp.replace(dest)
 report.update(meta);report["databaseBytes"]=dest.stat().st_size
 (ROOT/(a.source+"-grading-aggregate.json")).write_text(json.dumps(report,indent=2))
 print(json.dumps(report,indent=2))
if __name__=="__main__": main()
