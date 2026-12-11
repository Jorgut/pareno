"""Build independently pinned historical OEWN 2024 pack without overwriting 2025."""
import importlib.util,json,pathlib
ROOT=pathlib.Path("artifacts/lexical-v04d")
def module(name):
 p=pathlib.Path(__file__).with_name(name+".py");s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def main():
 d=module("lexical-v04e-source-diff");p=module("lexical-v04e-pack");i=module("lexical-v04d-data")
 root=ROOT/"v04e"/"historical";root.mkdir(parents=True,exist_ok=True)
 d.acquire("2024",root)
 url,pin=d.EDITIONS["2024"];archive=root/"2024.xml.gz"
 i.ROOT=root;i.SOURCES["oewn"]=(url,*i.SOURCES["oewn"][1:])
 i.build("oewn",archive,pin,archive.stat().st_size)
 import sqlite3
 def inventory(locale,_):
  if locale!="en":raise ValueError("Historical English only")
  db=sqlite3.connect((root/"oewn.sqlite").resolve().as_uri()+"?mode=ro",uri=True)
  meta=dict(db.execute("SELECT key,value FROM metadata"))
  if meta["sha256"]!=pin:raise ValueError("Historical digest mismatch")
  return [(db,{"id":"oewn","version":pin,"digest":pin,"license":meta["license"],"attribution":meta["attribution"]},"SELECT f.form,s.id,s.definitions,s.reading,'' AS kind,'' AS translation FROM forms f JOIN senses s ON s.locale=f.locale AND s.id=f.id WHERE f.locale='en'","direct")]
 p.inventory=inventory
 report=p.build("en",root,root)
 mpath=root/"en"/"manifest.json";m=json.loads(mpath.read_bytes());m["version"]="v04e-oewn-2024"
 raw=p.encode(m);mpath.write_bytes(raw)
 report.update(version=m["version"],manifestSHA256=p.sha(raw),manifestBytes=len(raw),scope="historical official OEWN 2024 research pack, no feedback alias")
 (ROOT/"v04e"/"historical-en-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":main()
