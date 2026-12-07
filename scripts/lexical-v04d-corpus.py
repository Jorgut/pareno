"""Research-only acquisition and streaming split. Never upload corpus or derived dictionaries."""
import argparse, contextlib, gzip, hashlib, json, pathlib, re, shutil, sqlite3, subprocess, sys, urllib.parse, urllib.request
from html.parser import HTMLParser
ROOT=pathlib.Path("artifacts/lexical-v04d/corpus")
PAGE="https://kaikki.org/dictionary/rawdata.html"
LOCALES=("es","fr","de","ru","ko","ar","he")
BASELINE_SNAPSHOT="2026-10-01"
BASELINE_SHA256="5ff2c072f8099f2d2ce484bd6957bf179f046d2ad37bc36555edf8bb84cb5291"
class Links(HTMLParser):
 def __init__(self): super().__init__(); self.links=[]
 def handle_starttag(self,tag,attrs):
  if tag=="a": self.links.extend(v for k,v in attrs if k=="href" and v)
def acquire():
 req=urllib.request.Request(PAGE,headers={"User-Agent":"PARENO-Research/0.4d"})
 with urllib.request.urlopen(req,timeout=60) as r: html=r.read(2_000_001).decode("utf-8")
 if len(html)>2_000_000: raise ValueError("Source page too large")
 snapshot=re.search(r"enwiktionary dump.*?dated\s+(\d{4}-\d{2}-\d{2})",re.sub(r"<[^>]*>"," ",html),re.S)
 if not snapshot: raise ValueError("No upstream snapshot date")
 if snapshot.group(1)!=BASELINE_SNAPSHOT: raise ValueError("Upstream snapshot changed; require explicit new baseline review")
 parser=Links();parser.feed(html)
 urls=[urllib.parse.urljoin(PAGE,x) for x in parser.links]
 matches=list(dict.fromkeys(x for x in urls if urllib.parse.urlsplit(x).hostname=="kaikki.org" and urllib.parse.urlsplit(x).path.endswith("/raw-wiktextract-data.jsonl.gz")))
 if len(matches)!=1: raise ValueError("Official raw archive link not uniquely identified")
 url=matches[0];path=ROOT/"raw.jsonl.gz";h=hashlib.sha256();n=0
 if shutil.disk_usage(ROOT).free<9_000_000_000: raise ValueError("Insufficient disk space")
 with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"PARENO-Research/0.4d"}),timeout=120) as r,path.open("wb") as f:
  if urllib.parse.urlsplit(r.geturl()).scheme!="https" or urllib.parse.urlsplit(r.geturl()).hostname!="kaikki.org": raise ValueError("Unapproved redirect")
  while b:=r.read(1024*1024):
   n+=len(b)
   if n>5_000_000_000: raise ValueError("Download size limit")
   h.update(b);f.write(b)
 if h.hexdigest()!=BASELINE_SHA256: raise ValueError("Upstream archive digest changed; require explicit new baseline review")
 return path,{"url":url,"snapshot":snapshot.group(1),"sha256":h.hexdigest(),"compressedBytes":n,"sourcePageSHA256":hashlib.sha256(html.encode()).hexdigest()}
def split(path):
 counts=dict.fromkeys(LOCALES,0);expanded=0
 with contextlib.ExitStack() as stack:
  writers={l:stack.enter_context(gzip.open(ROOT/(l+".jsonl.gz"),"wb",compresslevel=1)) for l in LOCALES}
  f=stack.enter_context(gzip.open(path,"rb"))
  while line:=f.readline(8_000_001):
   expanded+=len(line)
   if len(line)>8_000_000 or expanded>40_000_000_000: raise ValueError("Expanded input limit")
   row=json.loads(line); locale=row.get("lang_code")
   if locale in writers:
    # Retain necessary lexical fields only; omit audio, examples, translations and unrelated metadata.
    selected={k:row[k] for k in ("word","lang_code","pos","senses") if k in row}
    selected["senses"]=[{k:s[k] for k in ("glosses","tags","form_of","alt_of") if k in s} for s in row.get("senses",[])]
    writers[locale].write(json.dumps(selected,ensure_ascii=False,separators=(",",":")).encode()+b"\n");counts[locale]+=1
 if min(counts.values())<100: raise ValueError("Unexpected locale coverage")
 return counts,expanded
def local_archive(path):
 if not path.is_file() or path.stat().st_size>5_000_000_000:raise ValueError("Invalid local corpus archive")
 with path.open("rb") as f:digest=hashlib.file_digest(f,"sha256").hexdigest()
 if digest!=BASELINE_SHA256:raise ValueError("Local corpus archive digest mismatch")
 return path,{"url":"https://kaikki.org/dictionary/raw-wiktextract-data.jsonl.gz","snapshot":BASELINE_SNAPSHOT,"sha256":digest,"compressedBytes":path.stat().st_size,"acquisition":"explicit local archive"}
def main():
 parser=argparse.ArgumentParser();parser.add_argument("--archive",type=pathlib.Path,help="Exact pinned local archive; never deleted");args=parser.parse_args()
 ROOT.mkdir(parents=True,exist_ok=True)
 path,source=local_archive(args.archive) if args.archive else acquire()
 counts,expanded=split(path)
 if args.archive is None:path.unlink()
 report={"source":source,"rawRowsByLocale":counts,"expandedBytes":expanded,"results":{}}
 for locale in LOCALES:
  p=ROOT/(locale+".jsonl.gz");h=hashlib.sha256()
  with p.open("rb") as f:
   while b:=f.read(1024*1024): h.update(b)
  result=subprocess.run([sys.executable,"scripts/lexical-v04d-wiktionary.py","--locale",locale,"--input",str(p),"--sha256",h.hexdigest(),"--snapshot",source["snapshot"],"--output",str(ROOT/(locale+".sqlite"))],capture_output=True,text=True)
  if result.returncode: report["results"][locale]={"status":"failed","exitCode":result.returncode}; print(locale,"import failed",result.stderr[-1000:],flush=True)
  else:
   with sqlite3.connect(ROOT/(locale+".sqlite")) as db:
    db.execute("INSERT INTO metadata VALUES (?,?)",("archive_sha256",source["sha256"]))
   report["results"][locale]={"status":"passed",**json.loads(result.stdout),"archiveSHA256":source["sha256"],"databaseBytes":(ROOT/(locale+".sqlite")).stat().st_size}
  (ROOT/"aggregate.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(json.dumps(report,ensure_ascii=False,indent=2))
 if any(r["status"]!="passed" for r in report["results"].values()): raise SystemExit(1)
if __name__=="__main__": main()
