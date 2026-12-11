"""Full, sharded, source-preserving lexical export; local research only."""
import argparse, contextlib, hashlib, importlib.util, json, pathlib, sqlite3, unicodedata
ROOT=pathlib.Path("artifacts/lexical-v04d")
OUT=ROOT/"v04e"
LOCALES={"en","zh-Hans","zh-Hant","ja","es","fr","de","ru","ko","ar","he"}
ARCHIVE="5ff2c072f8099f2d2ce484bd6957bf179f046d2ad37bc36555edf8bb84cb5291"
def sha(b):return hashlib.sha256(b).hexdigest()
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def normal(s):return unicodedata.normalize("NFC",s)
def bridge():
 spec=importlib.util.spec_from_file_location("bridge",pathlib.Path(__file__).with_name("lexical-v04d-local-bridge.py"))
 b=importlib.util.module_from_spec(spec);spec.loader.exec_module(b);return b
def inventory(locale,root):
 b=bridge();sources=[]
 if locale in b.CORPUS:
  resource=b.corpus_connection(locale,root)
  if not resource:raise ValueError("Missing pinned corpus: "+locale)
  db,meta=resource
  sources.append((db,{"id":"wiktionary-research","version":meta["snapshot"],"digest":ARCHIVE,"license":meta["license"],"attribution":"English Wiktionary contributors via Kaikki/Wiktextract"},"SELECT word,id,gloss,'' AS reading,'' AS kind,'' AS translation FROM senses","wiktionary"))
 else:
  name={"en":"oewn","zh-Hans":"cedict","zh-Hant":"cedict","ja":"jmdict"}[locale]
  resource=b.open_index(name,root)
  if not resource:raise ValueError("Missing pinned index: "+name)
  db,meta=resource
  sources.append((db,{"id":name,"version":meta["sha256"],"digest":meta["sha256"],"license":meta["license"],"attribution":meta["attribution"]},"SELECT f.form,s.id,s.definitions,s.reading,'' AS kind,'' AS translation FROM forms f JOIN senses s ON s.locale=f.locale AND s.id=f.id WHERE f.locale="+ "'"+locale+"'", "direct"))
 if locale in b.SUPPLEMENTS:
  name,version,digest,license,kind=b.SUPPLEMENTS[locale]
  try:
   # Source metadata and known probe are checked by the existing bridge.
   if b.supplement_query("학교" if locale=="ko" else "كتاب",locale,root) is None:raise ValueError("Missing supplemental resource")
   db=sqlite3.connect((root/(name+".sqlite")).resolve().as_uri()+"?mode=ro",uri=True)
   meta=dict(db.execute("SELECT key,value FROM metadata"))
   sources.append((db,{"id":name,"version":version,"digest":digest,"license":license,"attribution":meta["attribution"]},"SELECT word,id,definitions,'' AS reading,kind,gloss FROM senses","direct"))
  except Exception:
   for db,*_ in sources:db.close()
   raise
 return sources
def build(locale,root=ROOT,out=OUT):
 if locale not in LOCALES:raise ValueError("Unsupported locale")
 dest=out/locale;dest.mkdir(parents=True,exist_ok=True)
 # A disk-backed staging index preserves unique normalized form/source/sense associations.
 stage=dest/"staging.sqlite";stage.unlink(missing_ok=True)
 db=sqlite3.connect(stage)
 try:
  db.executescript("CREATE TABLE links(term TEXT NOT NULL,source INTEGER NOT NULL,id TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(term,source,id)) WITHOUT ROWID")
  sources=inventory(locale,root);meta=[]
  with contextlib.ExitStack() as stack:
   for src,m,q,fmt in sources:stack.callback(src.close)
   for idx,(src,m,q,fmt) in enumerate(sources):
    meta.append(m)
    def rows():
     for term,ident,raw,reading,kind,translation in src.execute(q):
      data=json.loads(raw);defs=data[2] if fmt=="wiktionary" else data
      if not isinstance(defs,list) or not defs or not all(isinstance(x,str) and x.strip() for x in defs):raise ValueError("Invalid source definition")
      payload={"id":ident,"source":idx,"definitions":defs}
      if reading:payload["reading"]=reading
      if kind:payload["kind"]=kind
      if translation:payload["gloss"]=translation
      yield normal(term),idx,ident,encode(payload).decode()
    db.executemany("INSERT INTO links VALUES (?,?,?,?) ON CONFLICT(term,source,id) DO NOTHING",rows())
   db.commit()
  forms=db.execute("SELECT count(DISTINCT term) FROM links").fetchone()[0]
  links=db.execute("SELECT count(*) FROM links").fetchone()[0]
  if not forms or not links:raise ValueError("Empty inventory")
  # Prefix-independent deterministic pages, bounded by serialized size, searchable via range manifest.
  shards=[];batch={};size=2
  def flush():
   nonlocal batch,size
   if not batch:return
   raw=encode(batch)
   if len(raw)>4_000_000:raise ValueError("Oversized shard")
   name="shard-%05d.json"%len(shards);part=dest/(name+".part")
   part.write_bytes(raw);part.replace(dest/name)
   shards.append({"file":name,"sha256":sha(raw),"bytes":len(raw),"first":next(iter(batch)),"last":next(reversed(batch)),"forms":len(batch),"senseLinks":sum(len(v) for v in batch.values())})
   batch={};size=2
  current=None;values=[]
  def add(term,values):
   nonlocal size
   n=len(encode({term:values}))+1
   if n>4_000_000:raise ValueError("Single exact form exceeds shard limit")
   if size+n>1_000_000 and batch:flush()
   batch[term]=values;size+=n
  for term,payload in db.execute("SELECT term,payload FROM links ORDER BY term COLLATE BINARY,source,id"):
   if current is not None and term!=current:add(current,values);values=[]
   current=term;values.append(json.loads(payload))
  if current is not None:add(current,values)
  flush()
  if sum(s["forms"] for s in shards)!=forms or sum(s["senseLinks"] for s in shards)!=links:raise ValueError("Export parity failure")
  # Remove stale shards left by a prior build only after all current output is verified.
  expected_files={s["file"] for s in shards}
  for path in dest.glob("shard-*.json"):
   if path.name not in expected_files:path.unlink()
  manifest={"schemaVersion":2,"source":"pareno-full-"+locale,"locale":locale,"version":"v04e-1","algorithm":"nfc-utf8-ordered-ranges","sources":meta,"forms":forms,"senseLinks":links,"shards":shards}
  raw=encode(manifest);(dest/"manifest.json").write_bytes(raw)
  report={"locale":locale,"manifestSHA256":sha(raw),"manifestBytes":len(raw),"forms":forms,"senseLinks":links,"shards":len(shards),"totalShardBytes":sum(s["bytes"] for s in shards),"largestShardBytes":max(s["bytes"] for s in shards),"sources":meta,"scope":"full exact-form inventory; local research only"}
  (out/(locale+"-aggregate.json")).write_text(json.dumps(report,ensure_ascii=False,indent=2))
  print(json.dumps(report,ensure_ascii=False,indent=2),flush=True)
  return report
 finally:db.close();stage.unlink(missing_ok=True)
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--locale",choices=sorted(LOCALES),required=True);a=p.parse_args();build(a.locale)
