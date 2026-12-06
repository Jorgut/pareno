"""Lossless compact research index, leaving original database untouched."""
import pathlib, sqlite3, json
root=pathlib.Path("artifacts/lexical-v04d")
src=root/"cedict.sqlite"
out=root/"cedict-compact.sqlite"
tmp=out.with_suffix(".tmp")
tmp.unlink(missing_ok=True)
db=sqlite3.connect(tmp)
try:
 db.execute("ATTACH DATABASE ? AS old",(str(src),))
 db.executescript("""
 CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL) WITHOUT ROWID;
 INSERT INTO metadata SELECT * FROM old.metadata;
 CREATE TABLE payload(id TEXT PRIMARY KEY,definitions TEXT NOT NULL,reading TEXT NOT NULL) WITHOUT ROWID;
 INSERT INTO payload SELECT DISTINCT id,definitions,reading FROM old.senses;
 CREATE TABLE forms(locale TEXT NOT NULL,form TEXT NOT NULL,id TEXT NOT NULL REFERENCES payload(id),PRIMARY KEY(locale,form,id)) WITHOUT ROWID;
 INSERT INTO forms SELECT locale,form,id FROM old.forms;
 CREATE VIEW senses AS SELECT DISTINCT f.locale,p.id,p.definitions,p.reading FROM forms f JOIN payload p ON f.id=p.id;
 """)
 # Compare all source rows and full sense contents in both directions.
 for table,cols in [("forms","locale,form,id"),("senses","locale,id,definitions,reading")]:
  for a,b in [(table,"old."+table),("old."+table,table)]:
   if db.execute(f"SELECT 1 FROM (SELECT {cols} FROM {a} EXCEPT SELECT {cols} FROM {b}) LIMIT 1").fetchone(): raise ValueError("Parity failure "+table)
 if db.execute("PRAGMA integrity_check").fetchone()[0]!="ok": raise ValueError("Integrity failure")
 if db.execute("PRAGMA foreign_key_check").fetchone(): raise ValueError("Foreign key failure")
 db.commit()
finally: db.close()
tmp.replace(out)
report={"originalBytes":src.stat().st_size,"compactBytes":out.stat().st_size,"reduction":1-out.stat().st_size/src.stat().st_size,"fullBidirectionalParity":True}
(root/"compact-report.json").write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
