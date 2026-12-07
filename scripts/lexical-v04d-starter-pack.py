"""Deterministic local-only OEWN starter export. No derived pack committed or redistributed."""
import hashlib,json,pathlib,sqlite3,unicodedata
ROOT=pathlib.Path("artifacts/lexical-v04d")
SOURCE="9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe"
# Authored fixed list, not a frequency-ranked or CEFR-certified inventory.
TERMS="""account address agree answer appointment area arrive article ask attention bank basic book build business call care change check child city clear close common company compare complete computer concept context control cost create current day decision design develop difference document door early edit education end energy example experience explain family feedback find finish food form friend future good government group help history home hotel house idea information interest language learn level life light line local look market material meeting model money morning move name need news note number open order page paper part people plan point price problem product project question read record report research result review room rule school service shop space start state street study system table task team test text time today tool town train travel understand use user value view visit voice walk water way website word work write""".split()
def export(root=ROOT):
 path=root/"oewn.sqlite"
 with sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True) as db:
  meta=dict(db.execute("SELECT key,value FROM metadata"))
  if meta.get("source")!="oewn" or meta.get("sha256")!=SOURCE or meta.get("license")!="CC-BY-4.0":raise ValueError("Pinned OEWN source required")
  rows={}
  for term in sorted(set(TERMS)):
   for ident,raw,reading in db.execute("SELECT s.id,s.definitions,s.reading FROM forms f JOIN senses s ON s.locale=f.locale AND s.id=f.id WHERE f.locale='en' AND f.form=? ORDER BY s.id",(term,)):
    entry=rows.setdefault(ident,{"id":ident,"forms":[],"definitions":json.loads(raw)})
    if reading:entry["reading"]=reading
    entry["forms"].append(term)
  found={f for row in rows.values() for f in row["forms"]}
  if found!=set(TERMS):raise ValueError("Starter list incomplete: "+str(sorted(set(TERMS)-found)))
  payload=json.dumps([rows[k] for k in sorted(rows)],ensure_ascii=False,separators=(",",":"),sort_keys=True).encode("utf-8")
  if len(payload)>2_000_000:raise ValueError("Starter pack exceeds size budget")
  digest=hashlib.sha256(payload).hexdigest()
  manifest={"source":"oewn-starter-v1","version":"2025-1","locale":"en","sha256":digest,"license":"CC-BY-4.0"}
  out=root/"oewn-starter-v1.json";out.write_bytes(payload)
  report={"manifest":manifest,"sourceArchiveSHA256":SOURCE,"attribution":meta["attribution"],"terms":len(found),"senses":len(rows),"bytes":len(payload),"scope":"fixed authored exact-form subset; local research only; no CEFR or coverage claim"}
  (root/"oewn-starter-aggregate.json").write_text(json.dumps(report,indent=2))
  print(json.dumps(report,indent=2))
  return report
if __name__=="__main__":export()
