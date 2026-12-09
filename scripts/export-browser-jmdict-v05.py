"""Deterministic local Japanese research export from pinned upstream snapshot."""
import sqlite3,json,hashlib,pathlib
root=pathlib.Path("artifacts/lexical-v04d")
with sqlite3.connect((root/"jmdict.sqlite").resolve().as_uri()+"?mode=ro",uri=True) as db:
 meta=dict(db.execute("select key,value from metadata"))
 assert meta["sha256"]=="2fcb30973bd818c0202c445f8206901375a1f574a829a350a27c1d5c7688fc3f"
 rows=[dict(id=i,definitions=json.loads(d),reading=r,forms=sorted(set(json.loads(f)))) for i,d,r,f in db.execute("select s.id,s.definitions,s.reading,json_group_array(f.form) from senses s join forms f on s.locale=f.locale and s.id=f.id where s.locale='ja' group by s.id order by s.id")]
 assert len(rows)==254738
 payload=json.dumps(rows,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
 assert len(payload)==39779375
 assert hashlib.sha256(payload).hexdigest()=="d5d5870bd04878069a132d42184bc11a27fadae6bffb48927364695e60fa55fe"
 (root/"jmdict-full-v05.json").write_bytes(payload)
 print(json.dumps(dict(records=len(rows),bytes=len(payload),sha256=hashlib.sha256(payload).hexdigest(),sourceArchiveSHA256=meta["sha256"],license=meta["license"])))
