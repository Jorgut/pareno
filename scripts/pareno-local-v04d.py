"""Explicit local research runtime. Default command is a read-only plan; no auto installation."""
import argparse,importlib.util,json,os,pathlib,shutil,sqlite3,subprocess,sys
REPO=pathlib.Path(__file__).resolve().parents[1]
ROOT=REPO/"artifacts/lexical-v04d"
PROFILES={"english":("oewn","cefr"),"standard":("oewn","cefr","cedict","jmdict"),"all":("oewn","cefr","cedict","jmdict","corpus","krdict","freedict","spa")}
PROBES={"oewn":("bank","en"),"cedict":("电脑","zh-Hans"),"jmdict":("日本","ja"),"cefr":("bank","en"),"krdict":("학교","ko"),"freedict":("كتاب","ar")}
def bridge():
 spec=importlib.util.spec_from_file_location("bridge",REPO/"scripts/lexical-v04d-local-bridge.py")
 module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
def check(source,root=ROOT):
 b=bridge()
 try:
  if source=="corpus":
   counts={}
   for locale,term in {"es":"casa","fr":"maison","de":"Haus","ru":"дом","ko":"학교","ar":"كتاب","he":"ספר"}.items():
    result=b.corpus_query(term,locale,root)
    if result is None:return {"state":"missing","detail":locale+" index"}
    if not result[0]:return {"state":"invalid","detail":locale+" probe"}
    counts[locale]=len(result[0])
   return {"state":"ready","probes":counts}
  if source in ("krdict","freedict"):
   term,locale=PROBES[source];r=b.supplement_query(term,locale,root)
   return {"state":"missing"} if r is None else {"state":"ready" if r[0] else "invalid","probeRecords":len(r[0])}
  if source=="spa":
   from lexical_v04d_morphology import candidates
   if not (root/"spa.sqlite").is_file():return {"state":"missing"}
   rows=candidates("hablo","es",root,lambda *args:[])
   return {"state":"ready" if any(r["form"]=="hablar" and r["source"]=="unimorph-spa" for r in rows) else "invalid","probeRecords":len(rows)}
  if source in PROBES:
   resource=b.open_index(source,root)
   if resource is None:return {"state":"missing"}
   db,_=resource;term,locale=PROBES[source]
   try:
    if source=="cefr":count=db.execute("SELECT count(*) FROM grades WHERE term=?",(term,)).fetchone()[0]
    else:
     count=db.execute("SELECT count(*) FROM forms f JOIN senses s ON s.locale=f.locale AND s.id=f.id WHERE f.locale=? AND f.form=?",(locale,term)).fetchone()[0]
     if source=="cedict":count=min(count,db.execute("SELECT count(*) FROM forms WHERE locale='zh-Hant' AND form='電腦'").fetchone()[0])
   finally:db.close()
   return {"state":"ready" if count else "invalid","probeRecords":count}
  if source=="camel":
   from lexical_v04d_advanced import advanced
   rows=advanced("كتب","ar");return {"state":"ready" if any(r.get("rootCandidate") for r in rows) else "invalid","probeRecords":len(rows)}
  if source=="kiwi":
   from lexical_v04d_advanced import advanced
   rows=advanced("먹었습니다","ko");return {"state":"ready" if any(r.get("lemmaCandidate")=="먹다" for r in rows) else "invalid","probeRecords":len(rows)}
  if source=="e5":
   from lexical_v04d_semantic import load
   load();return {"state":"ready"}
 except (ValueError,KeyError,TypeError,ImportError,OSError,RuntimeError,sqlite3.Error) as e:
  return {"state":"unavailable","detail":type(e).__name__}
 raise ValueError("Unknown resource")
def resources(profile,advanced=False,semantic=False):
 return list(PROFILES[profile])+ (["kiwi","camel"] if advanced else [])+(["e5"] if semantic else [])
def command(source,archive_dir=None):
 if source in ("oewn","cedict","jmdict"):
  name=source+(".zip" if source=="jmdict" else ".gz")
  args=["scripts/lexical-v04d-data.py","--source",source]
  if archive_dir and (archive_dir/name).is_file():args+=["--archive",str(archive_dir/name)]
  return args
 if source in ("cefr","spa"):
  name="cefr.zip" if source=="cefr" else "spa.tsv"
  args=["scripts/lexical-v04d-grading.py","--source",source]
  if archive_dir and (archive_dir/name).is_file():args+=["--archive",str(archive_dir/name)]
  return args
 if source=="corpus":
  args=["scripts/lexical-v04d-corpus.py"]
  if archive_dir and (archive_dir/"raw.jsonl.gz").is_file():args+=["--archive",str(archive_dir/"raw.jsonl.gz")]
  return args
 if source in ("krdict","freedict"):return ["scripts/lexical-v04d-supplement.py","--source",source]
 if source=="camel":return ["scripts/lexical-v04d-advanced-data.py"]
 # Optional model dependencies are installed explicitly in the venv; no hidden pip.
 return None
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument("action",nargs="?",default="plan",choices=["plan","status","prepare","serve"])
 p.add_argument("--profile",default="english",choices=PROFILES);p.add_argument("--advanced",action="store_true");p.add_argument("--semantic",action="store_true")
 p.add_argument("--archive-dir",type=pathlib.Path);p.add_argument("--allow-download",action="store_true")
 p.add_argument("--port",type=int,default=8765);a=p.parse_args()
 if not 1024<=a.port<=65535:p.error("Port must be between 1024 and 65535")
 os.chdir(REPO)
 archive=a.archive_dir.resolve() if a.archive_dir else None
 if a.advanced:os.environ.setdefault("PARENO_CAMEL_DB",str(ROOT/"camel/morphology.db"))
 selected=resources(a.profile,a.advanced,a.semantic)
 if a.action=="plan":
  print(json.dumps({"scope":"research only; no installation or network requests","profile":a.profile,"resources":selected,"fullCorpusCompressedBytes":3082476978 if a.profile=="all" else 0,"fullCorpusMinimumFreeBytes":9000000000 if a.profile=="all" else 0,"commands":{s:command(s,archive) for s in selected},"optionalDependencies":{"cefr":"openpyxl==3.1.5 et-xmlfile==2.0.0","advanced":"kiwipiepy==0.24.1 kiwipiepy-model==0.24.0 camel-tools==1.6.0","semantic":"torch==2.6.0 transformers==4.51.3 huggingface-hub==0.30.2 sentencepiece==0.2.0"}},indent=2));return
 if a.action=="prepare":
  if not a.allow_download:p.error("prepare requires --allow-download; plan and status do not download")
  ROOT.mkdir(parents=True,exist_ok=True)
  # Refuse parallel builders; never silently delete someone else's lock.
  lock=ROOT/".prepare.lock"
  try:lock.mkdir()
  except FileExistsError:p.error("Prepare lock exists; verify no builder is running before removing it")
  try:
   for s in selected:
    if check(s)["state"]=="ready":print(s,"already ready",flush=True);continue
    args=command(s,archive)
    if args is None:print(s,"requires explicit dependency/model installation; see setup guide",flush=True);continue
    if s=="corpus" and shutil.disk_usage(ROOT).free<9_000_000_000:raise ValueError("Full corpus requires at least 9 GB free")
    subprocess.run([sys.executable,*args],check=True,cwd=REPO)
  finally:lock.rmdir()
 status={s:check(s) for s in selected}
 print(json.dumps({"profile":a.profile,"resources":status,"allReady":all(r["state"]=="ready" for r in status.values()),"releaseApproved":False},indent=2),flush=True)
 if a.action=="serve":
  if not all(r["state"]=="ready" for r in status.values()):raise SystemExit("Selected profile incomplete; run status or prepare")
  os.environ["PARENO_ADVANCED_MORPHOLOGY"]="1" if a.advanced else "0"
  os.environ["PARENO_LOCAL_SEMANTIC"]="1" if a.semantic else "0"
  # Replace launcher, so Ctrl+C and service termination reach the actual server.
  os.execv(sys.executable,[sys.executable,"scripts/lexical-v04d-local-bridge.py","--port",str(a.port)])
 elif a.action=="prepare" and not all(r["state"]=="ready" for r in status.values()):raise SystemExit(1)
if __name__=="__main__":main()
