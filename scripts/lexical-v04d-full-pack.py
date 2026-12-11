"""Deterministic sharded English research pack; source data stays local."""
import hashlib,json,pathlib,sqlite3,unicodedata
ROOT=pathlib.Path("artifacts/lexical-v04d")
PIN="9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe"
BUCKETS=64
def encode(obj):return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode("utf-8")
def sha(data):return hashlib.sha256(data).hexdigest()
def bucket(term):return hashlib.sha256(unicodedata.normalize("NFC",term).encode()).digest()[0]%BUCKETS
def build(root=ROOT):
 out=root/"oewn-full-v1";out.mkdir(parents=True,exist_ok=True)
 with sqlite3.connect((root/"oewn.sqlite").resolve().as_uri()+"?mode=ro",uri=True) as db:
  meta=dict(db.execute("SELECT key,value FROM metadata"))
  if meta.get("source")!="oewn" or meta.get("sha256")!=PIN or meta.get("license")!="CC-BY-4.0":raise ValueError("Pinned OEWN required")
  # Exact normalized keys, preserve all source IDs and senses. Group using SQLite to avoid a full in-memory inventory.
  db.create_function("bucket",1,bucket,deterministic=True)
  db.create_function("nfc",1,lambda s:unicodedata.normalize("NFC",s),deterministic=True)
  db.execute("CREATE TEMP TABLE keyed AS SELECT bucket(form) AS shard,nfc(form) AS term,id FROM forms WHERE locale='en'")
  db.execute("CREATE INDEX temp.keyed_idx ON keyed(shard,term,id)")
  reports=[];total=0
  for i in range(BUCKETS):
   terms={}
   for term,ident,raw,reading in db.execute("SELECT DISTINCT k.term,s.id,s.definitions,s.reading FROM keyed k JOIN senses s ON s.locale='en' AND s.id=k.id WHERE shard=? ORDER BY k.term,s.id",(i,)):
    row={"id":ident,"definitions":json.loads(raw)}
    if reading:row["reading"]=reading
    terms.setdefault(term,[]).append(row)
   data=encode(terms)
   if not terms or len(data)>4_000_000:raise ValueError("Unexpected shard coverage or size")
   name=f"shard-{i:02d}.json";part=out/(name+".part");part.write_bytes(data);part.replace(out/name)
   reports.append({"file":name,"sha256":sha(data),"bytes":len(data),"forms":len(terms),"senseLinks":sum(len(v) for v in terms.values())})
   total+=len(data)
  expected=db.execute("SELECT count(DISTINCT term) FROM keyed").fetchone()[0]
  expected_links=db.execute("SELECT count(*) FROM (SELECT DISTINCT term,id FROM keyed)").fetchone()[0]
 if expected!=sum(r["forms"] for r in reports) or expected_links!=sum(r["senseLinks"] for r in reports) or total>150_000_000:raise ValueError("Shard completeness or total budget failed")
 manifest={"schemaVersion":1,"source":"oewn-full-v1","locale":"en","version":"2025-1","sourceArchiveSHA256":PIN,"license":"CC-BY-4.0","attribution":"Open English WordNet Community; derived from Princeton WordNet","algorithm":"sha256-first-byte-mod-64-nfc","forms":expected,"senseLinks":expected_links,"shards":reports}
 raw=encode(manifest);(out/"manifest.json").write_bytes(raw)
 report={"manifestSHA256":sha(raw),"manifestBytes":len(raw),"forms":expected,"senseLinks":expected_links,"totalShardBytes":total,"largestShardBytes":max(r["bytes"] for r in reports),"shards":len(reports),"sourceArchiveSHA256":PIN,"scope":"local full exact-form inventory, not independent quality evaluation"}
 (root/"oewn-full-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
 return report
if __name__=="__main__":build()
