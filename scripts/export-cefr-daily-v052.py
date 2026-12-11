"""Export research-only CEFR-J rows from the independently pinned V0.4d intake."""
import pathlib,sqlite3,json,hashlib
root=pathlib.Path("artifacts/lexical-v04d")
expected={"A1":1166,"A2":1411,"B1":2445,"B2":2779}
with sqlite3.connect((root/"cefr.sqlite").resolve().as_uri()+"?mode=ro",uri=True) as db:
 meta=dict(db.execute("select key,value from metadata"))
 if meta["sha256"]!="c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a":raise ValueError("Unapproved CEFR source")
 counts=dict(db.execute("select level,count(*) from grades group by level"))
 if counts!=expected:raise ValueError("CEFR grade counts changed")
 rows=[dict(term=t,pos=p,level=l) for t,p,l in db.execute("select term,pos,level from grades order by term,pos,level")]
out=dict(schema=1,scheme="CEFR-J 1.6",sourceSHA256=meta["sha256"],attribution=meta["attribution"],scope="research only; headword/POS level is not sense-specific",entries=rows)
raw=json.dumps(out,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
(root/"cefr-daily-v052.json").write_bytes(raw)
report=dict(counts=counts,entries=len(rows),bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),distinctHeadwords=len({r["term"].lower() for r in rows}))
(root/"cefr-daily-audit-v052.json").write_text(json.dumps(report,indent=2))
print(json.dumps(report))
