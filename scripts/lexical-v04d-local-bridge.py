"""Explicit loopback-only research bridge. No network requests, telemetry or data redistribution."""
import argparse, json, pathlib, sqlite3, unicodedata
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT=pathlib.Path("artifacts/lexical-v04d").resolve()
LAB=pathlib.Path("website/public/lab").resolve()
PINNED={
 "oewn":("9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe",("en",)),
 "jmdict":("2fcb30973bd818c0202c445f8206901375a1f574a829a350a27c1d5c7688fc3f",("ja",)),
 "cedict":("464fc64fbd78ce9f8b0278451ff009530f64a88a9171f533921c5f48473dd77b",("zh-Hans","zh-Hant")),
 "cefr":("c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a",("en",))
}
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
 return result
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw): super().__init__(*a,directory=str(LAB),**kw)
 def log_message(self,*a): pass
 def end_headers(self):
  self.send_header("Cache-Control","no-store");self.send_header("X-Content-Type-Options","nosniff");super().end_headers()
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
   size=int(self.headers.get("Content-Length","0"))
   if not 0<size<=4096: raise ValueError("Invalid size")
   request=json.loads(self.rfile.read(size));result=query(request.get("term"),request.get("locale"))
   body=json.dumps(result,ensure_ascii=False).encode()
   if len(body)>2_000_000: raise ValueError("Response limit")
  except (ValueError,TypeError,AttributeError,KeyError,sqlite3.Error): self.send_error(422,"Local resource unavailable or invalid");return
  self.send_response(200);self.send_header("Content-Type","application/json; charset=utf-8");self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body)
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--port",type=int,default=8765);a=p.parse_args()
 with ThreadingHTTPServer(("127.0.0.1",a.port),Handler) as server:
  print(f"Local research only: http://127.0.0.1:{server.server_port}/",flush=True);server.serve_forever()
