"""Local-only deterministic full OEWN export; no redistribution."""
import sqlite3,json,hashlib,pathlib
root=pathlib.Path("artifacts/lexical-v04d")
with sqlite3.connect((root/"oewn.sqlite").resolve().as_uri()+"?mode=ro",uri=True) as db:
 meta=dict(db.execute("select key,value from metadata"))
 assert meta["sha256"]=="9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe"
 assert meta["license"]=="CC-BY-4.0"
 rows=[]
 for ident,defs,forms in db.execute("select s.id,s.definitions,json_group_array(f.form) from senses s join forms f on s.locale=f.locale and s.id=f.id where s.locale='en' group by s.id order by s.id"):
  rows.append(dict(id=ident,definitions=json.loads(defs),forms=sorted(set(json.loads(forms)))))
 assert len(rows)==185129
 payload=json.dumps(rows,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
 assert len(payload)==25858876
 assert hashlib.sha256(payload).hexdigest()=='05a98ea6bc76a45a533edbb31d0b37d8607fdf45dc9fec404a4024e7ec69d1be'
 (root/"oewn-full-v05.json").write_bytes(payload)
 print(json.dumps(dict(senses=len(rows),bytes=len(payload),sha256=hashlib.sha256(payload).hexdigest(),sourceArchiveSHA256=meta["sha256"])))
