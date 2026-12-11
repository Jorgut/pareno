"""Explicit loopback-only research bridge. No network requests, telemetry or data redistribution."""
import argparse, json, os, pathlib, re, sqlite3, unicodedata, threading, socket
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from lexical_v04d_morphology import expand
from lexical_v04d_advanced import advanced
from lexical_v04d_semantic import rank as semantic_rank
ROOT=pathlib.Path("artifacts/lexical-v04d").resolve()
LAB=pathlib.Path("website/public/lab").resolve()
PINNED={
 "oewn":("9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe",("en",)),
 "jmdict":("2fcb30973bd818c0202c445f8206901375a1f574a829a350a27c1d5c7688fc3f",("ja",)),
 "cedict":("464fc64fbd78ce9f8b0278451ff009530f64a88a9171f533921c5f48473dd77b",("zh-Hans","zh-Hant")),
 "cefr":("c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a",("en",))
}
CORPUS={
 "es":"deb8170155ad25bfe254ec12c43e1a7c4642152c826f9774587c2c8d8892c4e4",
 "fr":"ec7c1271929f2dde43934f334a967a3a27b8b56707713af007efbe7d38be74b7",
 "de":"06dd6c6b44bcef84ef46ec8bdf039464798b21e3a2d34be5ad01121cb9cb607a",
 "ru":"d044b7143dbb59691f116ddd1b42d13206b07cf298e652172c345e2feec3fdeb",
 "ko":"eeb74b2852ac13a3aa6c6394906fb649c3be07c5cf67e576abba94d49801d029",
 "ar":"0db3b23a335a2ee261e59abb3cb2e7136d4247ea33c65f4a298768f10229badc",
 "he":"2741d2680209fd5200dc5447eaaedbe6f3b2eec4d7b6155238096ed5ee424100"
}
# Accept the historically observed split digest or importer-recorded pinned archive
# provenance; gzip split headers can differ across reproducible source acquisitions.
def corpus_connection(locale,root):
 path=root/"corpus"/(locale+".sqlite")
 if not path.is_file(): return None
 db=sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True)
 try:
  meta=dict(db.execute("SELECT key,value FROM metadata"))
  if meta.get("locale")!=locale or meta.get("snapshot")!="2026-10-01" or meta.get("source")!="English Wiktionary via Kaikki/Wiktextract" or not (meta.get("sha256")==CORPUS[locale] or (meta.get("archive_sha256")=="5ff2c072f8099f2d2ce484bd6957bf179f046d2ad37bc36555edf8bb84cb5291" and re.fullmatch(r"[a-f0-9]{64}",meta.get("sha256","")) is not None)): raise ValueError("Unrecognized research split; explicit review required")
  return db,meta
 except: db.close();raise
def relation_lookup(term,locale,root):
 resource=corpus_connection(locale,root)
 if resource is None:return []
 db,meta=resource
 try:
  if not db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='relations'").fetchone():return []
  return [{"pos":pos,"kind":kind,"target":target} for pos,kind,target in db.execute("SELECT pos,kind,target FROM relations WHERE word=? AND kind IN ('form_of','alt_of') ORDER BY kind,pos,target LIMIT 16",(term,))]
 finally:db.close()
def corpus_query(term,locale,root):
 resource=corpus_connection(locale,root)
 if resource is None:return None
 db,meta=resource
 try:
  rows=db.execute("SELECT id,gloss FROM senses WHERE word=? ORDER BY id LIMIT 101",(term,)).fetchall()
  return [{"id":ident,"term":term,"locale":locale,"definitions":json.loads(payload)[2],"reading":"","source":"wiktionary-research","version":meta["snapshot"],"digest":meta["sha256"],"license":meta["license"],"attribution":"English Wiktionary contributors via Kaikki/Wiktextract"} for ident,payload in rows[:100]],len(rows)>100
 finally: db.close()
SUPPLEMENTS={
 "ko":("krdict","2019-08-02","bd3d9843e12d870c181c4a170c4cc56760eaeb1e2f6c01f4c88a3ffe3adcf7ed","CC-BY-SA-2.0-KR","definition"),
 "ar":("freedict","0.6.3","a491b5f6651d8909069f74f613bdc9cf45733506d3bd0add5bc8389be6490582","GPL-2.0-or-later","translation")
}
def supplement_query(term,locale,root):
 source,version,digest,license,kind=SUPPLEMENTS[locale]
 path=root/(source+".sqlite")
 if not path.is_file(): return None
 db=sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True)
 try:
  meta=dict(db.execute("SELECT key,value FROM metadata"))
  if any(meta.get(k)!=v for k,v in {"source":source,"locale":locale,"version":version,"sha256":digest,"license":license,"scope":"research only"}.items()) or not meta.get("attribution"): raise ValueError("Unrecognized supplemental snapshot")
  rows=db.execute("SELECT id,definitions,gloss,kind FROM senses WHERE word=? ORDER BY id LIMIT 101",(term,)).fetchall()
  result=[]
  for ident,raw,gloss,row_kind in rows[:100]:
   values=json.loads(raw)
   if row_kind!=kind or not isinstance(values,list) or not values or not all(isinstance(x,str) and x.strip() for x in values): raise ValueError("Invalid supplemental sense")
   result.append({"id":ident,"term":term,"locale":locale,"definitions":values,"reading":"","gloss":gloss,"kind":kind,"source":source,"version":version,"digest":digest,"license":license,"attribution":meta["attribution"]})
  return result,len(rows)>100
 finally: db.close()
def open_index(source,root=ROOT):
 path=root/(source+".sqlite")
 if not path.is_file(): return None
 db=sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True)
 try:
  meta=dict(db.execute("SELECT key,value FROM metadata"))
  if meta.get("sha256")!=PINNED[source][0]: raise ValueError("Resource snapshot mismatch")
  if source!="cefr" and meta.get("source")!=source: raise ValueError("Resource identity mismatch")
  if source=="cefr" and meta.get("source")!="https://cefr-j.org/data/CEFRJ_wordlist_ver1.6.zip": raise ValueError("Resource identity mismatch")
  return db,meta
 except: db.close();raise
def query(term,locale,root=ROOT):
 if not isinstance(term,str) or not term.strip() or len(term)>256 or locale not in ("en","zh-Hans","zh-Hant","ja","es","fr","de","ru","ko","ar","he"): raise ValueError("Invalid query")
 term=unicodedata.normalize("NFC",term.strip())
 result={"senses":[],"grades":[],"resources":[],"unavailable":[],"scope":"local research; source digest recorded by importer, not independent database authentication"}
 for source,(digest,locales) in PINNED.items():
  if locale not in locales: continue
  resource=open_index(source,root)
  if not resource: result["unavailable"].append(source);continue
  db,meta=resource
  try:
   result["resources"].append(source)
   if source=="cefr":
    rows=db.execute("SELECT term,pos,level FROM grades WHERE term=? ORDER BY pos,level LIMIT 101",(term,)).fetchall()
    result["grades"]=[{"term":t,"pos":p,"level":l,"scheme":"CEFR-J 1.6","source":source,"digest":digest,"attribution":meta["attribution"]} for t,p,l in rows[:100]]
    result["gradesTruncated"]=len(rows)>100
   else:
    rows=db.execute("SELECT s.id,s.definitions,s.reading FROM forms f JOIN senses s ON s.locale=f.locale AND s.id=f.id WHERE f.locale=? AND f.form=? ORDER BY s.id LIMIT 101",(locale,term)).fetchall()
    result["senses"].extend({"id":i,"term":term,"locale":locale,"definitions":json.loads(d),"reading":r,"source":source,"version":digest,"digest":digest,"license":meta["license"],"attribution":meta["attribution"]} for i,d,r in rows[:100])
    result["sensesTruncated"]=len(rows)>100
  finally: db.close()
 if locale in CORPUS:
  data=corpus_query(term,locale,root)
  if data is None: result["unavailable"].append("wiktionary-research")
  else:
   result["senses"],result["sensesTruncated"]=data
   result["resources"].append("wiktionary-research")
 if locale in SUPPLEMENTS:
  source=SUPPLEMENTS[locale][0]
  try:
   supplemental=supplement_query(term,locale,root)
  except (ValueError,sqlite3.Error):
   result.setdefault("rejected",[]).append(source)
   supplemental=None
  if supplemental is None:
   result["unavailable"].append(source)
  else:
   rows,truncated=supplemental
   result["senses"].extend(rows)
   result["sensesTruncated"]=result.get("sensesTruncated",False) or truncated
   result["resources"].append(source)
 return result
LOCALES=frozenset(("en","zh-Hans","zh-Hant","ja","es","fr","de","ru","ko","ar","he"))
def validate_request(request):
 if not isinstance(request,dict) or set(request)-{"term","locale","expand","advanced","semantic","semanticContext"}:raise ValueError("Invalid request fields")
 term,locale=request.get("term"),request.get("locale")
 if not isinstance(term,str) or not term.strip() or len(term)>256 or not isinstance(locale,str) or locale not in LOCALES or any(0xD800<=ord(c)<=0xDFFF for c in term):raise ValueError("Invalid query")
 for flag in ("expand","advanced","semantic"):
  if flag in request and not isinstance(request[flag],bool):raise ValueError("Invalid opt-in")
 if "semanticContext" in request:
  context=request["semanticContext"]
  if request.get("semantic") is not True or not isinstance(context,str) or not context.strip() or len(context)>2000 or any(0xD800<=ord(c)<=0xDFFF for c in context):raise ValueError("Explicit valid semantic context required")
 elif request.get("semantic") is True:raise ValueError("Missing semantic context")
 return term,locale
class BoundedServer(ThreadingHTTPServer):
 daemon_threads=True
 def __init__(self,*args,**kwargs):
  self.slots=threading.BoundedSemaphore(8);super().__init__(*args,**kwargs)
 def process_request(self,request,client_address):
  if not self.slots.acquire(blocking=False):
   try:request.sendall(b"HTTP/1.0 503 Service Unavailable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
   except OSError:pass
   self.shutdown_request(request);return
  try:super().process_request(request,client_address)
  except BaseException:self.slots.release();raise
 def process_request_thread(self,request,client_address):
  try:super().process_request_thread(request,client_address)
  finally:self.slots.release()
class Handler(SimpleHTTPRequestHandler):
 def setup(self):
  self.request.settimeout(15);super().setup()
 def list_directory(self,path):
  self.send_error(403);return None
 def handle_expect_100(self):
  self.send_error(417);return False
 def __init__(self,*a,**kw): super().__init__(*a,directory=str(LAB),**kw)
 def log_message(self,*a): pass
 def end_headers(self):
  self.send_header("Cache-Control","no-store");self.send_header("X-Content-Type-Options","nosniff");self.send_header("Referrer-Policy","no-referrer");self.send_header("Cross-Origin-Resource-Policy","same-origin");self.send_header("X-Frame-Options","DENY");super().end_headers()
 def allowed(self):
  return self.headers.get("Host")==f"127.0.0.1:{self.server.server_port}"
 def do_GET(self):
  if not self.allowed(): self.send_error(403);return
  if self.path.startswith("/api/"): self.send_error(405);return
  p=pathlib.Path(self.translate_path(self.path)).resolve()
  if not p.is_relative_to(LAB): self.send_error(403);return
  super().do_GET()
 def do_HEAD(self): self.send_error(405)
 def do_POST(self):
  if not self.allowed() or self.headers.get("Origin")!=f"http://127.0.0.1:{self.server.server_port}": self.send_error(403);return
  if self.path!="/api/lexical" or self.headers.get("Content-Type")!="application/json": self.send_error(400);return
  try:
   if self.headers.get("Transfer-Encoding") or len(self.headers.get_all("Content-Length") or [])!=1:raise ValueError("Invalid body framing")
   size=int(self.headers.get("Content-Length","0"))
   if not 0<size<=12000: raise ValueError("Invalid size")
   request=json.loads(self.rfile.read(size))
   term,locale=validate_request(request)
   model_rows=[];model_status='not enabled or unsupported locale'
   if request.get('advanced') is True and os.environ.get('PARENO_ADVANCED_MORPHOLOGY')=='1' and locale in {'ko','ar'}:
    try:
     model_rows=advanced(term,locale);model_status='candidate-only'
    except (ImportError,ValueError,OSError,RuntimeError):model_status='local analyzer unavailable'
   if request.get("expand") is True:
    result=expand(term,locale,ROOT,query,relation_lookup,model_rows=model_rows)
   else:result=query(term,locale)
   if request.get('advanced') is True:
    result['advancedAnalysis']=model_rows;result['advancedStatus']=model_status
   if request.get("semantic") is True:
    result["semanticStatus"]="local semantic model disabled"
    context=request.get("semanticContext")
    if not isinstance(context,str) or not context.strip() or len(context)>2000:raise ValueError("Invalid semantic context")
    if os.environ.get("PARENO_LOCAL_SEMANTIC")=="1":
     try:
      ranking=semantic_rank(term,context,result["senses"])
      result["semanticStatus"]=ranking["status"]
      result["semanticOrder"]=ranking["order"]
      result["semanticModel"]=ranking.get("model")
     except (ImportError,ValueError,OSError,RuntimeError):result["semanticStatus"]="local model unavailable or candidate limit exceeded"
   body=json.dumps(result,ensure_ascii=False).encode()
   if len(body)>2_000_000: raise ValueError("Response limit")
  except (ValueError,TypeError,AttributeError,KeyError,sqlite3.Error,UnicodeError,RecursionError,socket.timeout): self.send_error(422,"Local resource unavailable or invalid");return
  self.send_response(200);self.send_header("Content-Type","application/json; charset=utf-8");self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body)
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--port",type=int,default=8765);a=p.parse_args()
 with BoundedServer(("127.0.0.1",a.port),Handler) as server:
  print(f"Local research only: http://127.0.0.1:{server.server_port}/",flush=True);server.serve_forever()
