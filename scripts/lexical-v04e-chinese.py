"""Separate historic CC-CEDICT candidate for full Chinese pack research, never replace baseline."""
import gzip,hashlib,importlib.util,json,pathlib,sqlite3,urllib.request
ROOT=pathlib.Path("artifacts/lexical-v04d")
PIN="00e6c188df0056c42c0448386d0b4f532aa805d9fdd87aef139f72b421ace2f4"
URL="https://github.com/oxalis-ink/cc-cedict/releases/download/1.0%2B20261007032622/cedict_1_0_ts_utf-8_mdbg.txt.gz"
def module(name):
 p=pathlib.Path(__file__).with_name(name+".py");s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def main():
 ROOT.mkdir(parents=True,exist_ok=True)
 archive=ROOT/"cedict-offline-candidate.gz"
 if not archive.is_file():
  with urllib.request.urlopen(URL,timeout=120) as r:raw=r.read(40_000_001)
  if len(raw)>40_000_000 or hashlib.sha256(raw).hexdigest()!=PIN:raise ValueError("Historical archive mismatch")
  archive.write_bytes(raw)
 if archive.stat().st_size>40_000_000 or hashlib.sha256(archive.read_bytes()).hexdigest()!=PIN:raise ValueError("Historical archive mismatch")
 with gzip.open(archive,"rb") as f:raw=f.read(250_000_001)
 if len(raw)>250_000_000:raise ValueError("Expanded size limit")
 d=module("lexical-v04d-data");p=module("lexical-v04e-pack")
 path=ROOT/"cedict-offline-candidate.sqlite";tmp=path.with_suffix(".tmp");tmp.unlink(missing_ok=True)
 with sqlite3.connect(tmp) as db:
  db.executescript("CREATE TABLE senses(locale TEXT,id TEXT,definitions TEXT,reading TEXT,PRIMARY KEY(locale,id)); CREATE TABLE forms(locale TEXT,form TEXT,id TEXT,PRIMARY KEY(locale,form,id));")
  for locale,ident,forms,defs,reading in d.chinese(raw):
   db.execute("INSERT OR IGNORE INTO senses VALUES (?,?,?,?)",(locale,ident,json.dumps(defs,ensure_ascii=False),reading))
   db.executemany("INSERT OR IGNORE INTO forms VALUES (?,?,?)",((locale,f,ident) for f in forms))
  if db.execute("PRAGMA integrity_check").fetchone()[0]!="ok":raise ValueError("Index failure")
 tmp.replace(path)
 def inventory(locale,root):
  if locale not in {"zh-Hans","zh-Hant"}:raise ValueError("Unsupported locale")
  db=sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True)
  return [(db,{"id":"cedict-historical-candidate","version":"1.0+20261007032622","digest":PIN,"license":"CC-BY-SA-4.0","attribution":"CC-CEDICT editors and contributors / MDBG; historical mirror oxalis-ink"},"SELECT f.form,s.id,s.definitions,s.reading,'' AS kind,'' AS translation FROM forms f JOIN senses s ON s.locale=f.locale AND s.id=f.id WHERE f.locale='"+locale+"'", "direct")]
 p.inventory=inventory
 for locale in ("zh-Hans","zh-Hant"):p.build(locale)
if __name__=="__main__":main()
