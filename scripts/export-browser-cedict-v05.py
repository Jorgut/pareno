"""Generate a deterministic local research pack; never publish corpus artifacts."""
import sqlite3,json,hashlib,pathlib
root=pathlib.Path("artifacts/lexical-v04d")
with sqlite3.connect((root/"cedict.sqlite").resolve().as_uri()+"?mode=ro",uri=True) as db:
 meta=dict(db.execute("select key,value from metadata"))
 assert meta["sha256"]=="464fc64fbd78ce9f8b0278451ff009530f64a88a9171f533921c5f48473dd77b"
 assert meta["license"]=="CC-BY-SA-4.0"
 db.execute('create temp table form_index as select id,locale,form from forms')
 db.execute('create index temp.form_id on form_index(id,locale)')
 rows=[]
 for ident,defs,reading,traditional,traditional_defs,traditional_reading in db.execute("""select h.id,h.definitions,h.reading,t.id,t.definitions,t.reading from senses h join senses t on h.id=t.id and t.locale='zh-Hant' where h.locale='zh-Hans' order by h.id"""):
  assert ident==traditional and defs==traditional_defs and reading==traditional_reading
  forms={loc:[] for loc in ("zh-Hans","zh-Hant")}
  for loc,form in db.execute("select locale,form from form_index where id=? and locale in ('zh-Hans','zh-Hant') order by locale,form",(ident,)):
   forms[loc].append(form)
  assert all(forms.values())
  rows.append(dict(id=ident,definitions=json.loads(defs),reading=reading,forms=forms))
 assert len(rows)==125552
 payload=json.dumps(rows,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
 assert len(payload)<150_000_000
 (root/"cedict-full-v05.json").write_bytes(payload)
 print(json.dumps(dict(records=len(rows),bytes=len(payload),sha256=hashlib.sha256(payload).hexdigest(),sourceArchiveSHA256=meta["sha256"])))
